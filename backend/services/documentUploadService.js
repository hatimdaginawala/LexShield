// backend/services/documentUploadService.js
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const logger = require('../config/logger');
const ingestionService = require('./ingestionService');
const documentService = require('./documentService');

class DocumentUploadService {
  constructor() {
    this.uploadDir = path.join(__dirname, '../uploads/json');
    this.processedDir = path.join(__dirname, '../uploads/processed');
    this.failedDir = path.join(__dirname, '../uploads/failed');
    
    // Ensure directories exist
    [this.uploadDir, this.processedDir, this.failedDir].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  /**
   * Save uploaded JSON file
   */
  async saveUpload(file, userId) {
    try {
      // Generate unique filename
      const timestamp = Date.now();
      const originalName = file.originalname.replace(/\.[^/.]+$/, '');
      const filename = `${originalName}_${timestamp}_${uuidv4().slice(0, 8)}.json`;
      const filepath = path.join(this.uploadDir, filename);

      // Save file
      fs.writeFileSync(filepath, file.buffer);
      
      logger.info(`JSON file saved: ${filename} by user ${userId}`);
      
      return {
        filename,
        filepath,
        originalName: file.originalname,
        size: file.size
      };
    } catch (error) {
      logger.error(`Save upload error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Process uploaded JSON file
   */
  async processUpload(filepath, userId, options = {}) {
    try {
      const {
        overwrite = false,
        validateOnly = false,
        documentType = null
      } = options;

      // Read and parse JSON
      const rawData = fs.readFileSync(filepath, 'utf-8');
      let documents;
      
      try {
        documents = JSON.parse(rawData);
      } catch (error) {
        throw new Error(`Invalid JSON: ${error.message}`);
      }

      // Validate format
      if (!Array.isArray(documents)) {
        throw new Error('JSON must contain an array of documents');
      }

      // Validate each document
      const validationResults = await this.validateDocuments(documents);
      
      if (validateOnly) {
        return {
          success: true,
          action: 'validation',
          total: documents.length,
          valid: validationResults.valid.length,
          invalid: validationResults.invalid.length,
          errors: validationResults.invalid.map(d => d.error),
          sample: validationResults.valid.slice(0, 3)
        };
      }

      // Check for duplicates
      const duplicateCheck = await this.checkDuplicates(documents);
      
      if (duplicateCheck.duplicates.length > 0 && !overwrite) {
        return {
          success: false,
          action: 'aborted',
          total: documents.length,
          duplicates: duplicateCheck.duplicates,
          duplicateCount: duplicateCheck.duplicates.length,
          message: `Found ${duplicateCheck.duplicates.length} duplicate documents. Use overwrite=true to replace them.`
        };
      }

      // Prepare documents for ingestion
      const preparedDocs = documents.map(entry => 
        ingestionService.prepareDocument(entry)
      );

      // If documentType is specified, override
      if (documentType) {
        for (const doc of preparedDocs) {
          doc.documentType = documentType;
        }
      }

      // Run ingestion
      const result = await ingestionService.ingestKnowledgeBase(preparedDocs);

      // Move file to processed or failed
      const dir = result.success ? this.processedDir : this.failedDir;
      const filename = path.basename(filepath);
      const newPath = path.join(dir, filename);
      fs.renameSync(filepath, newPath);

      return {
        success: result.success,
        action: 'ingested',
        total: documents.length,
        indexed: result.indexed || 0,
        skipped: result.skipped || 0,
        file: {
          original: filename,
          processed: path.basename(newPath),
          location: newPath
        },
        duplicates: duplicateCheck.duplicates,
        summary: result
      };
    } catch (error) {
      logger.error(`Process upload error: ${error.message}`);
      
      // Move to failed directory
      const filename = path.basename(filepath);
      const newPath = path.join(this.failedDir, filename);
      try {
        fs.renameSync(filepath, newPath);
      } catch (renameError) {
        logger.error(`Failed to move file to failed directory: ${renameError.message}`);
      }
      
      throw error;
    }
  }

  /**
   * Validate documents before processing
   */
  async validateDocuments(documents) {
    const results = {
      valid: [],
      invalid: []
    };

    for (let i = 0; i < documents.length; i++) {
      const doc = documents[i];
      const requiredFields = ['id', 'documentName', 'documentType', 'content', 'embeddingText'];
      const missing = requiredFields.filter(field => !doc[field]);
      
      if (missing.length > 0) {
        results.invalid.push({
          index: i,
          document: doc,
          error: `Missing required fields: ${missing.join(', ')}`
        });
      } else {
        results.valid.push(doc);
      }
    }

    return results;
  }

  /**
   * Check for duplicate documents
   */
  async checkDuplicates(documents) {
    const duplicates = [];
    const existingIds = new Set();

    // Get all existing document IDs
    const existingDocs = await documentService.searchDocuments('', { limit: 10000 });
    if (existingDocs && existingDocs.items) {
      for (const doc of existingDocs.items) {
        existingIds.add(doc.documentId);
      }
    }

    for (const doc of documents) {
      if (existingIds.has(doc.id)) {
        duplicates.push({
          documentId: doc.id,
          documentName: doc.documentName,
          reason: 'ID already exists in database'
        });
      }
    }

    return { duplicates };
  }

  /**
   * Get upload status
   */
  async getUploadStatus() {
    const uploadFiles = fs.readdirSync(this.uploadDir);
    const processedFiles = fs.readdirSync(this.processedDir);
    const failedFiles = fs.readdirSync(this.failedDir);

    return {
      pending: uploadFiles.length,
      processed: processedFiles.length,
      failed: failedFiles.length,
      details: {
        pending: uploadFiles,
        processed: processedFiles,
        failed: failedFiles
      }
    };
  }

  /**
   * Clear processed/failed files
   */
  async clearProcessed(deleteFailed = true) {
    const result = { deleted: 0, failed: 0 };
    
    // Clear processed
    const processedFiles = fs.readdirSync(this.processedDir);
    for (const file of processedFiles) {
      try {
        fs.unlinkSync(path.join(this.processedDir, file));
        result.deleted++;
      } catch (error) {
        result.failed++;
      }
    }

    // Clear failed
    if (deleteFailed) {
      const failedFiles = fs.readdirSync(this.failedDir);
      for (const file of failedFiles) {
        try {
          fs.unlinkSync(path.join(this.failedDir, file));
          result.deleted++;
        } catch (error) {
          result.failed++;
        }
      }
    }

    return result;
  }

  /**
   * Get document statistics with details
   */
  async getDetailedStats() {
    const stats = await documentService.getStatistics();
    
    // Get document types breakdown
    const byType = {};
    for (const [type, count] of Object.entries(stats.byType || {})) {
      byType[type] = count;
    }

    // Get recent additions (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const recentDocs = await documentService.searchDocuments('', {
      limit: 1000
    });
    
    const recent = recentDocs.items.filter(doc => 
      new Date(doc.createdAt) > sevenDaysAgo
    );

    return {
      total: stats.total,
      indexed: stats.indexed,
      unindexed: stats.unindexed,
      byType,
      recentAdditions: {
        count: recent.length,
        documents: recent.slice(0, 10).map(d => ({
          id: d.documentId,
          name: d.documentName,
          type: d.documentType,
          createdAt: d.createdAt
        }))
      }
    };
  }
}

module.exports = new DocumentUploadService();