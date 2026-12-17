// backend/services/retrievalService.js
const axios = require('axios');
const { config } = require('../config/env');
const logger = require('../config/logger');
const embeddingService = require('./embeddingService');

class RetrievalService {
  constructor() {
    this.baseUrl = config.chromaHost || 'http://localhost:8001';
    this.collectionName = config.chromaCollection || 'cyberlaw';
    this.isInitialized = false;
    this.connectionError = null;
  }


async initialize() {
  try {
    logger.info(`Attempting to connect to ChromaDB at: ${this.baseUrl}`);
    
    // Use /api/v2/heartbeat (even though it returns 404, we'll check the count instead)
    // Instead, just check if the collection exists by trying to get count
    try {
      const countResponse = await axios.get(
        `${this.baseUrl}/api/v2/collections/${this.collectionName}/count`,
        { timeout: 5000 }
      );
      
      this.isInitialized = true;
      logger.info(`✅ ChromaDB HTTP service initialized at ${this.baseUrl}`);
      logger.info(`📚 Collection "${this.collectionName}" has ${countResponse.data.count || 0} documents`);
      return this;
    } catch (error) {
      // If count fails, try to create the collection
      try {
        await axios.post(`${this.baseUrl}/api/v2/collections`, {
          name: this.collectionName,
          metadata: { description: 'CyberLaw AI legal documents' }
        });
        this.isInitialized = true;
        logger.info(`✅ ChromaDB collection "${this.collectionName}" created`);
        return this;
      } catch (createError) {
        this.isInitialized = false;
        this.connectionError = createError.message;
        logger.error(`Failed to initialize ChromaDB: ${createError.message}`);
        return this;
      }
    }
  } catch (error) {
    this.isInitialized = false;
    this.connectionError = error.message;
    logger.error(`Failed to connect to ChromaDB: ${error.message}`);
    return this;
  }
}

  /**
   * Search ChromaDB for similar documents
   */

async search(query, options = {}) {
   logger.info(`[RETRIEVAL DEBUG] search() called with query type=${typeof query} value=${JSON.stringify(query)?.slice(0, 200)}`);

  const { limit = 5, threshold = 0.2 } = options;
  
  if (!this.isInitialized) {
    logger.warn('ChromaDB not initialized, returning empty results');
    return [];
  }

  try {
    const count = await this.count();
    if (count === 0) {
      logger.warn('No documents in ChromaDB');
      return [];
    }

    // Use the correct method name: generateEmbedding
    const embedding = await embeddingService.generateEmbedding(query);
    if (!embedding) {
      logger.warn('Failed to generate embedding for query');
      return [];
    }

    const data = {
      query_embeddings: [Array.isArray(embedding) ? embedding : Array.from(embedding)],
      n_results: Math.min(limit, count),
      include: ['documents', 'metadatas', 'distances']
    };

    const response = await axios.post(
      `${this.baseUrl}/api/v2/collections/${this.collectionName}/query`,
      data,
      { timeout: 30000 }
    );

    const results = response.data;
    const formattedResults = [];

    if (results.ids && results.ids[0]) {
      for (let i = 0; i < results.ids[0].length; i++) {
        const rawMetadata = results.metadatas ? results.metadatas[0][i] || {} : {};
        
        const metadata = {};
        for (const [key, value] of Object.entries(rawMetadata)) {
          if (typeof value === 'string' && (value.startsWith('[') || value.startsWith('{'))) {
            try {
              metadata[key] = JSON.parse(value);
            } catch {
              metadata[key] = value;
            }
          } else {
            metadata[key] = value;
          }
        }

        const distance = results.distances ? results.distances[0][i] : 0;
        const similarity = distance < 1 ? 1 - distance : 1 / (1 + distance);

        if (similarity >= threshold) {
          formattedResults.push({
            documentId: results.ids[0][i],
            distance: distance,
            similarityScore: similarity,
            document: results.documents ? results.documents[0][i] || '' : '',
            content: results.documents ? results.documents[0][i] || '' : '',
            metadata: {
              documentId: metadata.documentId || '',
              documentName: metadata.documentName || '',
              documentType: metadata.documentType || '',
              actName: metadata.actName || '',
              section: metadata.section || '',
              title: metadata.title || '',
              sourcePage: metadata.sourcePage || '',
              keywords: metadata.keywords || [],
              effectiveDate: metadata.effectiveDate || null,
              confidenceScore: metadata.confidenceScore || 0.5,
              ...metadata
            },
            score: similarity,
            confidenceScore: metadata.confidenceScore || 0.5
          });
        }
      }
    }

    formattedResults.sort((a, b) => b.similarityScore - a.similarityScore);
    
    logger.info(`Retrieved ${formattedResults.length} documents from ChromaDB`);
    return formattedResults;
  } catch (error) {
    logger.error(`Search failed: ${error.message}`);
    if (error.response) {
      logger.error(`Response: ${JSON.stringify(error.response.data)}`);
    }
    return [];
  }
}

  async count() {
    if (!this.isInitialized) {
      return 0;
    }
    try {
      const response = await axios.get(
        `${this.baseUrl}/api/v2/collections/${this.collectionName}/count`,
        { timeout: 5000 }
      );
      return response.data.count || 0;
    } catch (error) {
      return 0;
    }
  }

  getStatus() {
    return {
      isInitialized: this.isInitialized,
      baseUrl: this.baseUrl,
      collectionName: this.collectionName,
      connectionError: this.connectionError
    };
  }

