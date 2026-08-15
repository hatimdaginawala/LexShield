// backend/server.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();

// Import configuration
const { validateEnv, config } = require('./config/env');
const logger = require('./config/logger');
const { connectDB } = require('./config/database');

// Import middleware
const { errorHandler } = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/rateLimiter');
const { authMiddleware } = require('./middleware/auth');

// Import services (initialize on startup)
const retrievalService = require('./services/retrievalService');
const embeddingService = require('./services/embeddingService');

// Import routes
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const documentRoutes = require('./routes/documentRoutes');
const questionRoutes = require('./routes/questionRoutes');
const searchRoutes = require('./routes/searchRoutes');
const chatRoutes = require('./routes/chatRoutes');
const bookmarkRoutes = require('./routes/bookmarkRoutes');
const adminRoutes = require('./routes/adminRoutes');
const caseLawRoutes = require('./routes/caseLawRoutes');
const complianceRoutes = require('./routes/complianceRoutes');
const policyRoutes = require('./routes/policyRoutes');

// ============================================
// INCIDENT MANAGEMENT ROUTES (NEW)
// ============================================
const incidentCaseRoutes = require('./routes/incidentCaseRoutes');
const evidenceRoutes = require('./routes/evidenceRoutes');
const chainOfCustodyRoutes = require('./routes/chainOfCustodyRoutes');
const legalAnalysisRoutes = require('./routes/legalAnalysisRoutes');
const riskAssessmentRoutes = require('./routes/riskAssessmentRoutes');

// Validate environment variables
try {
  validateEnv();
  logger.info('✅ Environment variables validated');
} catch (error) {
  logger.error(`❌ Environment validation failed: ${error.message}`);
  process.exit(1);
}

// Initialize Express
const app = express();
const PORT = config.port || 5000;

// ============================================
// Middleware Configuration
// ============================================

// Security middleware - allow ChromaDB connections
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", config.ollamaHost, config.chromaHost || 'http://localhost:8001']
    }
  },
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CORS - allow ChromaDB connections
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      config.corsOrigin || '*',
      config.chromaHost || 'http://localhost:8001',
      'http://localhost:8001',
      'http://127.0.0.1:8001'
    ];
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1 || allowedOrigins.includes('*')) {
      callback(null, true);
    } else {
      callback(null, true); // Allow all for development
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));

// Compression
app.use(compression());

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
app.use(morgan('combined', { stream: logger.stream }));

// Rate limiting (apply to all routes except health)
app.use((req, res, next) => {
  if (req.path === '/health' || req.path === '/health/ready' || req.path === '/health/live') {
    return next();
  }
  return apiLimiter(req, res, next);
});

// ============================================
// Static Files
// ============================================

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/documents', express.static(path.join(__dirname, 'documents')));

// ============================================
// Health Check Endpoints
// ============================================

/**
 * Health check endpoint
 * Returns basic system health information
 */
