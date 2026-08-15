// backend/controllers/riskAssessmentController.js
const ApiResponse = require('../utils/apiResponse');
const logger = require('../config/logger');
const riskAssessmentService = require('../services/riskAssessmentService');

class RiskAssessmentController {
  /**
   * Create a risk assessment for an incident
   * POST /api/v1/risk/:incidentId
   */
  async createRiskAssessment(req, res, next) {
    try {
      const { incidentId } = req.params;
      const {
        title,
        description,
        likelihood,
        impact,
        riskFactors,
        affectedAssets,
        existingControls,
        recommendations
      } = req.body;

      // Validate required fields
      if (!title) {
        return ApiResponse.badRequest(res, 'Title is required');
      }
      if (!likelihood || likelihood < 1 || likelihood > 5) {
        return ApiResponse.badRequest(res, 'Likelihood must be between 1 and 5');
      }
      if (!impact || impact < 1 || impact > 5) {
        return ApiResponse.badRequest(res, 'Impact must be between 1 and 5');
      }

      const assessment = await riskAssessmentService.createRiskAssessment(
        incidentId,
        {
          title,
          description,
          likelihood,
          impact,
          riskFactors,
          affectedAssets,
          existingControls,
          recommendations
        },
        req.userId
      );

      return ApiResponse.created(res, assessment, 'Risk assessment created successfully');
    } catch (error) {
      logger.error(`Create risk assessment error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get risk assessment by incident
   * GET /api/v1/risk/:incidentId
   */
  async getAssessmentByIncident(req, res, next) {
    try {
      const { incidentId } = req.params;
      const result = await riskAssessmentService.getAssessmentByIncident(incidentId);

      if (!result) {
        return ApiResponse.notFound(res, 'Risk assessment not found');
      }

      return ApiResponse.success(res, result, 'Risk assessment retrieved successfully');
    } catch (error) {
      logger.error(`Get assessment by incident error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get risk assessment by ID
   * GET /api/v1/risk/id/:id
   */
  async getAssessment(req, res, next) {
    try {
      const { id } = req.params;
      const assessment = await riskAssessmentService.getAssessment(id);

      if (!assessment) {
        return ApiResponse.notFound(res, 'Risk assessment not found');
      }

      return ApiResponse.success(res, assessment, 'Risk assessment retrieved successfully');
    } catch (error) {
      logger.error(`Get assessment error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Update risk assessment
   * PUT /api/v1/risk/:id
   */
  async updateAssessment(req, res, next) {
    try {
      const { id } = req.params;
      const assessment = await riskAssessmentService.updateAssessment(id, req.body, req.userId);

      if (!assessment) {
        return ApiResponse.notFound(res, 'Risk assessment not found');
      }

      return ApiResponse.success(res, assessment, 'Risk assessment updated successfully');
    } catch (error) {
      logger.error(`Update assessment error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Review risk assessment
   * PUT /api/v1/risk/:id/review
   */
  async reviewAssessment(req, res, next) {
    try {
      const { id } = req.params;
      const { notes } = req.body;

      const assessment = await riskAssessmentService.reviewAssessment(id, req.userId, notes);

      if (!assessment) {
        return ApiResponse.notFound(res, 'Risk assessment not found');
      }

      return ApiResponse.success(res, assessment, 'Risk assessment reviewed successfully');
    } catch (error) {
      logger.error(`Review assessment error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Approve risk assessment
   * PUT /api/v1/risk/:id/approve
   */
  async approveAssessment(req, res, next) {
    try {
      const { id } = req.params;
      const { notes } = req.body;

      const assessment = await riskAssessmentService.approveAssessment(id, req.userId, notes);

      if (!assessment) {
        return ApiResponse.notFound(res, 'Risk assessment not found');
      }

      return ApiResponse.success(res, assessment, 'Risk assessment approved successfully');
    } catch (error) {
      logger.error(`Approve assessment error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Archive risk assessment
   * PUT /api/v1/risk/:id/archive
   */
  async archiveAssessment(req, res, next) {
    try {
      const { id } = req.params;

      const assessment = await riskAssessmentService.archiveAssessment(id, req.userId);

      if (!assessment) {
        return ApiResponse.notFound(res, 'Risk assessment not found');
      }

      return ApiResponse.success(res, assessment, 'Risk assessment archived successfully');
    } catch (error) {
      logger.error(`Archive assessment error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Delete risk assessment
   * DELETE /api/v1/risk/:id
   */
  async deleteAssessment(req, res, next) {
    try {
      const { id } = req.params;

      const assessment = await riskAssessmentService.deleteAssessment(id);

      if (!assessment) {
        return ApiResponse.notFound(res, 'Risk assessment not found');
      }

      return ApiResponse.success(res, null, 'Risk assessment deleted successfully');
    } catch (error) {
      logger.error(`Delete assessment error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get risk assessment statistics
   * GET /api/v1/risk/stats
   */
  async getStats(req, res, next) {
    try {
      const stats = await riskAssessmentService.getStats();
      return ApiResponse.success(res, stats, 'Risk assessment statistics retrieved successfully');
    } catch (error) {
      logger.error(`Get stats error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Generate recommendations for an incident
   * GET /api/v1/risk/:incidentId/recommendations
   */
  async generateRecommendations(req, res, next) {
    try {
      const { incidentId } = req.params;
      const recommendations = await riskAssessmentService.generateRecommendations(incidentId);

      if (!recommendations) {
        return ApiResponse.notFound(res, 'Incident not found');
      }

      return ApiResponse.success(res, recommendations, 'Recommendations generated successfully');
    } catch (error) {
      logger.error(`Generate recommendations error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Calculate incident risk
   * GET /api/v1/risk/:incidentId/calculate
   */
  async calculateIncidentRisk(req, res, next) {
    try {
      const { incidentId } = req.params;
      const result = await riskAssessmentService.calculateIncidentRisk(incidentId);

      if (!result) {
        return ApiResponse.notFound(res, 'Incident not found');
      }

      return ApiResponse.success(res, result, 'Risk calculation completed');
    } catch (error) {
      logger.error(`Calculate incident risk error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Update recommendation status
   * PUT /api/v1/risk/:assessmentId/recommendations/:recommendationId
   */
  async updateRecommendationStatus(req, res, next) {
    try {
      const { assessmentId, recommendationId } = req.params;
      const { status } = req.body;

      if (!status) {
        return ApiResponse.badRequest(res, 'Status is required');
      }

      const validStatuses = ['pending', 'in_progress', 'implemented', 'rejected'];
      if (!validStatuses.includes(status)) {
        return ApiResponse.badRequest(res, 'Invalid status');
      }

      const assessment = await riskAssessmentService.updateRecommendationStatus(
        assessmentId,
        recommendationId,
        status,
        req.userId
      );

      if (!assessment) {
        return ApiResponse.notFound(res, 'Risk assessment not found');
      }

      return ApiResponse.success(res, assessment, 'Recommendation status updated successfully');
    } catch (error) {
      logger.error(`Update recommendation status error: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new RiskAssessmentController();