// backend/routes/bookmarkRoutes.js
const express = require('express');
const router = express.Router();
const bookmarkController = require('../controllers/bookmarkController');
const { authMiddleware } = require('../middleware/auth');
const { validate, validators } = require('../middleware/validation');

// All routes require authentication
router.use(authMiddleware);

// Statistics
router.get('/stats', bookmarkController.getBookmarkStats);

// Search
router.get('/search', bookmarkController.searchBookmarks);

// Export
router.get('/export', bookmarkController.exportBookmarks);

// Toggle bookmark (create/delete)
router.post('/toggle', bookmarkController.toggleBookmark);

// CRUD operations
router.get('/', bookmarkController.getBookmarks);
router.post('/', bookmarkController.createBookmark);
router.get('/:id', bookmarkController.getBookmark);
router.put('/:id', bookmarkController.updateBookmark);
router.delete('/:id', bookmarkController.deleteBookmark);
router.delete('/', bookmarkController.deleteAllBookmarks);

// Get bookmarks by act
router.get('/act/:actName', bookmarkController.getBookmarksByAct);

module.exports = router;