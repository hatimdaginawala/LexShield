// backend/routes/caseLawRoutes.js
const express = require('express');
const router = express.Router();
const caseLawController = require('../controllers/caseLawController');
const { authMiddleware } = require('../middleware/auth');

// Public routes
router.get('/', caseLawController.search);
router.get('/:id', caseLawController.getCase);

// Protected routes
router.use(authMiddleware);

// Create case law (admin only)
router.post('/', caseLawController.createCase);

// Update case law (admin only)
router.put('/:id', caseLawController.updateCase);

// Delete case law (admin only)
router.delete('/:id', caseLawController.deleteCase);

// Get cases by act
router.get('/act/:actName', caseLawController.getByAct);

// Get cases by section
router.get('/section/:section', caseLawController.getBySection);

module.exports = router;