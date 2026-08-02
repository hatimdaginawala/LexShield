// backend/middleware/validation.js
const { validationResult, body, param, query } = require('express-validator');
const ApiResponse = require('../utils/apiResponse');
const { PATTERNS } = require('../utils/constants');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }

  const formattedErrors = errors.array().map(err => ({
    field: err.param,
    message: err.msg,
    value: err.value
  }));

  return ApiResponse.validationError(res, formattedErrors);
};

// Common validation rules
const validators = {
  // User validation
  register: [
    body('name')
      .trim()
      .notEmpty().withMessage('Name is required')
      .isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
    
    body('email')
      .trim()
      .notEmpty().withMessage('Email is required')
      .matches(PATTERNS.EMAIL).withMessage('Invalid email format')
      .normalizeEmail(),
    
    body('password')
      .notEmpty().withMessage('Password is required')
      .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
      .matches(PATTERNS.PASSWORD).withMessage('Password must contain at least one uppercase, lowercase, number, and special character'),
    
    body('role')
      .optional()
      .isIn(['user', 'admin', 'moderator']).withMessage('Invalid role')
  ],

  login: [
    body('email')
      .trim()
      .notEmpty().withMessage('Email is required')
      .isEmail().withMessage('Invalid email format'),
    
    body('password')
      .notEmpty().withMessage('Password is required')
  ],

  // Document validation
  documentUpload: [
    body('title')
      .trim()
      .notEmpty().withMessage('Title is required')
      .isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),
    
    body('documentType')
      .notEmpty().withMessage('Document type is required')
      .isIn(['act', 'rule', 'case-law', 'advisory', 'notification', 'circular', 'guideline', 'college-note', 'custom'])
      .withMessage('Invalid document type'),
    
    body('year')
      .optional()
      .isInt({ min: 1900, max: new Date().getFullYear() + 1 })
      .withMessage('Invalid year'),
    
    body('description')
      .optional()
      .trim()
      .isLength({ max: 1000 }).withMessage('Description cannot exceed 1000 characters')
  ],

  // Pagination validation
  pagination: [
    query('page')
      .optional()
      .isInt({ min: 1 }).withMessage('Page must be a positive integer')
      .toInt(),
    
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
      .toInt()
  ],

  // ID validation
  id: [
    param('id')
      .notEmpty().withMessage('ID is required')
      .isMongoId().withMessage('Invalid ID format')
  ],

  // Search validation
  search: [
    query('q')
      .trim()
      .notEmpty().withMessage('Search query is required')
      .isLength({ min: 2 }).withMessage('Search query must be at least 2 characters')
  ],

  // Question validation
  askQuestion: [
    body('question')
      .trim()
      .notEmpty().withMessage('Question is required')
      .isLength({ min: 3, max: 1000 }).withMessage('Question must be between 3 and 1000 characters'),
    
    body('chatId')
      .optional()
      .isMongoId().withMessage('Invalid chat ID format'),
    
    body('documentIds')
      .optional()
      .isArray().withMessage('Document IDs must be an array'),
    
    body('documentIds.*')
      .optional()
      .isMongoId().withMessage('Invalid document ID format')
  ]
};

module.exports = {
  validate,
  validators
};