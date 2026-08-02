// backend/controllers/policyController.js
const ApiResponse = require('../utils/apiResponse');
const logger = require('../config/logger');
const policyService = require('../services/policyService');

class PolicyController {
  /**
   * Get available policy templates
   * GET /api/v1/policies/templates
   */
  async getTemplates(req, res, next) {
    try {
      const templates = policyService.getPolicyTemplates();
      return ApiResponse.success(res, templates, 'Policy templates retrieved');
    } catch (error) {
      logger.error(`Get templates error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get a specific policy template
   * GET /api/v1/policies/templates/:type
   */
  async getTemplate(req, res, next) {
    try {
      const { type } = req.params;
      const template = policyService.getPolicyTemplate(type);
      return ApiResponse.success(res, template, 'Template retrieved');
    } catch (error) {
      logger.error(`Get template error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Generate a policy
   * POST /api/v1/policies/generate
   */
  async generatePolicy(req, res, next) {
    try {
      const { type, organizationName, customSections } = req.body;

      if (!type) {
        return ApiResponse.badRequest(res, 'Policy type is required');
      }

      if (!organizationName) {
        return ApiResponse.badRequest(res, 'Organization name is required');
      }

      const policy = await policyService.generatePolicy(
        req.userId,
        type,
        organizationName,
        customSections
      );

      return ApiResponse.created(res, policy, 'Policy generated successfully');
    } catch (error) {
      logger.error(`Generate policy error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get user's policies
   * GET /api/v1/policies
   */
  async getUserPolicies(req, res, next) {
    try {
      const { limit = 20, page = 1, status, type, search } = req.query;

      const result = await policyService.getUserPolicies(req.userId, {
        limit: parseInt(limit),
        page: parseInt(page),
        status,
        type,
        searchQuery: search
      });

      return ApiResponse.success(res, result, 'Policies retrieved successfully');
    } catch (error) {
      logger.error(`Get user policies error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get a single policy by ID
   * GET /api/v1/policies/:id
   */
  async getPolicy(req, res, next) {
    try {
      const { id } = req.params;
      const policy = await policyService.getPolicy(req.userId, id);
      
      return ApiResponse.success(res, policy, 'Policy retrieved successfully');
    } catch (error) {
      logger.error(`Get policy error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Update policy
   * PUT /api/v1/policies/:id
   */
  async updatePolicy(req, res, next) {
    try {
      const { id } = req.params;
      const data = req.body;

      const policy = await policyService.updatePolicy(req.userId, id, data);
      return ApiResponse.success(res, policy, 'Policy updated successfully');
    } catch (error) {
      logger.error(`Update policy error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Update policy section
   * PUT /api/v1/policies/:id/sections/:index
   */
  async updateSection(req, res, next) {
    try {
      const { id, index } = req.params;
      const sectionData = req.body;

      const policy = await policyService.updateSection(
        req.userId,
        id,
        parseInt(index),
        sectionData
      );

      return ApiResponse.success(res, policy, 'Section updated successfully');
    } catch (error) {
      logger.error(`Update section error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Add section to policy
   * POST /api/v1/policies/:id/sections
   */
  async addSection(req, res, next) {
    try {
      const { id } = req.params;
      const sectionData = req.body;

      if (!sectionData.title || !sectionData.content) {
        return ApiResponse.badRequest(res, 'Section title and content are required');
      }

      const policy = await policyService.addSection(req.userId, id, sectionData);
      return ApiResponse.created(res, policy, 'Section added successfully');
    } catch (error) {
      logger.error(`Add section error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Remove section from policy
   * DELETE /api/v1/policies/:id/sections/:index
   */
  async removeSection(req, res, next) {
    try {
      const { id, index } = req.params;

      const policy = await policyService.removeSection(
        req.userId,
        id,
        parseInt(index)
      );

      return ApiResponse.success(res, policy, 'Section removed successfully');
    } catch (error) {
      logger.error(`Remove section error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Delete policy
   * DELETE /api/v1/policies/:id
   */
  async deletePolicy(req, res, next) {
    try {
      const { id } = req.params;
      await policyService.deletePolicy(req.userId, id);
      
      return ApiResponse.success(res, null, 'Policy deleted successfully');
    } catch (error) {
      logger.error(`Delete policy error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Export policy
   * GET /api/v1/policies/:id/export
   */
  async exportPolicy(req, res, next) {
    try {
      const { id } = req.params;
      const { format = 'markdown' } = req.query;
      
      const result = await policyService.exportPolicy(req.userId, id, format);
      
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
      logger.error(`Export policy error: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new PolicyController();