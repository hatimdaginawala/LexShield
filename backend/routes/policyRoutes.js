// backend/routes/policyRoutes.js
const express = require('express');
const router = express.Router();
const policyController = require('../controllers/policyController');
const { authMiddleware } = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

// GET /api/v1/policies/templates - Get available templates
router.get('/templates', policyController.getTemplates);

// GET /api/v1/policies/templates/:type - Get specific template
router.get('/templates/:type', policyController.getTemplate);

// GET /api/v1/policies - Get user's policies
router.get('/', policyController.getUserPolicies);

// POST /api/v1/policies/generate - Generate a policy
router.post('/generate', policyController.generatePolicy);

// GET /api/v1/policies/:id - Get a single policy
router.get('/:id', policyController.getPolicy);

// PUT /api/v1/policies/:id - Update policy
router.put('/:id', policyController.updatePolicy);

// PUT /api/v1/policies/:id/sections/:index - Update section
router.put('/:id/sections/:index', policyController.updateSection);

// POST /api/v1/policies/:id/sections - Add section
router.post('/:id/sections', policyController.addSection);

// DELETE /api/v1/policies/:id/sections/:index - Remove section
router.delete('/:id/sections/:index', policyController.removeSection);

// GET /api/v1/policies/:id/export - Export policy
router.get('/:id/export', policyController.exportPolicy);

// DELETE /api/v1/policies/:id - Delete policy
router.delete('/:id', policyController.deletePolicy);

module.exports = router;