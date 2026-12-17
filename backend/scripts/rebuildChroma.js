// backend/scripts/rebuildChroma.js
//
// Wipes the ChromaDB collection and re-embeds every document from MongoDB
// using the current (fixed) embeddingService.
//
// Usage:  node scripts/rebuildChroma.js
//
require('dotenv').config();
const mongoose = require('mongoose');
const axios = require('axios');

const { config } = require('../config/env');
const logger = require('../config/logger');
const Document = require('../models/documentModel');
const embeddingService = require('../services/embeddingService');
const retrievalService = require('../services/retrievalService');

const BATCH_SIZE = 10;
const COLLECTION = config.chromaCollection || 'cyberlaw';
const CHROMA = config.chromaHost || 'http://localhost:8001';

async function wipeCollection() {
  logger.info(`Wiping Chroma collection: ${COLLECTION}`);
  try {
    await axios.delete(`${CHROMA}/api/v2/collections/${COLLECTION}`, { timeout: 10000 });
    logger.info('Collection deleted');
  } catch (err) {
    logger.warn(`Delete failed (may not exist): ${err.message}`);
  }

  try {
    await axios.post(
      `${CHROMA}/api/v2/collections`,
      { name: COLLECTION, metadata: { description: 'CyberLaw AI legal documents' } },
      { timeout: 10000 }
    );
    logger.info('Collection recreated (empty)');
  } catch (err) {
    logger.error(`Recreate failed: ${err.message}`);
    throw err;
  }

  const { data } = await axios.get(`${CHROMA}/api/v2/collections/${COLLECTION}/count`, { timeout: 5000 });
  logger.info(`Collection count after wipe: ${data.count}`);
}

async function resetIndexFlags() {
  const result = await Document.updateMany(
    {},
    { $set: { isIndexed: false, vectorId: null } }
  );
  logger.info(`Reset isIndexed on ${result.modifiedCount} documents`);
}

async function rebuild() {
  await mongoose.connect(config.mongodbUri, { serverSelectionTimeoutMS: 10000 });
  logger.info(`MongoDB connected: ${config.mongodbUri}`);

  await retrievalService.initialize();

//   await wipeCollection();
  await resetIndexFlags();

  const docs = await Document.find({}).lean();
  logger.info(`Fetched ${docs.length} documents from MongoDB`);

  if (docs.length === 0) {
    logger.warn('No documents to embed');
    return;
  }

  let indexed = 0;
  let failed = 0;

  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    const batch = docs.slice(i, i + BATCH_SIZE);

    const texts = batch.map((d) => {
      // Prefer embeddingText if present, else build a rich string from fields
      if (d.embeddingText && d.embeddingText.trim().length > 0) return d.embeddingText;
      return [
        d.actName && `Act: ${d.actName}`,
        d.section && `Section: ${d.section}`,
        d.title && `Title: ${d.title}`,
        d.summary && `Summary: ${d.summary}`,
        d.content && `Content: ${d.content}`
      ].filter(Boolean).join('\n');
    });

    const ids = batch.map((d) => d.documentId || String(d._id));
    const metadatas = batch.map((d) => ({
      documentId: d.documentId || '',
      documentName: d.documentName || '',
      documentType: d.documentType || '',
      actName: d.actName || '',
      chapter: d.chapter || '',
      chapterNumber: d.chapterNumber || '',
      section: d.section || '',
      subSection: d.subSection || '',
      part: d.part || '',
      title: d.title || '',
      sourcePage: d.sourcePage || '',
      effectiveDate: d.effectiveDate ? String(d.effectiveDate) : '',
      keywords: JSON.stringify(d.keywords || []),
      references: JSON.stringify(d.references || []),
      relatedSections: JSON.stringify(d.relatedSections || [])
    }));

    // Embed batch (with progress)
    const embeddings = await embeddingService.generateEmbeddingsBatch(texts, BATCH_SIZE);

    // Filter out any failures (shouldn't happen now that embedding service is fixed)
    const valid = [];
    for (let j = 0; j < embeddings.length; j++) {
      const e = embeddings[j];
      if (Array.isArray(e) && e.length === 768 && e.some((v) => v !== 0)) {
        valid.push(j);
      } else {
        failed++;
        logger.warn(`Skipping bad embedding for ${ids[j]}`);
      }
    }

    if (valid.length === 0) continue;

    try {
      await retrievalService.addVectors(
        valid.map((j) => embeddings[j]),
        valid.map((j) => texts[j]),
        valid.map((j) => metadatas[j]),
        valid.map((j) => ids[j])
      );

      // Mark as indexed in MongoDB
      await Document.updateMany(
        { documentId: { $in: valid.map((j) => ids[j]) } },
        { $set: { isIndexed: true } }
      );

      indexed += valid.length;
    } catch (err) {
      logger.error(`Batch add failed: ${err.message}`);
    }

    logger.info(`Progress: ${Math.min(i + BATCH_SIZE, docs.length)}/${docs.length} — indexed ${indexed}, failed ${failed}`);
  }

  const finalCount = await retrievalService.count();

  console.log('\n========================================');
  console.log('  Rebuild Complete!');
  console.log('========================================');
  console.log(`  MongoDB documents:  ${docs.length}`);
  console.log(`  Successfully embedded: ${indexed}`);
  console.log(`  Failed:             ${failed}`);
  console.log(`  ChromaDB vectors:   ${finalCount}`);
  console.log('========================================\n');
}

rebuild()
  .then(() => mongoose.disconnect().then(() => process.exit(0)))
  .catch((err) => {
    logger.error(`Rebuild failed: ${err.message}`);
    if (err.stack) logger.error(err.stack);
    mongoose.disconnect().then(() => process.exit(1));
  });