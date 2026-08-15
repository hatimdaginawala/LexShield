// backend/routes/incidentCaseRoutes.js
const express = require('express');
const router = express.Router();
const incidentCaseController = require('../controllers/incidentCaseController');
const { authMiddleware } = require('../middleware/auth');
const { validate, validators } = require('../middleware/validation');
const { body, param, query } = require('express-validator');

// All routes require authentication
router.use(authMiddleware);

// ============================================
// Statistics
// ============================================
router.get('/stats', incidentCaseController.getStats);

// ============================================
// CRUD Operations
// ============================================

// Create incident
router.post('/',
  [
    body('title').notEmpty().withMessage('Title is required').isLength({ min: 3, max: 200 }),
    body('description').notEmpty().withMessage('Description is required'),
    body('incidentType').notEmpty().withMessage('Incident type is required'),
    body('incidentDate').notEmpty().withMessage('Incident date is required').isISO8601(),
    body('discoveredDate').notEmpty().withMessage('Discovery date is required').isISO8601(),
    body('severity').optional().isIn(['low', 'medium', 'high', 'critical']),
    body('priority').optional().isIn(['low', 'medium', 'high', 'critical']),
    body('source').optional().isIn(['internal', 'customer', 'vendor', 'regulator', 'cert', 'other']),
    body('detectionMethod').optional().isIn(['automated', 'manual', 'reported', 'audit', 'other'])
  ],
  incidentCaseController.createIncident
);

// List incidents with filters
router.get('/',
  [
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('page').optional().isInt({ min: 1 }),
    query('status').optional().isIn(['open', 'under_investigation', 'legal_analysis', 'compliance_review', 'resolved', 'closed', 'archived']),
    query('severity').optional().isIn(['low', 'medium', 'high', 'critical']),
    query('incidentType').optional().isString(),
    query('assignedTo').optional().isMongoId(),
    query('fromDate').optional().isISO8601(),
    query('toDate').optional().isISO8601(),
    query('sortBy').optional().isIn(['createdAt', 'updatedAt', 'incidentDate', 'severity', 'status']),
    query('sortOrder').optional().isIn(['asc', 'desc'])
  ],
  incidentCaseController.listIncidents
);

// Get incident by ID
router.get('/:id',
  [
    param('id').isMongoId().withMessage('Invalid incident ID')
  ],
  incidentCaseController.getIncident
);

// Get incident by case ID
router.get('/case/:caseId',
  [
    param('caseId').notEmpty().withMessage('Case ID is required')
  ],
  incidentCaseController.getIncidentByCaseId
);

// Update incident
router.put('/:id',
  [
    param('id').isMongoId().withMessage('Invalid incident ID'),
    body('title').optional().isLength({ min: 3, max: 200 }),
    body('description').optional(),
    body('incidentType').optional().isString(),
    body('severity').optional().isIn(['low', 'medium', 'high', 'critical']),
    body('priority').optional().isIn(['low', 'medium', 'high', 'critical'])
  ],
  incidentCaseController.updateIncident
);

// Delete incident
router.delete('/:id',
  [
    param('id').isMongoId().withMessage('Invalid incident ID')
  ],
  incidentCaseController.deleteIncident
);

// ============================================
// Status Management
// ============================================

// Update incident status
router.put('/:id/status',
  [
    param('id').isMongoId().withMessage('Invalid incident ID'),
    body('status').notEmpty().withMessage('Status is required')
      .isIn(['open', 'under_investigation', 'legal_analysis', 'compliance_review', 'resolved', 'closed', 'archived']),
    body('notes').optional().isString()
  ],
  incidentCaseController.updateStatus
);

// Update incident severity
router.put('/:id/severity',
  [
    param('id').isMongoId().withMessage('Invalid incident ID'),
    body('severity').notEmpty().withMessage('Severity is required')
      .isIn(['low', 'medium', 'high', 'critical'])
  ],
  incidentCaseController.updateSeverity
);

// ============================================
// Assignment & Team Management
// ============================================

// Assign incident to user
router.put('/:id/assign',
  [
    param('id').isMongoId().withMessage('Invalid incident ID'),
    body('assignedTo').notEmpty().withMessage('Assigned user ID is required').isMongoId()
  ],
  incidentCaseController.assignIncident
);

// Add team member
router.post('/:id/team',
  [
    param('id').isMongoId().withMessage('Invalid incident ID'),
    body('userId').notEmpty().withMessage('User ID is required').isMongoId(),
    body('role').notEmpty().withMessage('Role is required')
      .isIn(['lead', 'investigator', 'analyst', 'legal', 'compliance', 'support'])
  ],
  incidentCaseController.addTeamMember
);

// Remove team member
router.delete('/:id/team/:userId',
  [
    param('id').isMongoId().withMessage('Invalid incident ID'),
    param('userId').isMongoId().withMessage('Invalid user ID')
  ],
  incidentCaseController.removeTeamMember
);

// ============================================
// Timeline
// ============================================

// Get incident timeline
router.get('/:id/timeline',
  [
    param('id').isMongoId().withMessage('Invalid incident ID')
  ],
  incidentCaseController.getTimeline
);

module.exports = router;