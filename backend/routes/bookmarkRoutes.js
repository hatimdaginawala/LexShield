// backend/routes/bookmarkRoutes.js
const express = require('express');
const router = express.Router();
const bookmarkController = require('../controllers/bookmarkController');
const { validate } = require('../middleware/validation');
const { authMiddleware } = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

// Get all bookmarks
router.get('/', bookmarkController.getBookmarks);

// Get bookmark by ID
router.get('/:id', bookmarkController.getBookmark);

// Create bookmark
router.post('/', bookmarkController.createBookmark);

// Delete bookmark
router.delete('/:id', bookmarkController.deleteBookmark);

// Get bookmarks by type
router.get('/type/:type', bookmarkController.getBookmarksByType);

// Check if document is bookmarked
router.get('/check/:documentId', bookmarkController.checkBookmark);

module.exports = router;