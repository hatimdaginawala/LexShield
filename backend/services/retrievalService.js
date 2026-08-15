// backend/services/retrievalService.js
const axios = require('axios');
const { config } = require('../config/env');
const logger = require('../config/logger');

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
      
      // Test connection
      const response = await axios.get(`${this.baseUrl}/api/v1/heartbeat`, { 
        timeout: 5000,
        validateStatus: false
      });
      
      if (response.status === 200) {
        this.isInitialized = true;
        logger.info(`✅ ChromaDB HTTP service initialized at ${this.baseUrl}`);
        
        // Check if collection exists
        try {
          const countResponse = await axios.get(
            `${this.baseUrl}/api/v2/collections/${this.collectionName}/count`,
            { timeout: 5000 }
          );
          logger.info(`📚 Collection "${this.collectionName}" has ${countResponse.data.count || 0} documents`);
        } catch (error) {
          logger.info(`Collection "${this.collectionName}" may not exist yet, will be created on first add`);
        }
      } else {
        this.isInitialized = false;
        this.connectionError = `ChromaDB returned status ${response.status}`;
        logger.error(this.connectionError);
      }
      return this;
    } catch (error) {
      this.isInitialized = false;
      this.connectionError = error.message;
      logger.error(`Failed to connect to ChromaDB: ${error.message}`);
      return this;
    }
  }

  async addVectors(vectors, documents, metadatas, ids) {
    if (!this.isInitialized) {
      throw new Error(`ChromaDB not initialized: ${this.connectionError}`);
    }

    if (!vectors || vectors.length === 0) {
      return { added: 0, total: 0 };
    }

    try {
      const embeddings = vectors.map(v => Array.isArray(v) ? v : Array.from(v));
      
      // Format metadata - convert arrays to strings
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

  async search(queryVector, k = 5, filter = null) {
    if (!this.isInitialized) {
      logger.warn('ChromaDB not initialized, returning empty results');
      return { results: [], total: 0 };
    }

    try {
      const count = await this.count();
      if (count === 0) {
        return { results: [], total: 0 };
      }

      const data = {
        query_embeddings: [Array.from(queryVector)],
        n_results: Math.min(k, count),
        include: ['documents', 'metadatas', 'distances']
      };

      if (filter) {
        data.where = filter;
      }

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
          
          // Parse JSON strings back to arrays/objects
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

          formattedResults.push({
            documentId: results.ids[0][i],
            distance: results.distances ? results.distances[0][i] : 0,
            similarity: results.distances ? 1 / (1 + results.distances[0][i]) : 0.5,
            document: results.documents ? results.documents[0][i] || '' : '',
            metadata: {
              documentName: metadata.documentName || '',
              documentType: metadata.documentType || '',
              actName: metadata.actName || '',
              section: metadata.section || '',
              title: metadata.title || '',
              sourcePage: metadata.sourcePage || '',
              keywords: metadata.keywords || [],
              effectiveDate: metadata.effectiveDate || null
            }
          });
        }
      }

      return { results: formattedResults, total: formattedResults.length };
    } catch (error) {
      logger.error(`Search failed: ${error.message}`);
      return { results: [], total: 0 };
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
    // Delete all documents in the collection
    if (!this.isInitialized) {
      throw new Error('ChromaDB not initialized');
    }
    
    try {
      // Get all IDs
      const count = await this.count();
      if (count === 0) {
        return { success: true };
      }
      
      // Recreate collection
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
    if (!this.isInitialized) {
      throw new Error('ChromaDB not initialized');
    }
    // The HTTP API doesn't support single delete easily, skip for now
    logger.warn('deleteDocument not implemented in HTTP service');
    return { success: true };
  }
  async indexCaseLaw(caseLaw, embedding) {
  try {
    const collection = await getCollection();
    
    const result = await collection.add({
      ids: [`case_${caseLaw.caseId}`],
      embeddings: [embedding],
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
      documents: [caseLaw.embeddingText]
    });
    
    return result.ids[0];
  } catch (error) {
    logger.error(`Index case law error: ${error.message}`);
    throw error;
  }
}


async updateCaseLaw(caseLaw, embedding) {
  try {
    await deleteCaseLaw(caseLaw.vectorId);
    return await indexCaseLaw(caseLaw, embedding);
  } catch (error) {
    logger.error(`Update case law error: ${error.message}`);
    throw error;
  }
}


async deleteCaseLaw(vectorId) {
  try {
    const collection = await getCollection();
    await collection.delete({ ids: [vectorId] });
    return true;
  } catch (error) {
    logger.error(`Delete case law error: ${error.message}`);
    throw error;
  }
}


async searchCaseLaw(query, options = {}) {
  try {
    const { limit = 20, filter = {} } = options;
    
    const queryEmbedding = await embeddingService.embedText(query);
    const collection = await getCollection();
    
    const results = await collection.query({
      queryEmbeddings: [queryEmbedding],
      nResults: limit,
      where: {
        ...filter,
        sourceType: 'case_law'
      },
      include: ['metadatas', 'documents', 'distances']
    });
    
    if (results.ids.length === 0) return [];
    
    return results.ids[0].map((id, index) => ({
      id,
      metadata: results.metadatas[0][index] || {},
      document: results.documents[0][index] || '',
      distance: results.distances[0][index] || 1
    }));
  } catch (error) {
    logger.error(`Search case law error: ${error.message}`);
    return [];
  }
}
}

module.exports = new RetrievalService();