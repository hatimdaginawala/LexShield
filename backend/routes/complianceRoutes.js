// backend/routes/complianceRoutes.js
const express = require('express');
const router = express.Router();
const complianceController = require('../controllers/complianceController');
const { authMiddleware } = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

// GET /api/v1/compliance/types - Get organization types
router.get('/types', complianceController.getTypes);

// GET /api/v1/compliance - Get user's checklists
router.get('/', complianceController.getChecklists);

// POST /api/v1/compliance/generate - Generate a checklist
router.post('/generate', complianceController.generateChecklist);

// GET /api/v1/compliance/:id - Get a single checklist
router.get('/:id', complianceController.getChecklist);

// PUT /api/v1/compliance/:id/items/:itemId - Update item status
router.put('/:id/items/:itemId', complianceController.updateItem);

// POST /api/v1/compliance/:id/items - Add item to checklist
router.post('/:id/items', complianceController.addItem);

// DELETE /api/v1/compliance/:id/items/:itemId - Remove item
router.delete('/:id/items/:itemId', complianceController.removeItem);

// GET /api/v1/compliance/:id/export - Export checklist
router.get('/:id/export', complianceController.exportChecklist);

// DELETE /api/v1/compliance/:id - Delete a checklist
router.delete('/:id', complianceController.deleteChecklist);

module.exports = router;