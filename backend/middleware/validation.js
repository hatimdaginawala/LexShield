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
  ],

  // Admin validation
  updateUserRole: [
    body('role')
      .notEmpty().withMessage('Role is required')
      .isIn(['user', 'moderator', 'admin']).withMessage('Invalid role')
  ],

  updateUserStatus: [
    body('isActive')
      .notEmpty().withMessage('isActive is required')
      .isBoolean().withMessage('isActive must be a boolean')
  ],

  // Compliance validation
  generateCompliance: [
    body('organizationType')
      .trim()
      .notEmpty().withMessage('Organization type is required'),
    
    body('organizationName')
      .trim()
      .notEmpty().withMessage('Organization name is required')
      .isLength({ min: 2, max: 100 }).withMessage('Organization name must be between 2 and 100 characters'),
    
    body('industry')
      .optional()
      .trim()
      .isLength({ max: 100 }).withMessage('Industry cannot exceed 100 characters'),
    
    body('employeeCount')
      .optional()
      .isInt({ min: 1 }).withMessage('Employee count must be a positive integer')
  ],

  addComplianceItem: [
    body('description')
      .trim()
      .notEmpty().withMessage('Item description is required')
      .isLength({ min: 3, max: 500 }).withMessage('Description must be between 3 and 500 characters'),
    
    body('category')
      .optional()
      .trim()
      .isLength({ max: 100 }).withMessage('Category cannot exceed 100 characters'),
    
    body('priority')
      .optional()
      .isIn(['low', 'medium', 'high', 'critical']).withMessage('Invalid priority'),
    
    body('legalReference')
      .optional()
      .trim()
      .isLength({ max: 200 }).withMessage('Legal reference cannot exceed 200 characters')
  ],

  // Policy validation
  generatePolicy: [
    body('type')
      .trim()
      .notEmpty().withMessage('Policy type is required'),
    
    body('organizationName')
      .trim()
      .notEmpty().withMessage('Organization name is required')
      .isLength({ min: 2, max: 100 }).withMessage('Organization name must be between 2 and 100 characters'),
    
    body('title')
      .optional()
      .trim()
      .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters')
  ],

  // Bookmark validation (express-validator format)
  createBookmark: [
    body('title')
      .trim()
      .notEmpty().withMessage('Title is required')
      .isLength({ min: 1, max: 200 }).withMessage('Title must be between 1 and 200 characters'),
    
    body('content')
      .trim()
      .notEmpty().withMessage('Content is required'),
    
    body('type')
      .optional()
      .isIn(['chat_message', 'document', 'case_law', 'section', 'custom']).withMessage('Invalid bookmark type'),
    
    body('chatId')
      .optional()
      .isMongoId().withMessage('Invalid chat ID format'),
    
    body('messageIndex')
      .optional()
      .isInt({ min: 0 }).withMessage('Message index must be a positive integer'),
    
    body('actName')
      .optional()
      .trim()
      .isLength({ max: 100 }).withMessage('Act name cannot exceed 100 characters'),
    
    body('section')
      .optional()
      .trim()
      .isLength({ max: 50 }).withMessage('Section cannot exceed 50 characters'),
    
    body('tags')
      .optional()
      .isArray().withMessage('Tags must be an array'),
    
    body('tags.*')
      .optional()
      .trim()
      .isLength({ max: 30 }).withMessage('Tag cannot exceed 30 characters'),
    
    body('notes')
      .optional()
      .trim()
      .isLength({ max: 500 }).withMessage('Notes cannot exceed 500 characters')
  ],

  updateBookmark: [
    body('title')
      .optional()
      .trim()
      .isLength({ min: 1, max: 200 }).withMessage('Title must be between 1 and 200 characters'),
    
    body('content')
      .optional()
      .trim(),
    
    body('notes')
      .optional()
      .trim()
      .isLength({ max: 500 }).withMessage('Notes cannot exceed 500 characters'),
    
    body('tags')
      .optional()
      .isArray().withMessage('Tags must be an array'),
    
    body('tags.*')
      .optional()
      .trim()
      .isLength({ max: 30 }).withMessage('Tag cannot exceed 30 characters'),
    
    body('actName')
      .optional()
      .trim()
      .isLength({ max: 100 }).withMessage('Act name cannot exceed 100 characters'),
    
    body('section')
      .optional()
      .trim()
      .isLength({ max: 50 }).withMessage('Section cannot exceed 50 characters')
  ],

  // Toggle bookmark validation
  toggleBookmark: [
    body('chatId')
      .notEmpty().withMessage('chatId is required')
      .isMongoId().withMessage('Invalid chat ID format'),
    
    body('messageIndex')
      .notEmpty().withMessage('messageIndex is required')
      .isInt({ min: 0 }).withMessage('Message index must be a positive integer'),
    
    body('title')
      .optional()
      .trim()
      .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters'),
    
    body('content')
      .optional()
      .trim(),
    
    body('actName')
      .optional()
      .trim(),
    
    body('section')
      .optional()
      .trim()
  ]
};

module.exports = {
  validate,
  validators
};