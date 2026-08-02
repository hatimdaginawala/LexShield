// backend/routes/adminRoutes.js
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authMiddleware, adminOnly } = require('../middleware/auth');

// All routes require authentication and admin role
router.use(authMiddleware);
router.use(adminOnly);

// System statistics
router.get('/stats', adminController.getStats);

// Document management
router.get('/documents', adminController.getAllDocuments);
router.post('/documents/upload', adminController.uploadDocument);
router.delete('/documents/:id', adminController.deleteDocument);

// Rebuild FAISS index
router.post('/rebuild-index', adminController.rebuildIndex);

// User management
router.get('/users', adminController.getUsers);
router.put('/users/:id/role', adminController.updateUserRole);
router.put('/users/:id/status', adminController.updateUserStatus);
router.delete('/users/:id', adminController.deleteUser);

// System settings
router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);

// View system logs
router.get('/logs', adminController.getLogs);

module.exports = router;