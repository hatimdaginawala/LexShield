// backend/routes/chainOfCustodyRoutes.js
const express = require('express');
const router = express.Router();
const chainOfCustodyController = require('../controllers/chainOfCustodyController');
const { authMiddleware } = require('../middleware/auth');
const { body, param, query } = require('express-validator');

// All routes require authentication
router.use(authMiddleware);

// ============================================
// Custody History & Timeline
// ============================================

// Get custody history for evidence
router.get('/evidence/:evidenceId',
  [
    param('evidenceId').isMongoId().withMessage('Invalid evidence ID'),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('page').optional().isInt({ min: 1 })
  ],
  chainOfCustodyController.getCustodyHistory
);

// Get full custody timeline
router.get('/evidence/:evidenceId/timeline',
  [
    param('evidenceId').isMongoId().withMessage('Invalid evidence ID')
  ],
  chainOfCustodyController.getCustodyTimeline
);

// ============================================
// Statistics & Verification
// ============================================

// Get custody statistics
router.get('/evidence/:evidenceId/stats',
  [
    param('evidenceId').isMongoId().withMessage('Invalid evidence ID')
  ],
  chainOfCustodyController.getCustodyStats
);

// Verify custody chain completeness
router.get('/evidence/:evidenceId/verify',
  [
    param('evidenceId').isMongoId().withMessage('Invalid evidence ID')
  ],
  chainOfCustodyController.verifyCustodyChain
);

// Find all evidence with custody issues (admin/moderator only)
router.get('/issues',
  chainOfCustodyController.findCustodyIssues
);

// ============================================
// Export
// ============================================

// Export custody chain as report
router.get('/evidence/:evidenceId/export',
  [
    param('evidenceId').isMongoId().withMessage('Invalid evidence ID'),
    query('format').optional().isIn(['json', 'markdown'])
  ],
  chainOfCustodyController.exportCustodyChain
);

// ============================================
// Audit Events
// ============================================

// Create view event (audit)
router.post('/evidence/:evidenceId/view',
  [
    param('evidenceId').isMongoId().withMessage('Invalid evidence ID'),
    body('reason').optional().isString()
  ],
  chainOfCustodyController.createViewEvent
);

// Get custody event by ID
router.get('/event/:eventId',
  [
    param('eventId').notEmpty().withMessage('Event ID is required')
  ],
  chainOfCustodyController.getCustodyEvent
);

module.exports = router;