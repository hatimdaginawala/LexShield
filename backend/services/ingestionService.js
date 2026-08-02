// backend/services/ingestionService.js
const documentService = require('./documentService');
const embeddingService = require('./embeddingService');
const vectorService = require('./vectorService');
const TextSplitter = require('../utils/textSplitter');
const logger = require('../config/logger');

class IngestionService {
  constructor() {
    this.textSplitter = new TextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200,
      minChunkSize: 100
    });
    this.batchSize = 50;
  }

  /**
   * Ingest knowledge base JSON into vector store
   */
// backend/services/ingestionService.js - Fix the document update section

  /**
   * Ingest knowledge base JSON into vector store
   */
  async ingestKnowledgeBase(documents) {
    logger.info(`Starting ingestion of ${documents.length} documents`);

    // Step 1: Store documents in MongoDB
    logger.info('Step 1: Storing documents in MongoDB...');
    const dbResult = await documentService.bulkCreateDocuments(documents);
    logger.info(`MongoDB: ${dbResult.inserted} inserted, ${dbResult.skipped} skipped`);

    // Step 2: Get unindexed documents
    logger.info('Step 2: Processing unindexed documents...');
    const unindexed = await documentService.getUnindexedDocuments();
    logger.info(`Found ${unindexed.length} unindexed documents`);

    if (unindexed.length === 0) {
      logger.info('No documents to index');
      return { 
        success: true, 
        message: 'All documents already indexed',
        indexed: 0
      };
    }

    // Step 3: Generate embeddings
    logger.info('Step 3: Generating embeddings...');
    const texts = unindexed.map(doc => doc.embeddingText);
    const embeddings = await embeddingService.generateEmbeddingsBatch(texts, this.batchSize);

    // Filter out failed embeddings
    const validEmbeddings = [];
    const validDocuments = [];
    for (let i = 0; i < embeddings.length; i++) {
      if (embeddings[i] && !embeddings[i].every(v => v === 0)) {
        validEmbeddings.push(embeddings[i]);
        validDocuments.push(unindexed[i]);
      } else {
        logger.warn(`Failed embedding for document ${unindexed[i].documentId}`);
      }
    }

    logger.info(`Valid embeddings: ${validEmbeddings.length}/${unindexed.length}`);

    if (validEmbeddings.length === 0) {
      throw new Error('No valid embeddings generated');
    }

    // Step 4: Add vectors to FAISS
    logger.info('Step 4: Adding vectors to FAISS...');
    const documentIds = validDocuments.map(doc => doc.documentId);
    await vectorService.addVectors(validEmbeddings, documentIds);

    // Step 5: Update document records
    logger.info('Step 5: Updating document records...');
    
    // Get the current count to determine starting index
    let startIndex = 0;
    try {
      const status = await vectorService.getStatus();
      startIndex = status.totalVectors - validEmbeddings.length;
    } catch (error) {
      // If we can't get status, use the count from the add operation
      logger.warn('Could not get vector status, using fallback indexing');
    }
    
    // If startIndex is negative or undefined, use 0
    if (isNaN(startIndex) || startIndex < 0) {
      startIndex = 0;
    }
    
    // Update each document with its vector ID
    let updateCount = 0;
    for (let i = 0; i < validDocuments.length; i++) {
      try {
        const vectorId = startIndex + i;
        await documentService.updateVectorId(
          validDocuments[i].documentId,
          vectorId
        );
        updateCount++;
      } catch (error) {
        logger.error(`Failed to update document ${validDocuments[i].documentId}: ${error.message}`);
      }
    }

    logger.info(`Updated ${updateCount} document records`);
    logger.info(`Ingestion complete: ${validEmbeddings.length} documents indexed`);
    
    return {
      success: true,
      indexed: validEmbeddings.length,
      total: documents.length,
      skipped: dbResult.skipped + (unindexed.length - validEmbeddings.length)
    };
  }

  /**
   * Check if a document already exists
   */
  async documentExists(documentId) {
    const doc = await documentService.getDocumentByDocumentId(documentId);
    return !!doc;
  }

  /**
   * Get ingestion status
   */
  async getStatus() {
    const stats = await documentService.getStatistics();
    const vectorStatus = vectorService.getStatus();
    
    return {
      documents: stats,
      vectors: vectorStatus,
      isReady: stats.indexed > 0 && vectorStatus.isLoaded
    };
  }

  /**
   * Validate knowledge base format
   */
  validateKnowledgeBase(documents) {
    if (!Array.isArray(documents)) {
      throw new Error('Knowledge base must be an array of documents');
    }

    const requiredFields = ['id', 'documentName', 'documentType', 'content', 'embeddingText'];
    const errors = [];

    for (let i = 0; i < documents.length; i++) {
      const doc = documents[i];
      for (const field of requiredFields) {
        if (!doc[field]) {
          errors.push(`Document ${i} missing required field: ${field}`);
        }
      }
    }

    if (errors.length > 0) {
      throw new Error(`Validation failed:\n${errors.join('\n')}`);
    }

    return true;
  }

  /**
   * Prepare a document from knowledge base entry
   */
 prepareDocument(entry) {
    // Map document types to match enum
    const typeMap = {
      'Act': 'Act',
      'Rule': 'Rule', 
      'Notification': 'Notification',
      'Guideline': 'Guideline',
      'case-law': 'case-law',
      'advisory': 'advisory',
      'circular': 'circular',
      'college-note': 'college-note',
      'custom': 'custom'
    };

    return {
      documentId: entry.id,
      documentName: entry.documentName || 'Unknown Document',
      documentType: typeMap[entry.documentType] || 'custom',
      actName: entry.actName || entry.documentName,
      chapter: entry.chapter || '',
      chapterNumber: entry.chapterNumber || '',
      part: entry.part || '',
      section: entry.section || '',
      subSection: entry.subSection || '',
      title: entry.title || '',
      content: entry.content || '',
      summary: entry.summary || '',
      keywords: entry.keywords || [],
      embeddingText: entry.embeddingText || entry.content || '',
      sourcePage: entry.sourcePage || '',
      effectiveDate: entry.effectiveDate ? new Date(entry.effectiveDate) : null,
      references: entry.references || [],
      relatedSections: entry.relatedSections || [],
      offenceType: entry.offenceType || [],
      punishment: entry.punishment || '',
      applicableTo: entry.applicableTo || [],
      fileName: entry.documentName || '',
      isIndexed: false,
      processedAt: new Date()
    };
  }

}

module.exports = new IngestionService();