// backend/routes/caseLawRoutes.js
const express = require('express');
const router = express.Router();
const caseLawController = require('../controllers/caseLawController');
const { authMiddleware } = require('../middleware/auth');
const { validate, validators } = require('../middleware/validation');

// Public routes (no authentication required)
router.get('/', caseLawController.search);
router.get('/stats', caseLawController.getStats);
router.get('/recent', caseLawController.getRecent);
router.get('/landmark', caseLawController.getLandmark);

// Get by Act/Section/Court
router.get('/act/:actName', caseLawController.getByAct);
router.get('/section/:section', caseLawController.getBySection);
router.get('/court/:court', caseLawController.getByCourt);
router.get('/category/:category', caseLawController.getByCategory);

// Get single case (public)
router.get('/:id', caseLawController.getCase);
router.get('/:id/related', caseLawController.getRelatedCases);

// Protected routes (authentication required)
router.use(authMiddleware);

// Admin only routes
router.post('/', caseLawController.createCase);
router.put('/:id', caseLawController.updateCase);
router.delete('/:id', caseLawController.deleteCase);

module.exports = router;