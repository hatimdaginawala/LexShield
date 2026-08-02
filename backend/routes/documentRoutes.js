// backend/routes/documentRoutes.js
const express = require('express');
const router = express.Router();
const documentController = require('../controllers/documentController');
const { validate, validators } = require('../middleware/validation');
const { apiLimiter } = require('../middleware/rateLimiter');
const { authMiddleware } = require('../middleware/auth');
const { USER_ROLES } = require('../utils/constants');

// Apply rate limiting to all routes
router.use(apiLimiter);

// Public routes (no auth required for reading)
router.get('/', documentController.getAllDocuments);
router.get('/types', documentController.getDocumentTypes);
router.get('/acts', documentController.getActs);
router.get('/acts/:actName/sections', documentController.getSectionsByAct);
router.get('/statistics', documentController.getStatistics);

// Protected routes (require authentication)
router.get('/ingestion/status', authMiddleware, documentController.getIngestionStatus);

// Admin only routes
router.post('/ingest', authMiddleware, (req, res, next) => {
  // Check admin role
  if (req.user.role !== USER_ROLES.ADMIN) {
    return ApiResponse.forbidden(res, 'Admin access required');
  }
  next();
}, documentController.ingestKnowledgeBase);

router.delete('/:documentId', authMiddleware, (req, res, next) => {
  if (req.user.role !== USER_ROLES.ADMIN) {
    return ApiResponse.forbidden(res, 'Admin access required');
  }
  next();
}, documentController.deleteDocument);

router.delete('/clear/all', authMiddleware, (req, res, next) => {
  if (req.user.role !== USER_ROLES.ADMIN) {
    return ApiResponse.forbidden(res, 'Admin access required');
  }
  next();
}, documentController.clearAllDocuments);

// ID-based routes
router.get('/id/:id', documentController.getDocumentById);
router.get('/documentId/:documentId', documentController.getDocumentByDocumentId);

router.post('/upload', 
  authMiddleware, 
  (req, res, next) => {
    if (req.user.role !== USER_ROLES.ADMIN) {
      return ApiResponse.forbidden(res, 'Admin access required');
    }
    next();
  },
  documentController.uploadDocument
);

// Get upload status
router.get('/uploads/status', 
  authMiddleware, 
  (req, res, next) => {
    if (req.user.role !== USER_ROLES.ADMIN) {
      return ApiResponse.forbidden(res, 'Admin access required');
    }
    next();
  },
  documentController.getUploadStatus
);

// Get detailed statistics
router.get('/stats/detailed', 
  authMiddleware, 
  (req, res, next) => {
    if (req.user.role !== USER_ROLES.ADMIN) {
      return ApiResponse.forbidden(res, 'Admin access required');
    }
    next();
  },
  documentController.getDetailedStats
);

// Clear uploads
router.delete('/uploads/clear', 
  authMiddleware, 
  (req, res, next) => {
    if (req.user.role !== USER_ROLES.ADMIN) {
      return ApiResponse.forbidden(res, 'Admin access required');
    }
    next();
  },
  documentController.clearUploads
);

module.exports = router;