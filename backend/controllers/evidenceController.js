// backend/controllers/evidenceController.js
const ApiResponse = require('../utils/apiResponse');
const logger = require('../config/logger');
const evidenceService = require('../services/evidenceService');
const { EVIDENCE_TYPES } = require('../utils/constants');

class EvidenceController {
  /**
   * Upload evidence file
   * POST /api/v1/evidence
   */
  async uploadEvidence(req, res, next) {
    try {
      const { incidentId } = req.body;
      const file = req.file;

      if (!incidentId) {
        return ApiResponse.badRequest(res, 'Incident ID is required');
      }

      if (!file) {
        return ApiResponse.badRequest(res, 'File is required');
      }

      const {
        name,
        description,
        evidenceType,
        collectionMethod,
        source,
        sourceLocation,
        metadata
      } = req.body;

      // Parse metadata if provided as JSON string
      let parsedMetadata = metadata;
      if (metadata && typeof metadata === 'string') {
        try {
          parsedMetadata = JSON.parse(metadata);
        } catch (e) {
          // Keep as is if not valid JSON
          parsedMetadata = metadata;
        }
      }

      const evidence = await evidenceService.uploadEvidence(
        incidentId,
        file,
        {
          name: name || file.originalname,
          description: description || `Evidence uploaded: ${file.originalname}`,
          evidenceType: evidenceType || 'other',
          collectionMethod: collectionMethod || 'user_upload',
          source: source || 'user',
          sourceLocation: sourceLocation || '',
          metadata: parsedMetadata || {}
        },
        req.userId
      );

      return ApiResponse.created(res, evidence, 'Evidence uploaded successfully');
    } catch (error) {
      logger.error(`Upload evidence error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get evidence by ID
   * GET /api/v1/evidence/:id
   */
  async getEvidence(req, res, next) {
    try {
      const { id } = req.params;
      const evidence = await evidenceService.getEvidence(id, req.userId);

      if (!evidence) {
        return ApiResponse.notFound(res, 'Evidence not found');
      }

      return ApiResponse.success(res, evidence, 'Evidence retrieved successfully');
    } catch (error) {
      logger.error(`Get evidence error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get evidence by evidence ID
   * GET /api/v1/evidence/evid/:evidenceId
   */
  async getEvidenceByEvidenceId(req, res, next) {
    try {
      const { evidenceId } = req.params;
      const evidence = await evidenceService.getEvidenceById(evidenceId);

      if (!evidence) {
        return ApiResponse.notFound(res, 'Evidence not found');
      }

      return ApiResponse.success(res, evidence, 'Evidence retrieved successfully');
    } catch (error) {
      logger.error(`Get evidence by ID error: ${error.message}`);
      next(error);
    }
  }

  /**
   * List evidence for an incident
   * GET /api/v1/evidence/incident/:incidentId
   */
  async listEvidence(req, res, next) {
    try {
      const { incidentId } = req.params;
      const { limit = 20, page = 1, type, status } = req.query;

      const result = await evidenceService.listEvidence(incidentId, {
        limit: parseInt(limit),
        page: parseInt(page),
        type,
        status
      });

      return ApiResponse.paginated(
        res,
        result.evidence,
        result.pagination,
        'Evidence retrieved successfully'
      );
    } catch (error) {
      logger.error(`List evidence error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Update evidence metadata
   * PUT /api/v1/evidence/:id
   */
  async updateEvidence(req, res, next) {
    try {
      const { id } = req.params;
      const { name, description, metadata, source, sourceLocation } = req.body;

      const evidence = await evidenceService.updateEvidence(
        id,
        { name, description, metadata, source, sourceLocation },
        req.userId
      );

      if (!evidence) {
        return ApiResponse.notFound(res, 'Evidence not found');
      }

      return ApiResponse.success(res, evidence, 'Evidence updated successfully');
    } catch (error) {
      logger.error(`Update evidence error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Verify evidence integrity
   * GET /api/v1/evidence/:id/verify
   */
  async verifyIntegrity(req, res, next) {
    try {
      const { id } = req.params;
      const result = await evidenceService.verifyIntegrity(id, req.userId);

      if (!result) {
        return ApiResponse.notFound(res, 'Evidence not found');
      }

      const message = result.isIntact
        ? 'Evidence integrity verified successfully'
        : 'Evidence integrity check FAILED - file may be corrupted';

      return ApiResponse.success(res, result, message);
    } catch (error) {
      logger.error(`Verify integrity error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Download evidence
   * GET /api/v1/evidence/:id/download
   */
  async downloadEvidence(req, res, next) {
    try {
      const { id } = req.params;
      const result = await evidenceService.downloadEvidence(id, req.userId);

      if (!result) {
        return ApiResponse.notFound(res, 'Evidence not found');
      }

      const { evidence, filePath, fileName, mimeType } = result;

      // Set response headers
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
      res.setHeader('Content-Type', mimeType || 'application/octet-stream');
      res.setHeader('X-Evidence-Id', evidence.evidenceId);
      res.setHeader('X-SHA-256', evidence.sha256);

      // Send file
      return res.sendFile(filePath);
    } catch (error) {
      logger.error(`Download evidence error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Delete evidence (soft delete)
   * DELETE /api/v1/evidence/:id
   */
  async deleteEvidence(req, res, next) {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      const evidence = await evidenceService.deleteEvidence(id, req.userId, reason);

      if (!evidence) {
        return ApiResponse.notFound(res, 'Evidence not found');
      }

      return ApiResponse.success(res, evidence, 'Evidence archived successfully');
    } catch (error) {
      logger.error(`Delete evidence error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Permanently delete evidence (admin only)
   * DELETE /api/v1/evidence/:id/permanent
   */
  async permanentlyDeleteEvidence(req, res, next) {
    try {
      const { id } = req.params;

      // Check admin role
      if (req.user.role !== 'admin') {
        return ApiResponse.forbidden(res, 'Admin access required');
      }

      const evidence = await evidenceService.permanentlyDeleteEvidence(id, req.userId);

      if (!evidence) {
        return ApiResponse.notFound(res, 'Evidence not found');
      }

      return ApiResponse.success(res, null, 'Evidence permanently deleted');
    } catch (error) {
      logger.error(`Permanently delete evidence error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get evidence statistics for an incident
   * GET /api/v1/evidence/incident/:incidentId/stats
   */
  async getStats(req, res, next) {
    try {
      const { incidentId } = req.params;
      const stats = await evidenceService.getStats(incidentId);

      return ApiResponse.success(res, stats, 'Evidence statistics retrieved successfully');
    } catch (error) {
      logger.error(`Get stats error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Transfer custody of evidence
   * POST /api/v1/evidence/:id/transfer
   */
  async transferCustody(req, res, next) {
    try {
      const { id } = req.params;
      const { toUserId, reason, notes } = req.body;

      if (!toUserId) {
        return ApiResponse.badRequest(res, 'Target user ID is required');
      }
      if (!reason) {
        return ApiResponse.badRequest(res, 'Transfer reason is required');
      }

      const result = await evidenceService.transferCustody(
        id,
        req.userId,
        toUserId,
        reason,
        notes,
        req.userId
      );

      if (!result) {
        return ApiResponse.notFound(res, 'Evidence not found');
      }

      return ApiResponse.success(res, result, 'Custody transferred successfully');
    } catch (error) {
      logger.error(`Transfer custody error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get evidence types
   * GET /api/v1/evidence/types
   */
  async getEvidenceTypes(req, res, next) {
    try {
      const types = Object.values(EVIDENCE_TYPES);
      return ApiResponse.success(res, types, 'Evidence types retrieved successfully');
    } catch (error) {
      logger.error(`Get evidence types error: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new EvidenceController();