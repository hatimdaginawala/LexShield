// backend/routes/questionRoutes.js
const express = require('express');
const router = express.Router();
const questionController = require('../controllers/questionController');
const { validate, validators } = require('../middleware/validation');
const { optionalAuthMiddleware } = require('../middleware/auth');
const { apiLimiter } = require('../middleware/rateLimiter');

// Apply rate limiting
router.use(apiLimiter);

// Ask a question (optional auth for saving history)
router.post('/ask', optionalAuthMiddleware, validators.askQuestion, validate, questionController.askQuestion);

// Get related documents for a question
router.post('/related', optionalAuthMiddleware, questionController.getRelatedDocuments);

// Get follow-up suggestions
// router.post('/suggestions', questionController.getSuggestions);

module.exports = router;