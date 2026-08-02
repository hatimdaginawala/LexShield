// backend/services/ingestionService.js
const documentService = require('./documentService');
const embeddingService = require('./embeddingService');
const retrievalService = require('./retrievalService'); // REPLACED vectorService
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
   * Ingest knowledge base JSON into ChromaDB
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

    // Step 4: Prepare ChromaDB data
    logger.info('Step 4: Preparing ChromaDB data...');
    const ids = validDocuments.map(doc => doc.documentId);
    const documentsArray = validDocuments.map(doc => doc.content || doc.embeddingText || '');
    const metadatas = validDocuments.map(doc => ({
      documentId: doc.documentId,
      documentName: doc.documentName || '',
      documentType: doc.documentType || '',
      actName: doc.actName || '',
      chapter: doc.chapter || '',
      chapterNumber: doc.chapterNumber || '',
      part: doc.part || '',
      section: doc.section || '',
      subSection: doc.subSection || '',
      title: doc.title || '',
      keywords: doc.keywords || [],
      sourcePage: doc.sourcePage || '',
      effectiveDate: doc.effectiveDate ? doc.effectiveDate.toISOString() : null,
      references: doc.references || [],
      relatedSections: doc.relatedSections || []
    }));

    // Step 5: Add vectors to ChromaDB
    logger.info('Step 5: Adding vectors to ChromaDB...');
    await retrievalService.addVectors(validEmbeddings, documentsArray, metadatas, ids);

    // Step 6: Update document records
    logger.info('Step 6: Updating document records...');
    let updateCount = 0;
    for (let i = 0; i < validDocuments.length; i++) {
      try {
        await documentService.updateVectorId(
          validDocuments[i].documentId,
          i // Store the index or a marker that it's in ChromaDB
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
    const chromaStatus = retrievalService.getStatus();
    
    return {
      documents: stats,
      chroma: chromaStatus,
      isReady: stats.indexed > 0 && chromaStatus.isInitialized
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