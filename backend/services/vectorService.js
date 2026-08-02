// backend/services/vectorService.js
const axios = require('axios');
const { config } = require('../config/env');
const logger = require('../config/logger');

class VectorService {
  constructor() {
    // Use 127.0.0.1 instead of localhost to force IPv4
    this.faissServiceUrl = process.env.FAISS_SERVICE_URL || 'http://127.0.0.1:5001';
    this.isLoaded = false;
    this.totalVectors = 0;
  }

  async initialize() {
    try {
      const status = await this.getStatus();
      this.isLoaded = status.isLoaded !== false;
      this.totalVectors = status.totalVectors || 0;
      logger.info(`FAISS service connected: ${this.totalVectors} vectors`);
      return this;
    } catch (error) {
      logger.warn(`FAISS service not available: ${error.message}`);
      logger.warn('Make sure to run: python faiss_service.py');
      this.isLoaded = false;
      return this;
    }
  }

  async getStatus() {
    try {
      const response = await axios.get(`${this.faissServiceUrl}/status`, {
        timeout: 5000
      });
      return response.data;
    } catch (error) {
      throw new Error(`FAISS service unavailable: ${error.message}`);
    }
  }

  async addVectors(vectors, documentIds) {
    try {
      const response = await axios.post(`${this.faissServiceUrl}/add`, {
        vectors,
        ids: documentIds
      }, {
        timeout: 300000
      });
      
      this.totalVectors = response.data.total;
      this.isLoaded = true;
      
      logger.info(`Added ${response.data.added} vectors. Total: ${this.totalVectors}`);
      return response.data;
    } catch (error) {
      logger.error(`Failed to add vectors: ${error.message}`);
      throw error;
    }
  }

  async search(queryVector, k = 5) {
    try {
      const response = await axios.post(`${this.faissServiceUrl}/search`, {
        vector: queryVector,
        k
      }, {
        timeout: 30000
      });
      
      return response.data;
    } catch (error) {
      logger.error(`Search failed: ${error.message}`);
      return { results: [], total: 0 };
    }
  }

  async clearIndex() {
    try {
      await axios.post(`${this.faissServiceUrl}/clear`);
      this.totalVectors = 0;
      logger.info('FAISS index cleared');
      return { success: true };
    } catch (error) {
      logger.error(`Failed to clear index: ${error.message}`);
      throw error;
    }
  }

  async getCount() {
    try {
      const response = await axios.get(`${this.faissServiceUrl}/count`);
      return response.data.count;
    } catch (error) {
      return 0;
    }
  }
}

module.exports = new VectorService();