// backend/routes/legalAnalysisRoutes.js
const express = require('express');
const router = express.Router();
const legalAnalysisController = require('../controllers/legalAnalysisController');
const { authMiddleware } = require('../middleware/auth');
const { body, param, query } = require('express-validator');

console.log('✅ legalAnalysisRoutes loaded!');

// ============================================
// PUBLIC ROUTES (No Auth Required)
// ============================================

// Test route
router.get('/test', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Analysis route is working!',
    timestamp: new Date().toISOString()
  });
});

// ============================================
// PROTECTED ROUTES (Auth Required)
// ============================================

// Apply auth middleware ONLY to routes below this line
router.use(authMiddleware);

// Run Analysis - POST
router.post('/:incidentId',
  [
    param('incidentId').isMongoId().withMessage('Invalid incident ID'),
    body('focusAreas').optional().isArray(),
    body('focusAreas.*').optional().isString(),
    body('maxResults').optional().isInt({ min: 1, max: 20 })
  ],
  legalAnalysisController.runAnalysis
);

// Get Analysis by Incident ID - GET
router.get('/:incidentId',
  [
    param('incidentId').isMongoId().withMessage('Invalid incident ID')
  ],
  legalAnalysisController.getAnalysis
);

// Get Analysis by Analysis ID - GET
router.get('/id/:id',
  [
    param('id').notEmpty().withMessage('Analysis ID is required')
  ],
  legalAnalysisController.getAnalysisById
);

// Search - GET
router.get('/search',
  [
    query('q').notEmpty().withMessage('Search query is required').isString(),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('page').optional().isInt({ min: 1 })
  ],
  legalAnalysisController.searchAnalysis
);

// Citations - GET
router.get('/:id/citations',
  [
    param('id').notEmpty().withMessage('Analysis ID is required')
  ],
  legalAnalysisController.getCitations
);

// Export - GET
router.get('/:id/export',
  [
    param('id').notEmpty().withMessage('Analysis ID is required'),
    query('format').optional().isIn(['json', 'markdown'])
  ],
  legalAnalysisController.exportAnalysis
);

// Compare - GET
router.get('/compare/:id1/:id2',
  [
    param('id1').notEmpty().withMessage('First analysis ID is required'),
    param('id2').notEmpty().withMessage('Second analysis ID is required')
  ],
  legalAnalysisController.compareAnalyses
);

module.exports = router;