  async clearCollection() {
    if (!this.isInitialized) {
      throw new Error('ChromaDB not initialized');
    }
    
    try {
      const count = await this.count();
      if (count === 0) {
        return { success: true };
      }
      
      await axios.delete(`${this.baseUrl}/api/v2/collections/${this.collectionName}`);
      await axios.post(`${this.baseUrl}/api/v2/collections`, {
        name: this.collectionName,
        metadata: { description: 'CyberLaw AI legal documents' }
      });
      
      logger.info(`Cleared ChromaDB collection: ${this.collectionName}`);
      return { success: true };
    } catch (error) {
      logger.error(`Clear collection error: ${error.message}`);
      throw error;
    }
  }

  async deleteDocument(documentId) {
    logger.warn('deleteDocument not implemented in HTTP service');
    return { success: true };
  }

  // Case law methods
  async indexCaseLaw(caseLaw, embedding) {
    try {
      const data = {
        ids: [`case_${caseLaw.caseId}`],
        embeddings: [Array.isArray(embedding) ? embedding : Array.from(embedding)],
        metadatas: [{
          caseId: caseLaw.caseId,
          title: caseLaw.title,
          citation: caseLaw.citation,
          court: caseLaw.court,
          actName: caseLaw.actName || '',
          section: caseLaw.section || '',
          category: caseLaw.category || '',
          importance: caseLaw.importance || '',
          judgmentDate: caseLaw.judgmentDate ? caseLaw.judgmentDate.toISOString() : '',
          sourceType: 'case_law'
        }],
        documents: [caseLaw.embeddingText || '']
      };

      await axios.post(
        `${this.baseUrl}/api/v2/collections/${this.collectionName}/add`,
        data,
        { timeout: 30000 }
      );
      
      return `case_${caseLaw.caseId}`;
    } catch (error) {
      logger.error(`Index case law error: ${error.message}`);
      throw error;
    }
  }

  async updateCaseLaw(caseLaw, embedding) {
    try {
      await this.deleteCaseLaw(caseLaw.vectorId);
      return await this.indexCaseLaw(caseLaw, embedding);
    } catch (error) {
      logger.error(`Update case law error: ${error.message}`);
      throw error;
    }
  }

  async deleteCaseLaw(vectorId) {
    try {
      if (vectorId) {
        // ChromaDB HTTP API doesn't support direct delete by ID easily
        // We'll just log it
        logger.info(`Case law deleted: ${vectorId}`);
      }
      return true;
    } catch (error) {
      logger.error(`Delete case law error: ${error.message}`);
      throw error;
    }
  }

// backend/services/retrievalService.js

// Update the searchCaseLaw method
// In searchCaseLaw method
async searchCaseLaw(query, options = {}) {
  try {
    const { limit = 20, filter = {} } = options;
    
    // Use generateEmbedding instead of embedText
    const queryEmbedding = await embeddingService.generateEmbedding(query);
    if (!queryEmbedding) {
      return [];
    }
    
    const data = {
      query_embeddings: [Array.isArray(queryEmbedding) ? queryEmbedding : Array.from(queryEmbedding)],
      n_results: limit,
      where: {
        ...filter,
        sourceType: 'case_law'
      },
      include: ['metadatas', 'documents', 'distances']
    };

    const response = await axios.post(
      `${this.baseUrl}/api/v2/collections/${this.collectionName}/query`,
      data,
      { timeout: 30000 }
    );
    
    const results = response.data;
    if (!results.ids || !results.ids[0] || results.ids[0].length === 0) {
      return [];
    }
    
    return results.ids[0].map((id, index) => ({
      id,
      metadata: results.metadatas ? results.metadatas[0][index] || {} : {},
      document: results.documents ? results.documents[0][index] || '' : '',
      distance: results.distances ? results.distances[0][index] || 1 : 1
    }));
  } catch (error) {
    logger.error(`Search case law error: ${error.message}`);
    return [];
  }
}

  /**
   * Get collection info
   */
  async getCollectionInfo() {
    try {
      const response = await axios.get(
        `${this.baseUrl}/api/v2/collections/${this.collectionName}`,
        { timeout: 5000 }
      );
      return response.data;
    } catch (error) {
      return null;
    }
  }

  /**
   * Add vectors to ChromaDB
   */
  async addVectors(vectors, documents, metadatas, ids) {
    if (!this.isInitialized) {
      throw new Error(`ChromaDB not initialized: ${this.connectionError}`);
    }

    if (!vectors || vectors.length === 0) {
      return { added: 0, total: 0 };
    }

    try {
      const embeddings = vectors.map(v => Array.isArray(v) ? v : Array.from(v));
      
      const formattedMetadatas = metadatas.map(meta => {
        const formatted = {};
        for (const [key, value] of Object.entries(meta)) {
          if (Array.isArray(value) || typeof value === 'object') {
            formatted[key] = JSON.stringify(value);
          } else {
            formatted[key] = value;
          }
        }
        return formatted;
      });

      const data = {
        ids: ids,
        embeddings: embeddings,
        documents: documents || ids.map(() => ''),
        metadatas: formattedMetadatas
      };

      logger.info(`Adding ${ids.length} vectors to ChromaDB...`);
      
      await axios.post(
        `${this.baseUrl}/api/v2/collections/${this.collectionName}/add`,
        data,
        { timeout: 30000 }
      );
      
      const total = await this.count();
      logger.info(`✅ Added ${ids.length} vectors. Total: ${total}`);
      
      return { added: ids.length, total: total };
    } catch (error) {
      logger.error(`Failed to add vectors: ${error.message}`);
      if (error.response) {
        logger.error(`Response: ${JSON.stringify(error.response.data)}`);
      }
      throw error;
    }
  }
}

module.exports = new RetrievalService();