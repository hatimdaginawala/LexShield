// backend/utils/constants.js
module.exports = {
  // HTTP Status Codes
  HTTP_STATUS: {
    OK: 200,
    CREATED: 201,
    ACCEPTED: 202,
    NO_CONTENT: 204,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    METHOD_NOT_ALLOWED: 405,
    CONFLICT: 409,
    UNPROCESSABLE_ENTITY: 422,
    TOO_MANY_REQUESTS: 429,
    INTERNAL_SERVER_ERROR: 500,
    SERVICE_UNAVAILABLE: 503
  },

  // User Roles
  USER_ROLES: {
    USER: 'user',
    ADMIN: 'admin',
    MODERATOR: 'moderator'
  },

  // Document Types - Updated to match your JSON
  DOCUMENT_TYPES: {
    ACT: 'Act',
    RULE: 'Rule',
    CASE_LAW: 'case-law',
    ADVISORY: 'advisory',
    NOTIFICATION: 'Notification',
    CIRCULAR: 'circular',
    GUIDELINE: 'Guideline',
    COLLEGE_NOTE: 'college-note',
    CUSTOM: 'custom'
  },

  // Collection Names
  COLLECTIONS: {
    USERS: 'users',
    DOCUMENTS: 'documents',
    CHAT_HISTORIES: 'chathistories',
    BOOKMARKS: 'bookmarks',
    CASE_LAWS: 'caselaws',
    SYSTEM_LOGS: 'systemlogs'
  },

  // AI Configurations
  AI: {
    MAX_CONTEXT_LENGTH: 4096,
    MAX_RETRIEVAL_CHUNKS: 5,
    MIN_CONFIDENCE_SCORE: 0.6,
    TEMPERATURE: 0.3,
    TOP_P: 0.9,
    MAX_TOKENS: 1024
  },

  // File Upload
  FILE: {
    MAX_SIZE: 10485760,
    ALLOWED_EXTENSIONS: ['pdf'],
    MAX_FILES: 10
  },

  // Pagination
  PAGINATION: {
    DEFAULT_LIMIT: 20,
    MAX_LIMIT: 100,
    DEFAULT_PAGE: 1
  },

  // Cache
  CACHE: {
    TTL: 3600,
    MAX_SIZE: 100
  },

  // Rate Limiting
  RATE_LIMIT: {
    WINDOW_MS: 15 * 60 * 1000,
    MAX_REQUESTS: 100
  },

  // Regex Patterns
  PATTERNS: {
    EMAIL: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
    PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    PHONE: /^[0-9]{10}$/,
    SECTION: /^[0-9]+[A-Z]?$/i,
    ACT_YEAR: /^[0-9]{4}$/
  },

  // Error Messages
  ERRORS: {
    INTERNAL: 'Internal server error',
    NOT_FOUND: 'Resource not found',
    UNAUTHORIZED: 'Unauthorized access',
    FORBIDDEN: 'Access forbidden',
    VALIDATION: 'Validation error',
    DUPLICATE: 'Duplicate entry',
    INVALID_CREDENTIALS: 'Invalid credentials',
    TOKEN_EXPIRED: 'Token expired',
    TOKEN_INVALID: 'Invalid token',
    RATE_LIMIT: 'Too many requests, please try again later',
    FILE_TOO_LARGE: 'File size too large',
    INVALID_FILE_TYPE: 'Invalid file type'
  }
};