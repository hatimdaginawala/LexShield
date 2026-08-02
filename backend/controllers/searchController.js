// backend/controllers/searchController.js
const ApiResponse = require('../utils/apiResponse');
const logger = require('../config/logger');
const searchService = require('../services/searchService');
const searchUtils = require('../utils/searchUtils');

class SearchController {
  /**
   * General search
   * GET /api/v1/search?q=query&page=1&limit=20
   */
  async search(req, res, next) {
    try {
      const { q, page = 1, limit = 20, documentType, actName, section } = req.query;
      
      if (!q || q.trim().length === 0) {
        return ApiResponse.badRequest(res, 'Search query is required');
      }

      // Parse filters from query
      const { filters, cleanQuery } = searchUtils.parseSearchFilters(q);
      
      const result = await searchService.semanticSearch(cleanQuery, {
        page: parseInt(page),
        limit: Math.min(parseInt(limit), 100),
        documentType: documentType || filters.documentType,
        actName: actName || filters.actName,
        section: section || filters.section
      });

      return ApiResponse.success(res, result, 'Search completed');
    } catch (error) {
      logger.error(`Search error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Search by section
   * GET /api/v1/search/section/:actName/:section
   */
  async searchBySection(req, res, next) {
    try {
      const { actName, section } = req.params;
      const { page = 1, limit = 20 } = req.query;

      const result = await searchService.searchBySection(actName, section, {
        page: parseInt(page),
        limit: parseInt(limit)
      });

      return ApiResponse.success(res, result, 'Search by section completed');
    } catch (error) {
      logger.error(`Search by section error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Search by Act
   * GET /api/v1/search/act/:actName
   */
  async searchByAct(req, res, next) {
    try {
      const { actName } = req.params;
      const { page = 1, limit = 20 } = req.query;

      const result = await searchService.searchByAct(actName, {
        page: parseInt(page),
        limit: parseInt(limit)
      });

      return ApiResponse.success(res, result, 'Search by Act completed');
    } catch (error) {
      logger.error(`Search by act error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Search by keyword
   * GET /api/v1/search/keyword/:keyword
   */
  async searchByKeyword(req, res, next) {
    try {
      const { keyword } = req.params;
      const { page = 1, limit = 20 } = req.query;

      const result = await searchService.searchByKeyword(keyword, {
        page: parseInt(page),
        limit: parseInt(limit)
      });

      return ApiResponse.success(res, result, 'Search by keyword completed');
    } catch (error) {
      logger.error(`Search by keyword error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get search suggestions
   * GET /api/v1/search/suggestions/:query
   */
  async getSuggestions(req, res, next) {
    try {
      const { query } = req.params;
      
      if (!query || query.trim().length === 0) {
        return ApiResponse.success(res, { suggestions: [] });
      }

      const result = await searchService.getSuggestions(query.trim());
      return ApiResponse.success(res, result, 'Suggestions retrieved');
    } catch (error) {
      logger.error(`Get suggestions error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Advanced search
   * POST /api/v1/search/advanced
   */
  async advancedSearch(req, res, next) {
    try {
      const filters = req.body;
      
      if (!filters || Object.keys(filters).length === 0) {
        return ApiResponse.badRequest(res, 'Search filters are required');
      }

      const result = await searchService.advancedSearch(filters);
      return ApiResponse.success(res, result, 'Advanced search completed');
    } catch (error) {
      logger.error(`Advanced search error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get search filters
   * GET /api/v1/search/filters
   */
  async getFilters(req, res, next) {
    try {
      const { q } = req.query;
      
      const filters = await searchService.getSearchFilters(q || '');
      return ApiResponse.success(res, filters, 'Search filters retrieved');
    } catch (error) {
      logger.error(`Get filters error: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new SearchController();