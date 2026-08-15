// backend/controllers/caseLawController.js
const ApiResponse = require('../utils/apiResponse');
const logger = require('../config/logger');
const caseLawService = require('../services/caseLawService');
const { USER_ROLES } = require('../utils/constants');

class CaseLawController {
  /**
   * Create a new case law entry (Admin only)
   * POST /api/v1/caselaws
   */
  async createCase(req, res, next) {
    try {
      const {
        title,
        citation,
        court,
        bench,
        judges,
        actName,
        section,
        rule,
        relatedActs,
        relatedSections,
        judgmentDate,
        filedDate,
        decidedDate,
        summary,
        headnotes,
        facts,
        issues,
        caseArguments,  // Changed from 'arguments' to 'caseArguments'
        reasoning,
        decision,
        holding,
        ratio,
        obiter,
        fullText,
        outcome,
        outcomeDescription,
        penalties,
        legalPrinciples,
        keywords,
        tags,
        jurisdiction,
        subject,
        category,
        importance,
        source
      } = req.body;

      if (req.user.role !== USER_ROLES.ADMIN) {
        return ApiResponse.forbidden(res, 'Admin access required');
      }

      if (!title || !citation || !court || !judgmentDate || !summary || !decision) {
        return ApiResponse.badRequest(res, 'Missing required fields: title, citation, court, judgmentDate, summary, decision');
      }

      const caseLaw = await caseLawService.createCase({
        title,
        citation,
        court,
        bench,
        judges,
        actName,
        section,
        rule,
        relatedActs,
        relatedSections,
        judgmentDate,
        filedDate,
        decidedDate,
        summary,
        headnotes,
        facts,
        issues,
        arguments: caseArguments,  // Map back to 'arguments' for the service
        reasoning,
        decision,
        holding,
        ratio,
        obiter,
        fullText,
        outcome,
        outcomeDescription,
        penalties,
        legalPrinciples,
        keywords,
        tags,
        jurisdiction,
        subject,
        category,
        importance,
        source
      }, req.userId);

      return ApiResponse.created(res, caseLaw, 'Case law created successfully');
    } catch (error) {
      logger.error(`Create case error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Search cases
   * GET /api/v1/caselaws
   */
  async search(req, res, next) {
    try {
      const {
        q, limit = 20, page = 1,
        actName, section, court, category, importance,
        fromDate, toDate
      } = req.query;

      const result = await caseLawService.searchCases(q, {
        limit: parseInt(limit),
        page: parseInt(page),
        actName,
        section,
        court,
        category,
        importance,
        fromDate,
        toDate
      });

      return ApiResponse.paginated(res, result.cases, result.pagination, 'Cases retrieved successfully');
    } catch (error) {
      logger.error(`Search cases error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get a case by ID
   * GET /api/v1/caselaws/:id
   */
  async getCase(req, res, next) {
    try {
      const { id } = req.params;
      const caseLaw = await caseLawService.getCase(id);
      return ApiResponse.success(res, caseLaw, 'Case retrieved successfully');
    } catch (error) {
      logger.error(`Get case error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get cases by Act
   * GET /api/v1/caselaws/act/:actName
   */
  async getByAct(req, res, next) {
    try {
      const { actName } = req.params;
      const { limit = 20, page = 1 } = req.query;

      const result = await caseLawService.getByAct(actName, {
        limit: parseInt(limit),
        page: parseInt(page)
      });

      return ApiResponse.paginated(res, result.cases, result.pagination, `Cases for Act: ${actName}`);
    } catch (error) {
      logger.error(`Get by Act error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get cases by Section
   * GET /api/v1/caselaws/section/:section
   */
  async getBySection(req, res, next) {
    try {
      const { section } = req.params;
      const { limit = 20, page = 1 } = req.query;

      const result = await caseLawService.getBySection(section, {
        limit: parseInt(limit),
        page: parseInt(page)
      });

      return ApiResponse.paginated(res, result.cases, result.pagination, `Cases for Section: ${section}`);
    } catch (error) {
      logger.error(`Get by Section error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get cases by Court
   * GET /api/v1/caselaws/court/:court
   */
  async getByCourt(req, res, next) {
    try {
      const { court } = req.params;
      const { limit = 20, page = 1 } = req.query;

      const result = await caseLawService.getByCourt(court, {
        limit: parseInt(limit),
        page: parseInt(page)
      });

      return ApiResponse.paginated(res, result.cases, result.pagination, `Cases from Court: ${court}`);
    } catch (error) {
      logger.error(`Get by Court error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get cases by category
   * GET /api/v1/caselaws/category/:category
   */
  async getByCategory(req, res, next) {
    try {
      const { category } = req.params;
      const { limit = 20, page = 1 } = req.query;

      const result = await caseLawService.getByCategory(category, {
        limit: parseInt(limit),
        page: parseInt(page)
      });

      return ApiResponse.paginated(res, result.cases, result.pagination, `Cases in category: ${category}`);
    } catch (error) {
      logger.error(`Get by category error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get recent cases
   * GET /api/v1/caselaws/recent
   */
  async getRecent(req, res, next) {
    try {
      const { limit = 20, page = 1 } = req.query;

      const result = await caseLawService.getRecent({
        limit: parseInt(limit),
        page: parseInt(page)
      });

      return ApiResponse.paginated(res, result.cases, result.pagination, 'Recent cases retrieved successfully');
    } catch (error) {
      logger.error(`Get recent cases error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get landmark cases
   * GET /api/v1/caselaws/landmark
   */
  async getLandmark(req, res, next) {
    try {
      const { limit = 20, page = 1 } = req.query;

      const result = await caseLawService.getLandmark({
        limit: parseInt(limit),
        page: parseInt(page)
      });

      return ApiResponse.paginated(res, result.cases, result.pagination, 'Landmark cases retrieved successfully');
    } catch (error) {
      logger.error(`Get landmark cases error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get cases related to a case
   * GET /api/v1/caselaws/:id/related
   */
  async getRelatedCases(req, res, next) {
    try {
      const { id } = req.params;
      const relatedCases = await caseLawService.getRelatedCases(id);
      return ApiResponse.success(res, relatedCases, 'Related cases retrieved successfully');
    } catch (error) {
      logger.error(`Get related cases error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get case statistics
   * GET /api/v1/caselaws/stats
   */
  async getStats(req, res, next) {
    try {
      const stats = await caseLawService.getStats();
      return ApiResponse.success(res, stats, 'Case statistics retrieved successfully');
    } catch (error) {
      logger.error(`Get stats error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Update a case (Admin only)
   * PUT /api/v1/caselaws/:id
   */
  async updateCase(req, res, next) {
    try {
      const { id } = req.params;

      if (req.user.role !== USER_ROLES.ADMIN) {
        return ApiResponse.forbidden(res, 'Admin access required');
      }

      // Clean up the body to remove 'arguments' if present
      const updateData = { ...req.body };
      if (updateData.arguments) {
        // If 'arguments' is used in the request, map it to 'caseArguments'
        // Actually, we need to handle this properly
        // The service expects 'arguments' but we can't use it as a variable name
        // So we pass it through directly
      }

      const caseLaw = await caseLawService.updateCase(id, updateData, req.userId);
      return ApiResponse.success(res, caseLaw, 'Case updated successfully');
    } catch (error) {
      logger.error(`Update case error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Delete a case (Admin only)
   * DELETE /api/v1/caselaws/:id
   */
  async deleteCase(req, res, next) {
    try {
      const { id } = req.params;

      if (req.user.role !== USER_ROLES.ADMIN) {
        return ApiResponse.forbidden(res, 'Admin access required');
      }

      await caseLawService.deleteCase(id);
      return ApiResponse.success(res, null, 'Case deleted successfully');
    } catch (error) {
      logger.error(`Delete case error: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new CaseLawController();