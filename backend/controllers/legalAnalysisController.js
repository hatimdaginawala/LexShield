// backend/controllers/legalAnalysisController.js
const ApiResponse = require('../utils/apiResponse');
const logger = require('../config/logger');
const legalAnalysisService = require('../services/legalAnalysisService');

class LegalAnalysisController {
  /**
   * Run legal analysis for an incident
   * POST /api/v1/analysis/:incidentId
   */
  async runAnalysis(req, res, next) {
    try {
      const { incidentId } = req.params;
      const { focusAreas, maxResults } = req.body;

      const result = await legalAnalysisService.runLegalAnalysis(
        incidentId,
        req.userId,
        {
          focusAreas: focusAreas || [],
          maxResults: maxResults || 10
        }
      );

      if (!result) {
        return ApiResponse.notFound(res, 'Incident not found');
      }

      return ApiResponse.success(res, result, 'Legal analysis completed successfully');
    } catch (error) {
      logger.error(`Run analysis error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get legal analysis for an incident
   * GET /api/v1/analysis/:incidentId
   */
  async getAnalysis(req, res, next) {
    try {
      const { incidentId } = req.params;
      const result = await legalAnalysisService.getAnalysis(incidentId);

      if (!result) {
        return ApiResponse.notFound(res, 'Legal analysis not found');
      }

      return ApiResponse.success(res, result, 'Legal analysis retrieved successfully');
    } catch (error) {
      logger.error(`Get analysis error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get legal analysis by ID
   * GET /api/v1/analysis/id/:id
   */
  async getAnalysisById(req, res, next) {
    try {
      const { id } = req.params;
      const analysis = await legalAnalysisService.getAnalysisById(id);

      if (!analysis) {
        return ApiResponse.notFound(res, 'Legal analysis not found');
      }

      return ApiResponse.success(res, analysis, 'Legal analysis retrieved successfully');
    } catch (error) {
      logger.error(`Get analysis by ID error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get citations from an analysis
   * GET /api/v1/analysis/:id/citations
   */
  async getCitations(req, res, next) {
    try {
      const { id } = req.params;
      const citations = await legalAnalysisService.getCitations(id);

      if (!citations) {
        return ApiResponse.notFound(res, 'Legal analysis not found');
      }

      return ApiResponse.success(res, citations, 'Citations retrieved successfully');
    } catch (error) {
      logger.error(`Get citations error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Export legal analysis
   * GET /api/v1/analysis/:id/export
   */
  async exportAnalysis(req, res, next) {
    try {
      const { id } = req.params;
      const { format = 'json' } = req.query;

      const result = await legalAnalysisService.exportAnalysis(id, format);

      if (!result) {
        return ApiResponse.notFound(res, 'Legal analysis not found');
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
      logger.error(`Export analysis error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Search legal analysis by query
   * GET /api/v1/analysis/search
   */
  async searchAnalysis(req, res, next) {
    try {
      const { q, limit = 20, page = 1 } = req.query;

      if (!q) {
        return ApiResponse.badRequest(res, 'Search query is required');
      }

      const result = await legalAnalysisService.searchAnalysis(q, {
        limit: parseInt(limit),
        page: parseInt(page)
      });

      return ApiResponse.paginated(
        res,
        result.results,
        result.pagination,
        'Search results retrieved successfully'
      );
    } catch (error) {
      logger.error(`Search analysis error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Compare two legal analyses
   * GET /api/v1/analysis/compare/:id1/:id2
   */
  async compareAnalyses(req, res, next) {
    try {
      const { id1, id2 } = req.params;
      const comparison = await legalAnalysisService.compareAnalyses(id1, id2);

      return ApiResponse.success(res, comparison, 'Analysis comparison completed');
    } catch (error) {
      logger.error(`Compare analyses error: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new LegalAnalysisController();