// backend/routes/evidenceRoutes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const evidenceController = require('../controllers/evidenceController');
const { authMiddleware } = require('../middleware/auth');
const { validate, validators } = require('../middleware/validation');
const { body, param, query } = require('express-validator');

// Configure multer for memory storage (we'll handle file storage in service)
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10MB default
  },
  fileFilter: (req, file, cb) => {
    // Allowed file types
    const allowedTypes = [
      'application/pdf',
      'text/plain',
      'application/json',
      'application/zip',
      'image/png',
      'image/jpeg',
      'application/vnd.tcpdump.pcap',
      'application/x-pcap',
      'application/vnd.pcap'
    ];
    
    if (allowedTypes.includes(file.mimetype) || 
        file.originalname.endsWith('.log') ||
        file.originalname.endsWith('.pcap')) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type: ${file.mimetype}`), false);
    }
  }
});

// All routes require authentication
router.use(authMiddleware);

// ============================================
// Evidence Types
// ============================================
router.get('/types', evidenceController.getEvidenceTypes);

// ============================================
// CRUD Operations
// ============================================

// Upload evidence
router.post('/',
  upload.single('file'),
  [
    body('incidentId').notEmpty().withMessage('Incident ID is required').isMongoId(),
    body('name').optional().isString(),
    body('description').optional().isString(),
    body('evidenceType').optional().isString(),
    body('collectionMethod').optional().isIn(['manual', 'automated', 'export', 'user_upload', 'other']),
    body('source').optional().isIn(['system_log', 'network', 'endpoint', 'cloud', 'mobile', 'email', 'user', 'other'])
  ],
  evidenceController.uploadEvidence
);

// List evidence for an incident
router.get('/incident/:incidentId',
  [
    param('incidentId').isMongoId().withMessage('Invalid incident ID'),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('page').optional().isInt({ min: 1 }),
    query('type').optional().isString(),
    query('status').optional().isIn(['uploaded', 'verified', 'analyzed', 'archived', 'corrupted'])
  ],
  evidenceController.listEvidence
);

// Get evidence by ID
router.get('/:id',
  [
    param('id').isMongoId().withMessage('Invalid evidence ID')
  ],
  evidenceController.getEvidence
);

// Get evidence by evidence ID
router.get('/evid/:evidenceId',
  [
    param('evidenceId').notEmpty().withMessage('Evidence ID is required')
  ],
  evidenceController.getEvidenceByEvidenceId
);

// Update evidence metadata
router.put('/:id',
  [
    param('id').isMongoId().withMessage('Invalid evidence ID'),
    body('name').optional().isString(),
    body('description').optional().isString(),
    body('source').optional().isString(),
    body('sourceLocation').optional().isString()
  ],
  evidenceController.updateEvidence
);

// Delete evidence (soft delete)
router.delete('/:id',
  [
    param('id').isMongoId().withMessage('Invalid evidence ID'),
    body('reason').optional().isString()
  ],
  evidenceController.deleteEvidence
);

// Permanently delete evidence (admin only)
router.delete('/:id/permanent',
  [
    param('id').isMongoId().withMessage('Invalid evidence ID')
  ],
  evidenceController.permanentlyDeleteEvidence
);

// ============================================
// Integrity & Verification
// ============================================

// Verify evidence integrity (SHA-256 check)
router.get('/:id/verify',
  [
    param('id').isMongoId().withMessage('Invalid evidence ID')
  ],
  evidenceController.verifyIntegrity
);

// ============================================
// Download
// ============================================

// Download evidence
router.get('/:id/download',
  [
    param('id').isMongoId().withMessage('Invalid evidence ID')
  ],
  evidenceController.downloadEvidence
);

// ============================================
// Statistics
// ============================================

// Get evidence statistics for an incident
router.get('/incident/:incidentId/stats',
  [
    param('incidentId').isMongoId().withMessage('Invalid incident ID')
  ],
  evidenceController.getStats
);

// ============================================
// Custody Transfer
// ============================================

// Transfer custody of evidence
router.post('/:id/transfer',
  [
    param('id').isMongoId().withMessage('Invalid evidence ID'),
    body('toUserId').notEmpty().withMessage('Target user ID is required').isMongoId(),
    body('reason').notEmpty().withMessage('Transfer reason is required').isString(),
    body('notes').optional().isString()
  ],
  evidenceController.transferCustody
);

module.exports = router;