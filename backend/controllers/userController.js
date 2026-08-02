// backend/controllers/userController.js
const ApiResponse = require('../utils/apiResponse');
const logger = require('../config/logger');
const userService = require('../services/userService');

class UserController {
  async getProfile(req, res, next) {
    try {
      const userId = req.user?._id || req.userId;
      
      if (!userId) {
        return ApiResponse.unauthorized(res, 'Authentication required');
      }
      
      const profile = await userService.getProfile(userId);
      
      return ApiResponse.success(res, profile, 'Profile retrieved');
    } catch (error) {
      logger.error(`Get profile error: ${error.message}`);
      next(error);
    }
  }

  async updateProfile(req, res, next) {
    try {
      const userId = req.user?._id || req.userId;
      const { name, email, profilePicture, preferences } = req.body;
      
      if (!userId) {
        return ApiResponse.unauthorized(res, 'Authentication required');
      }
      
      const updatedProfile = await userService.updateProfile(userId, {
        name,
        email,
        profilePicture,
        preferences
      });
      
      return ApiResponse.success(res, updatedProfile, 'Profile updated');
    } catch (error) {
      logger.error(`Update profile error: ${error.message}`);
      
      if (error.message === 'Email already in use') {
        return ApiResponse.conflict(res, error.message);
      }
      
      next(error);
    }
  }

  async changePassword(req, res, next) {
    try {
      const userId = req.user?._id || req.userId;
      const { currentPassword, newPassword } = req.body;
      
      if (!userId) {
        return ApiResponse.unauthorized(res, 'Authentication required');
      }
      
      if (!currentPassword) {
        return ApiResponse.badRequest(res, 'Current password is required');
      }
      
      if (!newPassword || newPassword.length < 8) {
        return ApiResponse.badRequest(res, 'New password must be at least 8 characters');
      }
      
      await userService.changePassword(userId, currentPassword, newPassword);
      
      return ApiResponse.success(res, null, 'Password changed successfully');
    } catch (error) {
      logger.error(`Change password error: ${error.message}`);
      
      if (error.message === 'Current password is incorrect') {
        return ApiResponse.unauthorized(res, error.message);
      }
      
      next(error);
    }
  }

  async deleteAccount(req, res, next) {
    try {
      const userId = req.user?._id || req.userId;
      
      if (!userId) {
        return ApiResponse.unauthorized(res, 'Authentication required');
      }
      
      await userService.deleteAccount(userId);
      
      return ApiResponse.success(res, null, 'Account deleted successfully');
    } catch (error) {
      logger.error(`Delete account error: ${error.message}`);
      next(error);
    }
  }

  async getPreferences(req, res, next) {
    try {
      const userId = req.user?._id || req.userId;
      
      if (!userId) {
        return ApiResponse.unauthorized(res, 'Authentication required');
      }
      
      const preferences = await userService.getPreferences(userId);
      
      return ApiResponse.success(res, preferences, 'Preferences retrieved');
    } catch (error) {
      logger.error(`Get preferences error: ${error.message}`);
      next(error);
    }
  }

  async updatePreferences(req, res, next) {
    try {
      const userId = req.user?._id || req.userId;
      const { preferences } = req.body;
      
      if (!userId) {
        return ApiResponse.unauthorized(res, 'Authentication required');
      }
      
      if (!preferences) {
        return ApiResponse.badRequest(res, 'Preferences are required');
      }
      
      const updatedPreferences = await userService.updatePreferences(userId, preferences);
      
      return ApiResponse.success(res, updatedPreferences, 'Preferences updated');
    } catch (error) {
      logger.error(`Update preferences error: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new UserController();