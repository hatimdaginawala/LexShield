// backend/routes/searchRoutes.js
const express = require('express');
const router = express.Router();
const searchController = require('../controllers/searchController');
const { validate, validators } = require('../middleware/validation');
const { apiLimiter } = require('../middleware/rateLimiter');

// Apply rate limiting
router.use(apiLimiter);

// GET /api/v1/search - General search
router.get('/', validators.search, validate, searchController.search);

// GET /api/v1/search/suggestions/:query - Search suggestions
router.get('/suggestions/:query', searchController.getSuggestions);

// GET /api/v1/search/filters - Get search filters
router.get('/filters', searchController.getFilters);

// GET /api/v1/search/section/:actName/:section - Search by section
router.get('/section/:actName/:section', searchController.searchBySection);

// GET /api/v1/search/act/:actName - Search by Act
router.get('/act/:actName', searchController.searchByAct);

// GET /api/v1/search/keyword/:keyword - Search by keyword
router.get('/keyword/:keyword', searchController.searchByKeyword);

// POST /api/v1/search/advanced - Advanced search
router.post('/advanced', searchController.advancedSearch);

module.exports = router;