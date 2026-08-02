// backend/services/authService.js
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/userModel');
const { config } = require('../config/env');
const logger = require('../config/logger');

class AuthService {
  /**
   * Register a new user
   */
  async register(userData) {
    try {
      const { name, email, password, role } = userData;

      // Check if user already exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        throw new Error('User already exists with this email');
      }

      // Create user
      const user = new User({
        name,
        email,
        password,
        role: role || 'user'
      });

      await user.save();

      // Generate tokens
      const tokens = this.generateTokens(user._id);

      // Save refresh token
      user.refreshToken = tokens.refreshToken;
      await user.save();

      // Return user without password
      const userResponse = user.getPublicProfile();

      return {
        user: userResponse,
        ...tokens
      };
    } catch (error) {
      logger.error(`Register error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Login user
   */
  async login(email, password) {
    try {
      // Find user with password field
      const user = await User.findOne({ email }).select('+password');
      
      if (!user) {
        throw new Error('Invalid credentials');
      }

      // Check if user is active
      if (!user.isActive) {
        throw new Error('Account is deactivated. Please contact support.');
      }

      // Verify password
      const isPasswordValid = await user.comparePassword(password);
      if (!isPasswordValid) {
        throw new Error('Invalid credentials');
      }

      // Update last login
      user.lastLogin = new Date();
      await user.save();

      // Generate tokens
      const tokens = this.generateTokens(user._id);

      // Save refresh token
      user.refreshToken = tokens.refreshToken;
      await user.save();

      // Return user without password
      const userResponse = user.getPublicProfile();

      return {
        user: userResponse,
        ...tokens
      };
    } catch (error) {
      logger.error(`Login error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken) {
    try {
      if (!refreshToken) {
        throw new Error('Refresh token required');
      }

      // Verify refresh token
      let decoded;
      try {
        const refreshSecret = config.jwtRefreshSecret || config.jwtSecret;
        decoded = jwt.verify(refreshToken, refreshSecret);
      } catch (error) {
        throw new Error('Invalid or expired refresh token');
      }

      // Find user with refresh token
      const user = await User.findOne({ 
        _id: decoded.id,
        refreshToken: refreshToken,
        isActive: true
      });

      if (!user) {
        throw new Error('Invalid refresh token');
      }

      // Generate new tokens
      const tokens = this.generateTokens(user._id);

      // Update refresh token
      user.refreshToken = tokens.refreshToken;
      await user.save();

      return tokens;
    } catch (error) {
      logger.error(`Refresh token error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Logout user
   */
  async logout(userId) {
    try {
      await User.findByIdAndUpdate(userId, { 
        refreshToken: null 
      });
      return { success: true };
    } catch (error) {
      logger.error(`Logout error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Verify email
   */
  async verifyEmail(token) {
    try {
      // Find user with verification token
      const user = await User.findOne({
        resetPasswordToken: token,
        resetPasswordExpires: { $gt: Date.now() }
      });

      if (!user) {
        throw new Error('Invalid or expired verification token');
      }

      user.isEmailVerified = true;
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();

      return { success: true };
    } catch (error) {
      logger.error(`Verify email error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Forgot password - send reset link
   */
  async forgotPassword(email) {
    try {
      const user = await User.findOne({ email });
      
      if (!user) {
        // Don't reveal if user exists for security
        return { success: true };
      }

      // Generate reset token
      const resetToken = crypto.randomBytes(32).toString('hex');
      const resetExpires = new Date(Date.now() + 3600000); // 1 hour

      user.resetPasswordToken = resetToken;
      user.resetPasswordExpires = resetExpires;
      await user.save();

      // In a real application, send email with reset link
      // For now, return the token for testing
      return { 
        success: true,
        resetToken,
        resetUrl: `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`
      };
    } catch (error) {
      logger.error(`Forgot password error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Reset password
   */
  async resetPassword(token, newPassword) {
    try {
      const user = await User.findOne({
        resetPasswordToken: token,
        resetPasswordExpires: { $gt: Date.now() }
      });

      if (!user) {
        throw new Error('Invalid or expired reset token');
      }

      // Update password (will be hashed by pre-save hook)
      user.password = newPassword;
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      user.refreshToken = null;
      await user.save();

      return { success: true };
    } catch (error) {
      logger.error(`Reset password error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Generate JWT tokens
   */
  generateTokens(userId) {
    const accessToken = jwt.sign(
      { id: userId },
      config.jwtSecret,
      { expiresIn: config.jwtExpire }
    );

    const refreshToken = jwt.sign(
      { id: userId },
      config.jwtRefreshSecret || config.jwtSecret,
      { expiresIn: config.jwtRefreshExpire || '30d' }
    );

    return {
      accessToken,
      refreshToken,
      expiresIn: config.jwtExpire
    };
  }

  /**
   * Validate JWT token
   */
  validateToken(token) {
    try {
      return jwt.verify(token, config.jwtSecret);
    } catch (error) {
      return null;
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(userId) {
    try {
      return await User.findById(userId).select('-password -refreshToken');
    } catch (error) {
      logger.error(`Get user error: ${error.message}`);
      return null;
    }
  }
}

module.exports = new AuthService();