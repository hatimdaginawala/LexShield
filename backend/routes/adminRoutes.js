// backend/routes/adminRoutes.js
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authMiddleware, adminOnly } = require('../middleware/auth');
const { validate, validators } = require('../middleware/validation');

// All routes require authentication and admin role
router.use(authMiddleware);
router.use(adminOnly);

// System statistics
router.get('/stats', adminController.getStats);

// Document management
router.get('/documents', adminController.getAllDocuments);
router.post('/documents/upload', adminController.uploadDocument);
router.delete('/documents/:id', 
  validate,
  validators.id,
  adminController.deleteDocument
);

// Rebuild index
router.post('/rebuild-index', adminController.rebuildIndex);

// User management
router.get('/users', adminController.getUsers);
router.put('/users/:id/role', 
  validate,
  validators.id,
  validators.updateUserRole,
  adminController.updateUserRole
);
router.put('/users/:id/status', 
  validate,
  validators.id,
  validators.updateUserStatus,
  adminController.updateUserStatus
);
router.delete('/users/:id', 
  validate,
  validators.id,
  adminController.deleteUser
);

// System settings
router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);

// System logs
router.get('/logs', adminController.getLogs);

module.exports = router;