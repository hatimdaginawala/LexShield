// backend/middleware/auth.js
const jwt = require('jsonwebtoken');
const { config } = require('../config/env');
const logger = require('../config/logger');
const ApiResponse = require('../utils/apiResponse');
const User = require('../models/userModel');

/**
 * Authentication middleware - Verifies JWT token
 */
const authMiddleware = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return ApiResponse.unauthorized(res, 'No token provided');
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return ApiResponse.unauthorized(res, 'No token provided');
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, config.jwtSecret);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return ApiResponse.unauthorized(res, 'Token expired');
      }
      return ApiResponse.unauthorized(res, 'Invalid token');
    }

    // Get user from database
    const user = await User.findById(decoded.id).select('-password -refreshToken');
    
    if (!user) {
      return ApiResponse.unauthorized(res, 'User not found');
    }

    if (!user.isActive) {
      return ApiResponse.unauthorized(res, 'User account is deactivated');
    }

    // Attach user to request
    req.user = user;
    req.userId = user._id;
    req.token = token;

    next();
  } catch (error) {
    logger.error(`Auth middleware error: ${error.message}`);
    return ApiResponse.error(res, 'Authentication failed', 500);
  }
};

/**
 * Optional authentication - Doesn't require token but attaches user if present
 */
const optionalAuthMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      
      try {
        const decoded = jwt.verify(token, config.jwtSecret);
        const user = await User.findById(decoded.id).select('-password -refreshToken');
        
        if (user && user.isActive) {
          req.user = user;
          req.userId = user._id;
          req.token = token;
        }
      } catch (error) {
        // Token invalid - continue without user
      }
    }

    next();
  } catch (error) {
    next();
  }
};

/**
 * Role-based authorization middleware
 */
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return ApiResponse.unauthorized(res, 'Authentication required');
    }

    if (!roles.includes(req.user.role)) {
      return ApiResponse.forbidden(res, 'Insufficient permissions');
    }

    next();
  };
};

/**
 * Admin only middleware
 */
const adminOnly = requireRole('admin');

/**
 * Moderator or admin middleware
 */
const moderatorOrAdmin = requireRole('moderator', 'admin');

/**
 * Generate JWT token
 */
const generateToken = (userId, expiresIn = config.jwtExpire) => {
  return jwt.sign(
    { id: userId },
    config.jwtSecret,
    { expiresIn }
  );
};

/**
 * Generate refresh token
 */
const generateRefreshToken = (userId) => {
  const refreshSecret = config.jwtRefreshSecret || config.jwtSecret;
  const refreshExpire = config.jwtRefreshExpire || '30d';
  
  return jwt.sign(
    { id: userId },
    refreshSecret,
    { expiresIn: refreshExpire }
  );
};

/**
 * Verify refresh token
 */
const verifyRefreshToken = (token) => {
  const refreshSecret = config.jwtRefreshSecret || config.jwtSecret;
  return jwt.verify(token, refreshSecret);
};

/**
 * Decode token without verification
 */
const decodeToken = (token) => {
  return jwt.decode(token);
};

module.exports = {
  authMiddleware,
  optionalAuthMiddleware,
  requireRole,
  adminOnly,
  moderatorOrAdmin,
  generateToken,
  generateRefreshToken,
  verifyRefreshToken,
  decodeToken
};