app.get('/health', async (req, res) => {
  try {
    const mongoStatus = mongoose.connection.readyState;
    const ollamaHealth = await embeddingService.checkHealth();
    const chromaStatus = retrievalService.getStatus();

    let chromaCount = 0;
    if (retrievalService.isInitialized) {
      try {
        chromaCount = await retrievalService.count();
      } catch (error) {
        logger.warn(`Could not get ChromaDB count: ${error.message}`);
      }
    }

    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      system: {
        name: config.systemName,
        version: config.systemVersion,
        environment: config.nodeEnv
      },
      services: {
        mongodb: {
          status: mongoStatus === 1 ? 'connected' : 'disconnected',
          readyState: mongoStatus,
          host: mongoose.connection.host,
          port: mongoose.connection.port,
          name: mongoose.connection.name
        },
        ollama: {
          status: ollamaHealth.available ? 'available' : 'unavailable',
          model: ollamaHealth.embeddingModel,
          hasModel: ollamaHealth.hasEmbeddingModel || false
        },
        chroma: {
          isInitialized: chromaStatus.isInitialized || false,
          collectionName: chromaStatus.collectionName || 'cyberlaw',
          host: chromaStatus.host || config.chromaHost,
          documentCount: chromaCount
        }
      },
      memory: {
        rss: Math.round(process.memoryUsage().rss / 1024 / 1024) + ' MB',
        heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + ' MB',
        heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + ' MB'
      }
    };

    const isHealthy = 
      mongoStatus === 1 && 
      ollamaHealth.available &&
      retrievalService.isInitialized;

    if (!isHealthy) {
      health.status = 'degraded';
      return res.status(503).json(health);
    }

    return res.status(200).json(health);
  } catch (error) {
    logger.error(`Health check failed: ${error.message}`);
    return res.status(500).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

/**
 * Readiness probe endpoint
 * Checks if system is ready to accept requests
 */
app.get('/health/ready', async (req, res) => {
  try {
    const mongoStatus = mongoose.connection.readyState;
    const ollamaHealth = await embeddingService.checkHealth();
    
    let chromaCount = 0;
    if (retrievalService.isInitialized) {
      try {
        chromaCount = await retrievalService.count();
      } catch (error) {
        // Ignore
      }
    }

    const isReady = 
      mongoStatus === 1 &&
      retrievalService.isInitialized &&
      chromaCount > 0 &&
      ollamaHealth.available &&
      ollamaHealth.hasEmbeddingModel;

    if (isReady) {
      return res.status(200).json({
        status: 'ready',
        timestamp: new Date().toISOString()
      });
    }

    return res.status(503).json({
      status: 'not ready',
      timestamp: new Date().toISOString(),
      checks: {
        mongodb: mongoStatus === 1 ? '✅' : '❌',
        chroma: retrievalService.isInitialized ? '✅' : '❌',
        ollama: ollamaHealth.available && ollamaHealth.hasEmbeddingModel ? '✅' : '❌'
      }
    });
  } catch (error) {
    return res.status(503).json({
      status: 'not ready',
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

/**
 * Liveness probe endpoint
 * Checks if application is running
 */
app.get('/health/live', (req, res) => {
  return res.status(200).json({
    status: 'alive',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// ============================================
// API Routes
// ============================================

const API_VERSION = config.apiVersion || 'v1';
const API_PREFIX = `/api/${API_VERSION}`;

// ============================================
// Public Routes (no authentication required)
// ============================================
app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/documents`, documentRoutes);
app.use(`${API_PREFIX}/search`, searchRoutes);
app.use(`${API_PREFIX}/questions`, questionRoutes);

// ============================================
// Protected Routes (authentication required)
// ============================================
app.use(`${API_PREFIX}/users`, authMiddleware, userRoutes);
app.use(`${API_PREFIX}/chats`, authMiddleware, chatRoutes);
app.use(`${API_PREFIX}/bookmarks`, authMiddleware, bookmarkRoutes);
app.use(`${API_PREFIX}/caselaws`, authMiddleware, caseLawRoutes);
app.use(`${API_PREFIX}/compliance`, authMiddleware, complianceRoutes);
app.use(`${API_PREFIX}/policies`, authMiddleware, policyRoutes);

// ============================================
// Admin Routes (authentication + admin role)
// ============================================
app.use(`${API_PREFIX}/admin`, authMiddleware, adminRoutes);

// ============================================
// INCIDENT MANAGEMENT ROUTES (authentication required)
// ============================================
app.use(`${API_PREFIX}/incidents`, authMiddleware, incidentCaseRoutes);
app.use(`${API_PREFIX}/evidence`, authMiddleware, evidenceRoutes);
app.use(`${API_PREFIX}/custody`, authMiddleware, chainOfCustodyRoutes);
app.use(`${API_PREFIX}/analysis`, legalAnalysisRoutes);
app.use(`${API_PREFIX}/risk`, authMiddleware, riskAssessmentRoutes);

// ============================================
// Legacy Support (v1 without version prefix)
// ============================================
app.use('/api/documents', documentRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', authMiddleware, userRoutes);
app.use('/api/chats', authMiddleware, chatRoutes);
app.use('/api/bookmarks', authMiddleware, bookmarkRoutes);
app.use('/api/admin', authMiddleware, adminRoutes);

// ============================================
// Legacy Incident Routes (backward compatibility)
// ============================================
app.use('/api/incidents', authMiddleware, incidentCaseRoutes);
app.use('/api/evidence', authMiddleware, evidenceRoutes);
app.use('/api/custody', authMiddleware, chainOfCustodyRoutes);
app.use('/api/analysis', legalAnalysisRoutes);
app.use('/api/risk', authMiddleware, riskAssessmentRoutes);

// ============================================
// 404 Handler
// ============================================

app.use((req, res) => {
  logger.warn(`Route not found: ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    success: false,
    statusCode: 404,
    message: 'Route not found',
    timestamp: new Date().toISOString()
  });
});

// ============================================
// Global Error Handler
// ============================================

app.use(errorHandler);

// ============================================
// Server Initialization
// ============================================

let server = null;

async function startServer() {
  try {
    // Connect to MongoDB
    await connectDB();
    logger.info('✅ MongoDB connected');

    // Initialize ChromaDB
    await retrievalService.initialize();
    if (retrievalService.isInitialized) {
      logger.info('✅ ChromaDB retrieval service initialized');
      const count = await retrievalService.count();
      logger.info(`📊 ChromaDB has ${count} documents indexed`);
    } else {
      logger.warn('⚠️ ChromaDB retrieval service failed to initialize');
      logger.warn(`   Connection error: ${retrievalService.connectionError || 'Unknown'}`);
      logger.warn(`   Make sure ChromaDB is running on ${config.chromaHost || 'http://localhost:8001'}`);
    }

    // Check Ollama availability
    const ollamaHealth = await embeddingService.checkHealth();
    if (ollamaHealth.available) {
      logger.info(`✅ Ollama available (Model: ${ollamaHealth.embeddingModel})`);
      if (!ollamaHealth.hasEmbeddingModel) {
        logger.warn(`⚠️ Embedding model "${ollamaHealth.embeddingModel}" not found. Please run: ollama pull ${ollamaHealth.embeddingModel}`);
      }
    } else {
      logger.warn(`⚠️ Ollama unavailable: ${ollamaHealth.error || 'Unknown error'}`);
    }

    // Start server
    server = app.listen(PORT, () => {
      logger.info('='.repeat(60));
      logger.info(` 🛡️ ${config.systemName} v${config.systemVersion}`);
      logger.info(` 🚀 Server running on port ${PORT}`);
      logger.info(` 🌍 Environment: ${config.nodeEnv}`);
      logger.info(` 📚 API Version: ${API_VERSION}`);
      logger.info(` ❤️ Health: http://localhost:${PORT}/health`);
      logger.info(` 📖 API Docs: http://localhost:${PORT}/api/${API_VERSION}`);
      logger.info('');
      logger.info(' 📁 Incident Management Endpoints:');
      logger.info(`   • /api/${API_VERSION}/incidents  - Incident cases`);
      logger.info(`   • /api/${API_VERSION}/evidence   - Digital evidence`);
      logger.info(`   • /api/${API_VERSION}/custody    - Chain of custody`);
      logger.info(`   • /api/${API_VERSION}/analysis   - Legal analysis`);
      logger.info(`   • /api/${API_VERSION}/risk       - Risk assessment`);
      logger.info('='.repeat(60));
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      logger.info(`\n${signal} received. Shutting down gracefully...`);
      
      if (server) {
        server.close(() => {
          logger.info('HTTP server closed');
        });
      }

      await mongoose.connection.close();
      logger.info('MongoDB connection closed');

      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      if (config.nodeEnv === 'production') {
        process.exit(1);
      }
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection:', reason);
      if (config.nodeEnv === 'production') {
        process.exit(1);
      }
    });

  } catch (error) {
    logger.error(`❌ Server startup failed: ${error.message}`);
    logger.error(error.stack);
    process.exit(1);
  }
}

// Start the server
startServer();

module.exports = { app, server };