// backend/controllers/adminController.js
const ApiResponse = require('../utils/apiResponse');
const logger = require('../config/logger');
const adminService = require('../services/adminService');

class AdminController {
  /**
   * Get system statistics
   * GET /api/v1/admin/stats
   */
  async getStats(req, res, next) {
    try {
      const stats = await adminService.getStats();
      return ApiResponse.success(res, stats, 'System statistics retrieved successfully');
    } catch (error) {
      logger.error(`Get stats error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get all documents
   * GET /api/v1/admin/documents
   */
  async getAllDocuments(req, res, next) {
    try {
      const { limit = 20, page = 1, search, documentType, actName, isIndexed } = req.query;
      
      const result = await adminService.getAllDocuments({
        limit: parseInt(limit),
        page: parseInt(page),
        search,
        documentType,
        actName,
        isIndexed
      });

      return ApiResponse.paginated(res, result.documents, result.pagination, 'Documents retrieved successfully');
    } catch (error) {
      logger.error(`Get all documents error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Upload a document
   * POST /api/v1/admin/documents/upload
   */
  async uploadDocument(req, res, next) {
    try {
      // This would handle file upload
      // For now, return a placeholder
      return ApiResponse.success(res, null, 'Upload document endpoint - implement with multer');
    } catch (error) {
      logger.error(`Upload document error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Delete a document
   * DELETE /api/v1/admin/documents/:id
   */
  async deleteDocument(req, res, next) {
    try {
      const { id } = req.params;
      const result = await adminService.deleteDocument(id);
      return ApiResponse.success(res, result, 'Document deleted successfully');
    } catch (error) {
      logger.error(`Delete document error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Rebuild vector index
   * POST /api/v1/admin/rebuild-index
   */
  async rebuildIndex(req, res, next) {
    try {
      const result = await adminService.rebuildIndex();
      return ApiResponse.success(res, result, 'Index rebuild started successfully');
    } catch (error) {
      logger.error(`Rebuild index error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get all users
   * GET /api/v1/admin/users
   */
  async getUsers(req, res, next) {
    try {
      const { limit = 20, page = 1, search, role, isActive } = req.query;
      
      const result = await adminService.getUsers({
        limit: parseInt(limit),
        page: parseInt(page),
        search,
        role,
        isActive
      });

      return ApiResponse.paginated(res, result.users, result.pagination, 'Users retrieved successfully');
    } catch (error) {
      logger.error(`Get users error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Update user role
   * PUT /api/v1/admin/users/:id/role
   */
  async updateUserRole(req, res, next) {
    try {
      const { id } = req.params;
      const { role } = req.body;

      if (!role) {
        return ApiResponse.badRequest(res, 'Role is required');
      }

      const user = await adminService.updateUserRole(id, role);
      return ApiResponse.success(res, user, 'User role updated successfully');
    } catch (error) {
      logger.error(`Update user role error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Update user status
   * PUT /api/v1/admin/users/:id/status
   */
  async updateUserStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { isActive } = req.body;

      if (isActive === undefined) {
        return ApiResponse.badRequest(res, 'isActive is required');
      }

      const user = await adminService.updateUserStatus(id, isActive);
      return ApiResponse.success(res, user, 'User status updated successfully');
    } catch (error) {
      logger.error(`Update user status error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Delete a user
   * DELETE /api/v1/admin/users/:id
   */
  async deleteUser(req, res, next) {
    try {
      const { id } = req.params;
      
      // Prevent self-deletion
      if (id === req.userId) {
        return ApiResponse.badRequest(res, 'You cannot delete your own account');
      }

      const user = await adminService.deleteUser(id);
      return ApiResponse.success(res, user, 'User deleted successfully');
    } catch (error) {
      logger.error(`Delete user error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get system settings
   * GET /api/v1/admin/settings
   */
  async getSettings(req, res, next) {
    try {
      const settings = await adminService.getSettings();
      return ApiResponse.success(res, settings, 'Settings retrieved successfully');
    } catch (error) {
      logger.error(`Get settings error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Update system settings
   * PUT /api/v1/admin/settings
   */
  async updateSettings(req, res, next) {
    try {
      const settings = await adminService.updateSettings(req.body);
      return ApiResponse.success(res, settings, 'Settings updated successfully');
    } catch (error) {
      logger.error(`Update settings error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get system logs
   * GET /api/v1/admin/logs
   */
  async getLogs(req, res, next) {
    try {
      const { limit = 100, level, startDate, endDate } = req.query;
      
      const logs = await adminService.getLogs({
        limit: parseInt(limit),
        level,
        startDate,
        endDate
      });

      return ApiResponse.success(res, logs, 'Logs retrieved successfully');
    } catch (error) {
      logger.error(`Get logs error: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new AdminController();