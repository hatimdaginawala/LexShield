// backend/controllers/authController.js
const ApiResponse = require('../utils/apiResponse');
const logger = require('../config/logger');
const authService = require('../services/authService');

class AuthController {
  async register(req, res, next) {
    try {
      const { name, email, password, role } = req.body;
      
      const result = await authService.register({ name, email, password, role });
      
      return ApiResponse.created(res, result, 'Registration successful');
    } catch (error) {
      logger.error(`Register error: ${error.message}`);
      
      if (error.message === 'User already exists with this email') {
        return ApiResponse.conflict(res, error.message);
      }
      
      next(error);
    }
  }

  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      
      const result = await authService.login(email, password);
      
      return ApiResponse.success(res, result, 'Login successful');
    } catch (error) {
      logger.error(`Login error: ${error.message}`);
      
      if (error.message === 'Invalid credentials') {
        return ApiResponse.unauthorized(res, 'Invalid email or password');
      }
      
      if (error.message === 'Account is deactivated. Please contact support.') {
        return ApiResponse.forbidden(res, error.message);
      }
      
      next(error);
    }
  }

  async refreshToken(req, res, next) {
    try {
      const { refreshToken } = req.body;
      
      if (!refreshToken) {
        return ApiResponse.badRequest(res, 'Refresh token required');
      }
      
      const result = await authService.refreshToken(refreshToken);
      
      return ApiResponse.success(res, result, 'Token refreshed');
    } catch (error) {
      logger.error(`Refresh token error: ${error.message}`);
      return ApiResponse.unauthorized(res, error.message);
    }
  }

  async logout(req, res, next) {
    try {
      const userId = req.user?._id || req.userId;
      
      if (!userId) {
        return ApiResponse.unauthorized(res, 'Authentication required');
      }
      
      await authService.logout(userId);
      
      return ApiResponse.success(res, null, 'Logout successful');
    } catch (error) {
      logger.error(`Logout error: ${error.message}`);
      next(error);
    }
  }

  async verifyEmail(req, res, next) {
    try {
      const { token } = req.params;
      
      if (!token) {
        return ApiResponse.badRequest(res, 'Verification token required');
      }
      
      await authService.verifyEmail(token);
      
      return ApiResponse.success(res, null, 'Email verified successfully');
    } catch (error) {
      logger.error(`Verify email error: ${error.message}`);
      next(error);
    }
  }

  async forgotPassword(req, res, next) {
    try {
      const { email } = req.body;
      
      if (!email) {
        return ApiResponse.badRequest(res, 'Email is required');
      }
      
      const result = await authService.forgotPassword(email);
      
      return ApiResponse.success(res, result, 'Password reset link sent');
    } catch (error) {
      logger.error(`Forgot password error: ${error.message}`);
      next(error);
    }
  }

  async resetPassword(req, res, next) {
    try {
      const { token, newPassword } = req.body;
      
      if (!token) {
        return ApiResponse.badRequest(res, 'Reset token required');
      }
      
      if (!newPassword || newPassword.length < 8) {
        return ApiResponse.badRequest(res, 'New password must be at least 8 characters');
      }
      
      await authService.resetPassword(token, newPassword);
      
      return ApiResponse.success(res, null, 'Password reset successfully');
    } catch (error) {
      logger.error(`Reset password error: ${error.message}`);
      
      if (error.message === 'Invalid or expired reset token') {
        return ApiResponse.badRequest(res, error.message);
      }
      
      next(error);
    }
  }
}

module.exports = new AuthController();