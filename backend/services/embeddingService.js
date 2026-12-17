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
  if (typeof text !== 'string' || text.trim().length === 0) {
    throw new Error('Embedding input must be a non-empty string');
  }

  const url = `${this.ollamaHost}/api/embed`;
  const body = { model: this.model, input: text };

  try {
    const response = await axios.post(url, body, {
      timeout: this.timeout,
      headers: { 'Content-Type': 'application/json' }
    });

    const embedding = response.data?.embeddings?.[0];
    if (!Array.isArray(embedding)) {
      throw new Error('No embedding array received from Ollama');
    }
    return embedding;
  } catch (error) {
    if (error.response) {
      logger.error(`Embedding failed (${error.response.status}): ${JSON.stringify(error.response.data)}`);
    } else {
      logger.error(`Embedding failed: ${error.message}`);
    }
    throw new Error(`Failed to generate embedding: ${error.message}`);
  }
}

  /**
   * Generate embeddings for multiple texts in parallel
   */
async generateEmbeddingsBatch(texts, batchSize = 10) {
  const embeddings = [];
  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map(async (text) => {
        try {
          return await this.generateEmbedding(text);
        } catch (error) {
          logger.error(`Batch embedding failed: ${error.message}`);
          return null;
        }
      })
    );
    for (const r of results) {
      embeddings.push(r);  // null on failure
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