// backend/config/env.js
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

const requiredEnvVars = [
  'PORT',
  'NODE_ENV',
  'MONGODB_URI',
  'JWT_SECRET',
  'JWT_EXPIRE',
  'OLLAMA_HOST',
  'OLLAMA_MODEL',
  'OLLAMA_EMBEDDING_MODEL',
  'FAISS_INDEX_PATH',
  'MAX_FILE_SIZE',
  'UPLOAD_DIR',
  'DOCUMENTS_DIR',
  'BCRYPT_ROUNDS',
  'RATE_LIMIT_WINDOW',
  'RATE_LIMIT_MAX',
  'CORS_ORIGIN',
  'LOG_LEVEL',
  'LOG_FILE'
];

const validateEnv = () => {
  const missing = requiredEnvVars.filter(varName => !process.env[varName]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  // Validate PORT is a number
  const port = parseInt(process.env.PORT, 10);
  if (isNaN(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid number between 1 and 65535');
  }

  // Validate BCRYPT_ROUNDS
  const rounds = parseInt(process.env.BCRYPT_ROUNDS, 10);
  if (isNaN(rounds) || rounds < 10 || rounds > 15) {
    throw new Error('BCRYPT_ROUNDS must be between 10 and 15');
  }

  // Validate RATE_LIMIT
  const window = parseInt(process.env.RATE_LIMIT_WINDOW, 10);
  const max = parseInt(process.env.RATE_LIMIT_MAX, 10);
  if (isNaN(window) || window < 1) {
    throw new Error('RATE_LIMIT_WINDOW must be a positive number');
  }
  if (isNaN(max) || max < 1) {
    throw new Error('RATE_LIMIT_MAX must be a positive number');
  }

  // Validate MAX_FILE_SIZE
  const fileSize = parseInt(process.env.MAX_FILE_SIZE, 10);
  if (isNaN(fileSize) || fileSize < 1) {
    throw new Error('MAX_FILE_SIZE must be a positive number');
  }

  console.log('✅ Environment variables validated successfully');
};

module.exports = {
  validateEnv,
  config: {
    port: parseInt(process.env.PORT, 10),
    nodeEnv: process.env.NODE_ENV,
    apiVersion: process.env.API_VERSION || 'v1',
    mongodbUri: process.env.MONGODB_URI,
    jwtSecret: process.env.JWT_SECRET,
    jwtExpire: process.env.JWT_EXPIRE,
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
    jwtRefreshExpire: process.env.JWT_REFRESH_EXPIRE || '30d',
    ollamaHost: process.env.OLLAMA_HOST,
    ollamaModel: process.env.OLLAMA_MODEL,
    ollamaEmbeddingModel: process.env.OLLAMA_EMBEDDING_MODEL,
    ollamaTimeout: parseInt(process.env.OLLAMA_TIMEOUT, 10) || 120000,
    faissIndexPath: process.env.FAISS_INDEX_PATH,
    faissDimension: parseInt(process.env.FAISS_DIMENSION, 10) || 768,
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE, 10),
    uploadDir: process.env.UPLOAD_DIR,
    documentsDir: process.env.DOCUMENTS_DIR,
    allowedExtensions: (process.env.ALLOWED_EXTENSIONS || 'pdf').split(','),
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS, 10),
    rateLimitWindow: parseInt(process.env.RATE_LIMIT_WINDOW, 10) * 60 * 1000, // Convert to milliseconds
    rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX, 10),
    corsOrigin: process.env.CORS_ORIGIN,
    logLevel: process.env.LOG_LEVEL || 'info',
    logFile: process.env.LOG_FILE || './logs/app.log',
    systemName: process.env.SYSTEM_NAME || 'CyberLaw AI',
    systemVersion: process.env.SYSTEM_VERSION || '1.0.0'
  }
};