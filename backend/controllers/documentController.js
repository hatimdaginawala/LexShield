// backend/controllers/documentController.js
const ApiResponse = require('../utils/apiResponse');
const documentService = require('../services/documentService');
const ingestionService = require('../services/ingestionService');
const vectorService = require('../services/retrievalService');
const logger = require('../config/logger');
const multer = require('multer');
const uploadService = require('../services/documentUploadService');

  const jsonUpload = multer({
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/json' || file.originalname.endsWith('.json')) {
      cb(null, true);
    } else {
      cb(new Error('Only JSON files are allowed'), false);
    }
  }
}).single('file');


class DocumentController {
  /**
   * Get all documents (paginated)
   */
  async getAllDocuments(req, res, next) {
    try {
      const { page, limit, documentType, actName, section, keyword, q } = req.query;
      
      const result = await documentService.searchDocuments(q, {
        page: parseInt(page) || 1,
        limit: parseInt(limit) || 20,
        documentType,
        actName,
        section,
        keyword
      });

      return ApiResponse.paginated(
        res,
        result.items.map(doc => doc.toSearchResult()),
        result.page,
        result.limit,
        result.total,
        'Documents retrieved successfully'
      );
    } catch (error) {
      logger.error(`Get all documents error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get document by ID
   */
  async getDocumentById(req, res, next) {
    try {
      const { id } = req.params;
      const doc = await documentService.getDocumentById(id);
      
      if (!doc) {
        return ApiResponse.notFound(res, 'Document not found');
      }

      return ApiResponse.success(res, doc, 'Document retrieved successfully');
    } catch (error) {
      logger.error(`Get document error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get document by documentId
   */
  async getDocumentByDocumentId(req, res, next) {
    try {
      const { documentId } = req.params;
      const doc = await documentService.getDocumentByDocumentId(documentId);
      
      if (!doc) {
        return ApiResponse.notFound(res, 'Document not found');
      }

      return ApiResponse.success(res, doc, 'Document retrieved successfully');
    } catch (error) {
      logger.error(`Get document by ID error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get document types
   */
  async getDocumentTypes(req, res, next) {
    try {
      const types = await documentService.getDocumentTypes();
      return ApiResponse.success(res, types, 'Document types retrieved');
    } catch (error) {
      logger.error(`Get document types error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get acts
   */
  async getActs(req, res, next) {
    try {
      const acts = await documentService.getActs();
      return ApiResponse.success(res, acts, 'Acts retrieved');
    } catch (error) {
      logger.error(`Get acts error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get sections by act
   */
  async getSectionsByAct(req, res, next) {
    try {
      const { actName } = req.params;
      const sections = await documentService.getSectionsByAct(actName);
      return ApiResponse.success(res, sections, 'Sections retrieved');
    } catch (error) {
      logger.error(`Get sections error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get document statistics
   */
  async getStatistics(req, res, next) {
    try {
      const stats = await documentService.getStatistics();
      return ApiResponse.success(res, stats, 'Statistics retrieved');
    } catch (error) {
      logger.error(`Get statistics error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get ingestion status
   */
  async getIngestionStatus(req, res, next) {
    try {
      const status = await ingestionService.getStatus();
      return ApiResponse.success(res, status, 'Status retrieved');
    } catch (error) {
      logger.error(`Get ingestion status error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Trigger knowledge base ingestion
   */
  async ingestKnowledgeBase(req, res, next) {
    try {
      const { filePath } = req.body;
      
      if (!filePath) {
        return ApiResponse.badRequest(res, 'filePath is required');
      }

      // Load and parse the knowledge base
      const fs = require('fs');
      const rawData = fs.readFileSync(filePath, 'utf-8');
      const knowledgeBase = JSON.parse(rawData);

      // Validate
      ingestionService.validateKnowledgeBase(knowledgeBase);

      // Prepare documents
      const preparedDocs = knowledgeBase.map(entry => 
        ingestionService.prepareDocument(entry)
      );

      // Ingest
      const result = await ingestionService.ingestKnowledgeBase(preparedDocs);

      return ApiResponse.success(res, result, 'Ingestion completed');
    } catch (error) {
      logger.error(`Ingest knowledge base error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Delete document
   */
  async deleteDocument(req, res, next) {
    try {
      const { documentId } = req.params;
      const doc = await documentService.getDocumentByDocumentId(documentId);
      
      if (!doc) {
        return ApiResponse.notFound(res, 'Document not found');
      }

      // If indexed, remove from FAISS (would require rebuilding)
      if (doc.isIndexed) {
        return ApiResponse.badRequest(
          res, 
          'Document is indexed. Please rebuild FAISS index to remove it.'
        );
      }

      await documentService.deleteDocument(documentId);
      return ApiResponse.success(res, null, 'Document deleted successfully');
    } catch (error) {
      logger.error(`Delete document error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Clear all documents (dangerous)
   */
  async clearAllDocuments(req, res, next) {
    try {
      // Only allow in development
      if (process.env.NODE_ENV === 'production') {
        return ApiResponse.forbidden(res, 'Not allowed in production');
      }

      await documentService.deleteAllDocuments();
      await vectorService.clearIndex();

      return ApiResponse.success(res, null, 'All documents cleared');
    } catch (error) {
      logger.error(`Clear documents error: ${error.message}`);
      next(error);
    }
  }

/**
 * Upload and ingest a JSON document file
 * POST /api/v1/documents/upload
 */
async uploadDocument(req, res, next) {
  try {
    // Use multer middleware
    jsonUpload(req, res, async (err) => {
      if (err) {
        return ApiResponse.badRequest(res, err.message);
      }

      if (!req.file) {
        return ApiResponse.badRequest(res, 'No file uploaded');
      }

      const { overwrite = 'false', validateOnly = 'false', documentType } = req.body;
      
      // Save file
      const savedFile = await uploadService.saveUpload(req.file, req.userId);
      
      // Process file
      const result = await uploadService.processUpload(
        savedFile.filepath,
        req.userId,
        {
          overwrite: overwrite === 'true',
          validateOnly: validateOnly === 'true',
          documentType
        }
      );

      // If validation only, return validation results
      if (validateOnly === 'true') {
        return ApiResponse.success(res, result, 'Validation completed');
      }

      return ApiResponse.success(res, result, 'Document upload processed successfully');
    });
  } catch (error) {
    logger.error(`Upload document error: ${error.message}`);
    next(error);
  }
}

/**
 * Get upload status
 * GET /api/v1/documents/uploads/status
 */
async getUploadStatus(req, res, next) {
  try {
    const status = await uploadService.getUploadStatus();
    return ApiResponse.success(res, status, 'Upload status retrieved');
  } catch (error) {
    logger.error(`Get upload status error: ${error.message}`);
    next(error);
  }
}

/**
 * Get detailed document statistics
 * GET /api/v1/documents/stats/detailed
 */
async getDetailedStats(req, res, next) {
  try {
    const stats = await uploadService.getDetailedStats();
    return ApiResponse.success(res, stats, 'Detailed statistics retrieved');
  } catch (error) {
    logger.error(`Get detailed stats error: ${error.message}`);
    next(error);
  }
}

/**
 * Clear processed uploads
 * DELETE /api/v1/documents/uploads/clear
 */
async clearUploads(req, res, next) {
  try {
    const { deleteFailed = 'true' } = req.query;
    const result = await uploadService.clearProcessed(deleteFailed === 'true');
    return ApiResponse.success(res, result, 'Uploads cleared');
  } catch (error) {
    logger.error(`Clear uploads error: ${error.message}`);
    next(error);
  }
}
}

module.exports = new DocumentController();