// backend/routes/chatRoutes.js
const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { validate, validators } = require('../middleware/validation');
const { authMiddleware } = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

// GET /api/v1/chats - Get all chats
router.get('/', chatController.getChats);

// GET /api/v1/chats/stats - Get chat statistics
router.get('/stats', chatController.getStats);

// GET /api/v1/chats/search/:query - Search chats
router.get('/search/:query', chatController.searchChats);

// POST /api/v1/chats - Create a new chat
router.post('/', chatController.createChat);

// GET /api/v1/chats/:id - Get a single chat
router.get('/:id', chatController.getChat);

// POST /api/v1/chats/:id/messages - Send a message
router.post('/:id/messages', chatController.addMessage);

// PUT /api/v1/chats/:id/archive - Archive/unarchive chat
router.put('/:id/archive', chatController.archiveChat);

// PUT /api/v1/chats/:id/pin - Pin/unpin chat
router.put('/:id/pin', chatController.pinChat);

// PUT /api/v1/chats/:id/title - Update chat title
router.put('/:id/title', chatController.updateTitle);

// DELETE /api/v1/chats/:id - Delete a chat
router.delete('/:id', chatController.deleteChat);

// GET /api/v1/chats/:id/export - Export chat as markdown
router.get('/:id/export', chatController.exportChat);

module.exports = router;