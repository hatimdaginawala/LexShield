// backend/controllers/chainOfCustodyController.js
const ApiResponse = require('../utils/apiResponse');
const logger = require('../config/logger');
const chainOfCustodyService = require('../services/chainOfCustodyService');

class ChainOfCustodyController {
  /**
   * Get custody history for evidence
   * GET /api/v1/custody/evidence/:evidenceId
   */
  async getCustodyHistory(req, res, next) {
    try {
      const { evidenceId } = req.params;
      const { limit = 50, page = 1 } = req.query;

      const result = await chainOfCustodyService.getCustodyHistory(evidenceId, {
        limit: parseInt(limit),
        page: parseInt(page)
      });

      if (!result) {
        return ApiResponse.notFound(res, 'Evidence not found');
      }

      return ApiResponse.success(res, result, 'Custody history retrieved successfully');
    } catch (error) {
      logger.error(`Get custody history error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get full custody timeline for evidence
   * GET /api/v1/custody/evidence/:evidenceId/timeline
   */
  async getCustodyTimeline(req, res, next) {
    try {
      const { evidenceId } = req.params;
      const result = await chainOfCustodyService.getCustodyTimeline(evidenceId);

      if (!result) {
        return ApiResponse.notFound(res, 'Evidence not found');
      }

      return ApiResponse.success(res, result, 'Custody timeline retrieved successfully');
    } catch (error) {
      logger.error(`Get custody timeline error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get custody statistics for evidence
   * GET /api/v1/custody/evidence/:evidenceId/stats
   */
  async getCustodyStats(req, res, next) {
    try {
      const { evidenceId } = req.params;
      const result = await chainOfCustodyService.getCustodyStats(evidenceId);

      if (!result) {
        return ApiResponse.notFound(res, 'Evidence not found');
      }

      return ApiResponse.success(res, result, 'Custody statistics retrieved successfully');
    } catch (error) {
      logger.error(`Get custody stats error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Verify custody chain completeness
   * GET /api/v1/custody/evidence/:evidenceId/verify
   */
  async verifyCustodyChain(req, res, next) {
    try {
      const { evidenceId } = req.params;
      const result = await chainOfCustodyService.verifyCustodyChain(evidenceId);

      if (!result) {
        return ApiResponse.notFound(res, 'Evidence not found');
      }

      const message = result.isComplete
        ? 'Custody chain is complete and verified'
        : 'Custody chain has issues - review the report';

      return ApiResponse.success(res, result, message);
    } catch (error) {
      logger.error(`Verify custody chain error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Find all evidence with custody issues
   * GET /api/v1/custody/issues
   */
  async findCustodyIssues(req, res, next) {
    try {
      // Check if user has admin or moderator role
      if (!['admin', 'moderator'].includes(req.user.role)) {
        return ApiResponse.forbidden(res, 'Insufficient permissions');
      }

      const issues = await chainOfCustodyService.findCustodyIssues();
      return ApiResponse.success(res, issues, 'Custody issues retrieved successfully');
    } catch (error) {
      logger.error(`Find custody issues error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Export custody chain as report
   * GET /api/v1/custody/evidence/:evidenceId/export
   */
  async exportCustodyChain(req, res, next) {
    try {
      const { evidenceId } = req.params;
      const { format = 'json' } = req.query;

      const result = await chainOfCustodyService.exportCustodyChain(evidenceId, format);

      if (!result) {
        return ApiResponse.notFound(res, 'Evidence not found');
      }

      if (format === 'json') {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
        return res.send(result.content);
      } else {
        res.setHeader('Content-Type', 'text/markdown');
        res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
        return res.send(result.content);
      }
    } catch (error) {
      logger.error(`Export custody chain error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Create view event (for audit purposes)
   * POST /api/v1/custody/evidence/:evidenceId/view
   */
  async createViewEvent(req, res, next) {
    try {
      const { evidenceId } = req.params;
      const { reason } = req.body;

      const event = await chainOfCustodyService.createViewEvent(
        evidenceId,
        req.userId,
        reason || 'Evidence viewed'
      );

      if (!event) {
        return ApiResponse.notFound(res, 'Evidence not found');
      }

      return ApiResponse.success(res, event, 'View event recorded successfully');
    } catch (error) {
      logger.error(`Create view event error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get custody event by ID
   * GET /api/v1/custody/event/:eventId
   */
  async getCustodyEvent(req, res, next) {
    try {
      const { eventId } = req.params;
      const event = await chainOfCustodyService.getCustodyEvent(eventId);

      if (!event) {
        return ApiResponse.notFound(res, 'Custody event not found');
      }

      return ApiResponse.success(res, event, 'Custody event retrieved successfully');
    } catch (error) {
      logger.error(`Get custody event error: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new ChainOfCustodyController();