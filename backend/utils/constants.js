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

  // Document Types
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

  // ============================================
  // INCIDENT MANAGEMENT CONSTANTS
  // ============================================

  // Incident Types
  INCIDENT_TYPES: {
    UNAUTHORIZED_ACCESS: 'unauthorized_access',
    DATA_BREACH: 'data_breach',
    PHISHING: 'phishing',
    MALWARE: 'malware',
    RANSOMWARE: 'ransomware',
    IDENTITY_THEFT: 'identity_theft',
    CYBER_FRAUD: 'cyber_fraud',
    DDOS: 'ddos',
    DATA_THEFT: 'data_theft',
    INSIDER_THREAT: 'insider_threat',
    SOCIAL_ENGINEERING: 'social_engineering',
    OTHER: 'other'
  },

  // Incident Statuses
  INCIDENT_STATUSES: {
    OPEN: 'open',
    UNDER_INVESTIGATION: 'under_investigation',
    LEGAL_ANALYSIS: 'legal_analysis',
    COMPLIANCE_REVIEW: 'compliance_review',
    RESOLVED: 'resolved',
    CLOSED: 'closed',
    ARCHIVED: 'archived'
  },

  // Incident Severity
  INCIDENT_SEVERITY: {
    LOW: 'low',
    MEDIUM: 'medium',
    HIGH: 'high',
    CRITICAL: 'critical'
  },

  // Evidence Types
  EVIDENCE_TYPES: {
    LOG_FILE: 'log_file',
    NETWORK_CAPTURE: 'network_capture',
    SYSTEM_IMAGE: 'system_image',
    DISK_IMAGE: 'disk_image',
    SCREENSHOT: 'screenshot',
    EMAIL: 'email',
    DOCUMENT: 'document',
    DATABASE_EXPORT: 'database_export',
    BROWSER_ARTIFACT: 'browser_artifact',
    MOBILE_ARTIFACT: 'mobile_artifact',
    OTHER: 'other'
  },

  // Custody Actions
  CUSTODY_ACTIONS: {
    COLLECTED: 'collected',
    UPLOADED: 'uploaded',
    VIEWED: 'viewed',
    DOWNLOADED: 'downloaded',
    TRANSFERRED: 'transferred',
    VERIFIED: 'verified',
    EXPORTED: 'exported',
    ARCHIVED: 'archived'
  },

  // ============================================
  // CASE LAW CONSTANTS
  // ============================================

  CASE_CATEGORIES: {
    CRIMINAL: 'criminal',
    CIVIL: 'civil',
    CONSTITUTIONAL: 'constitutional',
    ADMINISTRATIVE: 'administrative',
    CORPORATE: 'corporate',
    CYBER: 'cyber',
    OTHER: 'other'
  },

  CASE_IMPORTANCE: {
    LANDMARK: 'landmark',
    SIGNIFICANT: 'significant',
    ROUTINE: 'routine',
    OTHER: 'other'
  },

  CASE_JURISDICTION: {
    SUPREME_COURT: 'supreme_court',
    HIGH_COURT: 'high_court',
    DISTRICT_COURT: 'district_court',
    TRIBUNAL: 'tribunal',
    SPECIAL_COURT: 'special_court',
    OTHER: 'other'
  },

  CASE_OUTCOMES: {
    ALLOWED: 'allowed',
    DISMISSED: 'dismissed',
    PARTIALLY_ALLOWED: 'partially_allowed',
    REMANDED: 'remanded',
    REFERRED: 'referred',
    OTHER: 'other'
  },

  PRECEDENT_RELATIONSHIPS: {
    FOLLOWED: 'followed',
    OVERRULED: 'overruled',
    DISTINGUISHED: 'distinguished',
    REFERRED: 'referred',
    CONSIDERED: 'considered',
    CITED: 'cited'
  },

  // Collection Names
  COLLECTIONS: {
    USERS: 'users',
    DOCUMENTS: 'documents',
    CHAT_HISTORIES: 'chathistories',
    BOOKMARKS: 'bookmarks',
    CASE_LAWS: 'caselaws',
    INCIDENT_CASES: 'incidentcases',
    EVIDENCE: 'evidences',
    CHAIN_OF_CUSTODY: 'chainofcustodies',
    RISK_ASSESSMENTS: 'riskassessments',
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
    MAX_SIZE: 10485760, // 10MB
    ALLOWED_EXTENSIONS: ['pdf', 'png', 'jpg', 'jpeg', 'txt', 'log', 'pcap', 'zip'],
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
    ACT_YEAR: /^[0-9]{4}$/,
    SHA256: /^[a-fA-F0-9]{64}$/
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
    INVALID_FILE_TYPE: 'Invalid file type',
    EVIDENCE_CORRUPTED: 'Evidence integrity check failed - hash mismatch',
    CUSTODY_CHAIN_BROKEN: 'Chain of custody record cannot be modified'
  }
};