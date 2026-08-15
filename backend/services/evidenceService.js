// backend/services/evidenceService.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Evidence = require('../models/evidenceModel');
const ChainOfCustody = require('../models/chainOfCustodyModel');
const IncidentCase = require('../models/incidentCaseModel');
const logger = require('../config/logger');
const { EVIDENCE_TYPES } = require('../utils/constants');

class EvidenceService {
  constructor() {
    this.uploadDir = process.env.UPLOAD_DIR || './uploads/evidence';
    // Ensure upload directory exists
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  /**
   * Upload evidence file with SHA-256 verification
   */
  async uploadEvidence(incidentId, file, data, userId) {
    try {
      const {
        name,
        description,
        evidenceType,
        collectionMethod,
        source,
        sourceLocation,
        metadata
      } = data;

      // Validate incident exists
      const incident = await IncidentCase.findById(incidentId);
      if (!incident) {
        throw new Error('Incident not found');
      }

      // Validate required fields
      if (!name) throw new Error('Name is required');
      if (!description) throw new Error('Description is required');
      if (!evidenceType) throw new Error('Evidence type is required');
      if (!file) throw new Error('File is required');

      // Validate evidence type
      if (!Object.values(EVIDENCE_TYPES).includes(evidenceType)) {
        throw new Error(`Invalid evidence type: ${evidenceType}`);
      }

      // Validate file
      if (!file.buffer) {
        throw new Error('Invalid file upload');
      }

      // Validate file size
      const maxSize = parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024;
      if (file.size > maxSize) {
        throw new Error(`File size exceeds maximum of ${maxSize / 1024 / 1024}MB`);
      }

      // Generate SHA-256 from file buffer (server-side)
      const sha256 = this.calculateSha256(file.buffer);

      // Check for duplicate evidence by hash
      const existing = await Evidence.findOne({ sha256, isDeleted: false });
      if (existing) {
        throw new Error(`Duplicate evidence detected. Already exists with ID: ${existing.evidenceId}`);
      }

      // Generate evidence ID
      const evidenceId = `EVD-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

      // Create unique filename
      const ext = path.extname(file.originalname);
      const safeFileName = `${evidenceId}-${Date.now()}${ext}`;
      const filePath = path.join(this.uploadDir, safeFileName);

      // Save file to disk
      await fs.promises.writeFile(filePath, file.buffer);

      // Create evidence record
      const evidence = new Evidence({
        evidenceId,
        incidentId,
        name,
        description,
        evidenceType,
        fileName: file.originalname,
        filePath,
        mimeType: file.mimetype,
        fileSize: file.size,
        sha256,
        collectedBy: userId,
        collectedAt: new Date(),
        collectionMethod: collectionMethod || 'user_upload',
        source: source || 'user',
        sourceLocation: sourceLocation || '',
        status: 'uploaded',
        metadata: metadata || {},
        currentCustodian: userId,
        createdBy: userId,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      await evidence.save();

      // Create initial chain of custody event
      await this.createCustodyEvent(evidence._id, 'collected', userId, null, null, {
        reason: 'Evidence collected and uploaded',
        notes: `Uploaded by user ${userId}`,
        location: sourceLocation || 'System upload'
      });

      logger.info(`Evidence uploaded: ${evidenceId} for incident ${incidentId} by user ${userId}`);

      return evidence;
    } catch (error) {
      logger.error(`Upload evidence error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Calculate SHA-256 hash from buffer
   */
  calculateSha256(buffer) {
    const hash = crypto.createHash('sha256');
    hash.update(buffer);
    return hash.digest('hex');
  }

  /**
   * Calculate SHA-256 hash from file path
   */
  async calculateSha256FromFile(filePath) {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha256');
      const stream = fs.createReadStream(filePath);
      
      stream.on('data', (data) => hash.update(data));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
  }

  /**
   * Get evidence by ID
   */
  async getEvidence(id, userId) {
    try {
      const evidence = await Evidence.findById(id)
        .populate('collectedBy', 'name email')
        .populate('currentCustodian', 'name email')
        .populate('createdBy', 'name email');

      if (!evidence || evidence.isDeleted) {
        throw new Error('Evidence not found');
      }

      // Get custody history
      const custodyHistory = await ChainOfCustody.findByEvidence(evidence._id);

      return {
        ...evidence.toObject(),
        custodyHistory
      };
    } catch (error) {
      logger.error(`Get evidence error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get evidence by evidence ID
   */
  async getEvidenceById(evidenceId) {
    try {
      const evidence = await Evidence.findOne({ evidenceId, isDeleted: false })
        .populate('collectedBy', 'name email')
        .populate('currentCustodian', 'name email');

      if (!evidence) {
        throw new Error('Evidence not found');
      }

      return evidence;
    } catch (error) {
      logger.error(`Get evidence by ID error: ${error.message}`);
      throw error;
    }
  }

  /**
   * List evidence for an incident
   */
  async listEvidence(incidentId, options = {}) {
    try {
      const { limit = 20, page = 1, type, status } = options;

      const query = { incidentId, isDeleted: false };
      if (type) query.evidenceType = type;
      if (status) query.status = status;

      const skip = (page - 1) * limit;

      const [evidence, total] = await Promise.all([
        Evidence.find(query)
          .sort({ collectedAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate('collectedBy', 'name email')
          .populate('currentCustodian', 'name email'),
        Evidence.countDocuments(query)
      ]);

      return {
        evidence,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error(`List evidence error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Verify evidence integrity
   */
  async verifyIntegrity(id, userId) {
    try {
      const evidence = await Evidence.findById(id);
      if (!evidence || evidence.isDeleted) {
        throw new Error('Evidence not found');
      }

      // Read file and calculate hash
      const currentHash = await this.calculateSha256FromFile(evidence.filePath);
      const isIntact = evidence.sha256 === currentHash;

      // Update evidence status
      if (isIntact) {
        evidence.status = 'verified';
        evidence.updatedAt = new Date();
        evidence.updatedBy = userId;
        await evidence.save();

        // Create custody event for verification
        await this.createCustodyEvent(evidence._id, 'verified', userId, null, null, {
          reason: 'Integrity verification performed',
          notes: `Hash verified: ${currentHash.substring(0, 16)}...`
        });

        logger.info(`Evidence verified: ${evidence.evidenceId} by user ${userId}`);
      } else {
        evidence.status = 'corrupted';
        evidence.updatedAt = new Date();
        evidence.updatedBy = userId;
        await evidence.save();

        logger.warn(`Evidence integrity check FAILED: ${evidence.evidenceId} by user ${userId}`);
      }

      return {
        evidence,
        isIntact,
        storedHash: evidence.sha256,
        computedHash: currentHash
      };
    } catch (error) {
      logger.error(`Verify integrity error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update evidence metadata
   */
  async updateEvidence(id, data, userId) {
    try {
      const evidence = await Evidence.findById(id);
      if (!evidence || evidence.isDeleted) {
        throw new Error('Evidence not found');
      }

      const allowedFields = ['name', 'description', 'metadata', 'source', 'sourceLocation'];
      let updated = false;

      allowedFields.forEach(field => {
        if (data[field] !== undefined) {
          evidence[field] = data[field];
          updated = true;
        }
      });

      if (updated) {
        evidence.updatedAt = new Date();
        evidence.updatedBy = userId;
        await evidence.save();
        logger.info(`Evidence updated: ${evidence.evidenceId} by user ${userId}`);
      }

      return evidence;
    } catch (error) {
      logger.error(`Update evidence error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Download evidence
   */
  async downloadEvidence(id, userId) {
    try {
      const evidence = await Evidence.findById(id);
      if (!evidence || evidence.isDeleted) {
        throw new Error('Evidence not found');
      }

      // Check if file exists
      if (!fs.existsSync(evidence.filePath)) {
        throw new Error('Evidence file not found on disk');
      }

      // Create custody event for download
      await this.createCustodyEvent(evidence._id, 'downloaded', userId, null, null, {
        reason: 'Evidence downloaded',
        notes: `Downloaded by user ${userId}`
      });

      logger.info(`Evidence downloaded: ${evidence.evidenceId} by user ${userId}`);

      return {
        evidence,
        filePath: evidence.filePath,
        fileName: evidence.fileName,
        mimeType: evidence.mimeType
      };
    } catch (error) {
      logger.error(`Download evidence error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Delete evidence
   */
  async deleteEvidence(id, userId, reason) {
    try {
      const evidence = await Evidence.findById(id);
      if (!evidence || evidence.isDeleted) {
        throw new Error('Evidence not found');
      }

      // Soft delete - mark as deleted but keep file
      evidence.isDeleted = true;
      evidence.deletedAt = new Date();
      evidence.deletedBy = userId;
      evidence.deletionReason = reason || 'No reason provided';
      evidence.updatedAt = new Date();
      evidence.updatedBy = userId;
      await evidence.save();

      // Create custody event for deletion
      await this.createCustodyEvent(evidence._id, 'archived', userId, null, null, {
        reason: `Evidence archived: ${reason || 'No reason provided'}`
      });

      logger.info(`Evidence archived: ${evidence.evidenceId} by user ${userId}`);

      return evidence;
    } catch (error) {
      logger.error(`Delete evidence error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Permanently delete evidence (admin only)
   */
  async permanentlyDeleteEvidence(id, userId) {
    try {
      const evidence = await Evidence.findById(id);
      if (!evidence) {
        throw new Error('Evidence not found');
      }

      // Delete file from disk
      if (fs.existsSync(evidence.filePath)) {
        await fs.promises.unlink(evidence.filePath);
      }

      // Delete custody events
      await ChainOfCustody.deleteMany({ evidenceId: evidence._id });

      // Delete evidence record
      await evidence.deleteOne();

      logger.info(`Evidence permanently deleted: ${evidence.evidenceId} by user ${userId}`);

      return evidence;
    } catch (error) {
      logger.error(`Permanently delete evidence error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get evidence statistics for an incident
   */
  async getStats(incidentId) {
    try {
      const stats = await Evidence.getStats(incidentId);
      return stats[0] || { total: 0, totalSize: 0, typeBreakdown: {}, statusBreakdown: {} };
    } catch (error) {
      logger.error(`Get evidence stats error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Transfer custody of evidence
   */
  async transferCustody(evidenceId, fromUserId, toUserId, reason, notes, performedBy) {
    try {
      const evidence = await Evidence.findById(evidenceId);
      if (!evidence || evidence.isDeleted) {
        throw new Error('Evidence not found');
      }

      // Create custody transfer event
      const custodyEvent = await this.createCustodyEvent(
        evidence._id,
        'transferred',
        performedBy,
        fromUserId,
        toUserId,
        {
          reason,
          notes,
          location: evidence.sourceLocation
        }
      );

      // Update evidence custodian
      evidence.currentCustodian = toUserId;
      evidence.updatedAt = new Date();
      evidence.updatedBy = performedBy;
      await evidence.save();

      logger.info(`Custody transferred: ${evidence.evidenceId} from ${fromUserId} to ${toUserId} by ${performedBy}`);

      return {
        evidence,
        custodyEvent
      };
    } catch (error) {
      logger.error(`Transfer custody error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Create chain of custody event (internal method)
   */
  async createCustodyEvent(evidenceId, action, performedBy, fromUser, toUser, details) {
    try {
      const eventId = `CUST-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

      const custodyEvent = new ChainOfCustody({
        eventId,
        evidenceId,
        action,
        performedBy,
        fromUser: fromUser || null,
        toUser: toUser || null,
        timestamp: new Date(),
        reason: details?.reason || 'No reason provided',
        notes: details?.notes || '',
        location: details?.location || '',
        createdBy: performedBy
      });

      await custodyEvent.save();
      logger.info(`Custody event created: ${eventId} for evidence ${evidenceId}`);

      return custodyEvent;
    } catch (error) {
      logger.error(`Create custody event error: ${error.message}`);
      throw error;
    }
  }
}

module.exports = new EvidenceService();