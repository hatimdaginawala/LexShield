// backend/middleware/rateLimiter.js
const rateLimit = require('express-rate-limit');
const { config } = require('../config/env');
const { HTTP_STATUS } = require('../utils/constants');

const createRateLimiter = (windowMs = config.rateLimitWindow, max = config.rateLimitMax) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      statusCode: HTTP_STATUS.TOO_MANY_REQUESTS,
      message: 'Too many requests, please try again later.',
      timestamp: new Date().toISOString()
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
      // Use user ID if authenticated, otherwise IP
      return req.user?.id || req.ip;
    },
    handler: (req, res) => {
      return res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
        success: false,
        statusCode: HTTP_STATUS.TOO_MANY_REQUESTS,
        message: 'Too many requests, please try again later.',
        retryAfter: Math.ceil(windowMs / 1000),
        timestamp: new Date().toISOString()
      });
    }
  });
};

// Strict limiter for authentication endpoints
const authLimiter = createRateLimiter(15 * 60 * 1000, 5000000); // 5 requests per 15 minutes

// Standard limiter for API endpoints
const apiLimiter = createRateLimiter();

// File upload limiter
const uploadLimiter = createRateLimiter(60 * 60 * 1000, 100); // 10 uploads per hour

module.exports = {
  createRateLimiter,
  authLimiter,
  apiLimiter,
  uploadLimiter
};