// backend/services/embeddingService.js
const axios = require('axios');
const { config } = require('../config/env');
const logger = require('../config/logger');

class EmbeddingService {
  constructor() {
    this.ollamaHost = config.ollamaHost;
    this.model = config.ollamaEmbeddingModel;
    this.timeout = config.ollamaTimeout || 120000;
  }

  /**
   * Generate embedding for a single text
   */
  async generateEmbedding(text) {
    try {
      const response = await axios.post(
        `${this.ollamaHost}/api/embeddings`,
        {
          model: this.model,
          prompt: text
        },
        {
          timeout: this.timeout,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (!response.data || !response.data.embedding) {
        throw new Error('No embedding received from Ollama');
      }

      return response.data.embedding;
    } catch (error) {
      logger.error(`Embedding generation failed: ${error.message}`);
      throw new Error(`Failed to generate embedding: ${error.message}`);
    }
  }

  /**
   * Generate embeddings for multiple texts in parallel
   */
  async generateEmbeddingsBatch(texts, batchSize = 10) {
    const embeddings = [];
    const total = texts.length;
    let processed = 0;

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const batchPromises = batch.map(async (text) => {
        try {
          return await this.generateEmbedding(text);
        } catch (error) {
          logger.error(`Batch embedding failed for text: ${error.message}`);
          return null;
        }
      });

      const results = await Promise.all(batchPromises);
      
      for (const result of results) {
        if (result) {
          embeddings.push(result);
        } else {
          // Push null or zero vector for failed embeddings
          embeddings.push(new Array(768).fill(0));
        }
        processed++;
      }

      // Log progress
      if (processed % 50 === 0 || processed === total) {
        logger.info(`Embedding progress: ${processed}/${total}`);
      }
    }

    return embeddings;
  }

  /**
   * Check if Ollama is available
   */
  async checkHealth() {
    try {
      const response = await axios.get(`${this.ollamaHost}/api/tags`, {
        timeout: 5000
      });
      
      const models = response.data.models || [];
      const hasEmbeddingModel = models.some(m => m.name.includes(this.model));
      
      return {
        available: true,
        hasEmbeddingModel,
        embeddingModel: this.model,
        models: models.map(m => m.name)
      };
    } catch (error) {
      return {
        available: false,
        error: error.message
      };
    }
  }

  /**
   * Get embedding dimension (fixed for nomic-embed-text)
   */
  getEmbeddingDimension() {
    return 768; // nomic-embed-text dimension
  }
}

module.exports = new EmbeddingService();