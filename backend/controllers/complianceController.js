// backend/controllers/complianceController.js
const ApiResponse = require('../utils/apiResponse');
const logger = require('../config/logger');
const complianceService = require('../services/complianceService');
const { HTTP_STATUS } = require('../utils/constants');

class ComplianceController {
  /**
   * Get organization types
   * GET /api/v1/compliance/types
   */
  async getTypes(req, res, next) {
    try {
      // Return the organization types with user-friendly labels
      const types = [
        { value: 'financial', label: 'Financial Institution' },
        { value: 'healthcare', label: 'Healthcare Provider' },
        { value: 'it', label: 'IT / Software Company' },
        { value: 'ecommerce', label: 'E-commerce Platform' },
        { value: 'telecom', label: 'Telecom Operator' },
        { value: 'government', label: 'Government Agency' },
        { value: 'educational', label: 'Educational Institution' },
        { value: 'manufacturing', label: 'Manufacturing' },
        { value: 'retail', label: 'Retail' },
        { value: 'startup', label: 'Startup' },
        { value: 'general', label: 'General Business' }
      ];
      return ApiResponse.success(res, types, 'Organization types retrieved');
    } catch (error) {
      logger.error(`Get types error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Generate a compliance checklist
   * POST /api/v1/compliance/generate
   */
  async generateChecklist(req, res, next) {
    try {
      const { organizationType, organizationName, industry, employeeCount, customItems } = req.body;

      if (!organizationType) {
        return ApiResponse.badRequest(res, 'Organization type is required');
      }

      if (!organizationName) {
        return ApiResponse.badRequest(res, 'Organization name is required');
      }

      if (!industry) {
        // If industry is not provided, use organizationType as fallback
        // Just log a warning but don't fail
        logger.warn(`Industry not provided for checklist generation, using fallback: ${organizationType}`);
      }

      const checklist = await complianceService.generateChecklist(req.userId, {
        organizationType,
        organizationName,
        industry: industry || organizationType,
        employeeCount: parseInt(employeeCount) || 0,
        customItems
      });

      return ApiResponse.created(res, checklist, 'Compliance checklist generated successfully');
    } catch (error) {
      logger.error(`Generate checklist error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get user's checklists
   * GET /api/v1/compliance
   */
  async getChecklists(req, res, next) {
    try {
      const { limit = 20, page = 1, status, organizationType, search } = req.query;

      const result = await complianceService.getUserChecklists(req.userId, {
        limit: parseInt(limit),
        page: parseInt(page),
        status,
        organizationType,
        searchQuery: search
      });

      // Return in the format frontend expects
      return ApiResponse.success(res, {
        checklists: result.checklists,
        pagination: result.pagination
      }, 'Checklists retrieved successfully');
    } catch (error) {
      logger.error(`Get checklists error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get a single checklist by ID
   * GET /api/v1/compliance/:id
   */
  async getChecklist(req, res, next) {
    try {
      const { id } = req.params;
      const checklist = await complianceService.getChecklist(req.userId, id);
      
      return ApiResponse.success(res, checklist, 'Checklist retrieved successfully');
    } catch (error) {
      logger.error(`Get checklist error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Update checklist item status
   * PUT /api/v1/compliance/:id/items/:itemId
   */
  async updateItem(req, res, next) {
    try {
      const { id, itemId } = req.params;
      const { status, notes } = req.body;

      if (!status) {
        return ApiResponse.badRequest(res, 'Status is required');
      }

      const checklist = await complianceService.updateItemStatus(
        req.userId,
        id,
        itemId,
        status,
        notes
      );

      return ApiResponse.success(res, checklist, 'Item updated successfully');
    } catch (error) {
      logger.error(`Update item error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Add item to checklist
   * POST /api/v1/compliance/:id/items
   */
  async addItem(req, res, next) {
    try {
      const { id } = req.params;
      const { description, category, priority, legalReference, evidenceRequired } = req.body;

      if (!description) {
        return ApiResponse.badRequest(res, 'Item description is required');
      }

      const checklist = await complianceService.addItem(req.userId, id, {
        description,
        category: category || 'other',
        priority: priority || 'medium',
        legalReference: legalReference || {},
        evidenceRequired: evidenceRequired || false
      });

      return ApiResponse.created(res, checklist, 'Item added successfully');
    } catch (error) {
      logger.error(`Add item error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Remove item from checklist
   * DELETE /api/v1/compliance/:id/items/:itemId
   */
  async removeItem(req, res, next) {
    try {
      const { id, itemId } = req.params;
      const checklist = await complianceService.removeItem(req.userId, id, itemId);
      
      return ApiResponse.success(res, checklist, 'Item removed successfully');
    } catch (error) {
      logger.error(`Remove item error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Export checklist
   * GET /api/v1/compliance/:id/export
   */
  async exportChecklist(req, res, next) {
    try {
      const { id } = req.params;
      const { format = 'json' } = req.query;
      
      const result = await complianceService.exportChecklist(req.userId, id, format);
      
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
      logger.error(`Export checklist error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Delete a checklist
   * DELETE /api/v1/compliance/:id
   */
  async deleteChecklist(req, res, next) {
    try {
      const { id } = req.params;
      await complianceService.deleteChecklist(req.userId, id);
      
      return ApiResponse.success(res, null, 'Checklist deleted successfully');
    } catch (error) {
      logger.error(`Delete checklist error: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new ComplianceController();