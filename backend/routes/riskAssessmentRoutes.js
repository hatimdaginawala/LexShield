// backend/routes/riskAssessmentRoutes.js
const express = require('express');
const router = express.Router();
const riskAssessmentController = require('../controllers/riskAssessmentController');
const { authMiddleware } = require('../middleware/auth');
const { body, param, query } = require('express-validator');

// All routes require authentication
router.use(authMiddleware);

// ============================================
// Statistics
// ============================================
router.get('/stats', riskAssessmentController.getStats);

// ============================================
// Create & Get Assessment
// ============================================

// Create risk assessment for an incident
router.post('/:incidentId',
  [
    param('incidentId').isMongoId().withMessage('Invalid incident ID'),
    body('title').notEmpty().withMessage('Title is required').isString(),
    body('description').optional().isString(),
    body('likelihood').notEmpty().withMessage('Likelihood is required').isInt({ min: 1, max: 5 }),
    body('impact').notEmpty().withMessage('Impact is required').isInt({ min: 1, max: 5 }),
    body('riskFactors').optional().isArray(),
    body('affectedAssets').optional().isArray(),
    body('existingControls').optional().isArray(),
    body('recommendations').optional().isArray()
  ],
  riskAssessmentController.createRiskAssessment
);

// Get risk assessment by incident
router.get('/:incidentId',
  [
    param('incidentId').isMongoId().withMessage('Invalid incident ID')
  ],
  riskAssessmentController.getAssessmentByIncident
);

// Get risk assessment by ID
router.get('/id/:id',
  [
    param('id').isMongoId().withMessage('Invalid assessment ID')
  ],
  riskAssessmentController.getAssessment
);

// ============================================
// Update Assessment
// ============================================

// Update risk assessment
router.put('/:id',
  [
    param('id').isMongoId().withMessage('Invalid assessment ID'),
    body('title').optional().isString(),
    body('description').optional().isString(),
    body('likelihood').optional().isInt({ min: 1, max: 5 }),
    body('impact').optional().isInt({ min: 1, max: 5 }),
    body('riskFactors').optional().isArray(),
    body('affectedAssets').optional().isArray(),
    body('existingControls').optional().isArray(),
    body('recommendations').optional().isArray()
  ],
  riskAssessmentController.updateAssessment
);

// ============================================
// Review & Approval
// ============================================

// Review risk assessment
router.put('/:id/review',
  [
    param('id').isMongoId().withMessage('Invalid assessment ID'),
    body('notes').optional().isString()
  ],
  riskAssessmentController.reviewAssessment
);

// Approve risk assessment
router.put('/:id/approve',
  [
    param('id').isMongoId().withMessage('Invalid assessment ID'),
    body('notes').optional().isString()
  ],
  riskAssessmentController.approveAssessment
);

// Archive risk assessment
router.put('/:id/archive',
  [
    param('id').isMongoId().withMessage('Invalid assessment ID')
  ],
  riskAssessmentController.archiveAssessment
);

// ============================================
// Delete
// ============================================

// Delete risk assessment
router.delete('/:id',
  [
    param('id').isMongoId().withMessage('Invalid assessment ID')
  ],
  riskAssessmentController.deleteAssessment
);

// ============================================
// Recommendations
// ============================================

// Generate recommendations
router.get('/:incidentId/recommendations',
  [
    param('incidentId').isMongoId().withMessage('Invalid incident ID')
  ],
  riskAssessmentController.generateRecommendations
);

// Update recommendation status
router.put('/:assessmentId/recommendations/:recommendationId',
  [
    param('assessmentId').isMongoId().withMessage('Invalid assessment ID'),
    param('recommendationId').notEmpty().withMessage('Recommendation ID is required'),
    body('status').notEmpty().withMessage('Status is required')
      .isIn(['pending', 'in_progress', 'implemented', 'rejected'])
  ],
  riskAssessmentController.updateRecommendationStatus
);

// ============================================
// Calculate Risk
// ============================================

// Calculate incident risk
router.get('/:incidentId/calculate',
  [
    param('incidentId').isMongoId().withMessage('Invalid incident ID')
  ],
  riskAssessmentController.calculateIncidentRisk
);

module.exports = router;