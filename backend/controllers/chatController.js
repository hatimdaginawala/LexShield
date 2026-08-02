// backend/controllers/chatController.js
const ApiResponse = require('../utils/apiResponse');
const logger = require('../config/logger');
const chatService = require('../services/chatService');

class ChatController {
  /**
   * Get all chats for the authenticated user
   * GET /api/v1/chats
   */
  async getChats(req, res, next) {
    try {
      const { limit = 20, page = 1, archived = false, search } = req.query;
      
      const result = await chatService.getUserChats(req.userId, {
        limit: parseInt(limit),
        page: parseInt(page),
        isArchived: archived === 'true',
        searchQuery: search
      });

      return ApiResponse.success(res, result, 'Chats retrieved successfully');
    } catch (error) {
      logger.error(`Get chats error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get a single chat by ID
   * GET /api/v1/chats/:id
   */
  async getChat(req, res, next) {
    try {
      const { id } = req.params;
      const chat = await chatService.getChat(req.userId, id);
      
      return ApiResponse.success(res, chat, 'Chat retrieved successfully');
    } catch (error) {
      logger.error(`Get chat error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Create a new chat
   * POST /api/v1/chats
   */
  async createChat(req, res, next) {
    try {
      const { title } = req.body;
      const chat = await chatService.createChat(req.userId, title);
      
      return ApiResponse.created(res, chat, 'Chat created successfully');
    } catch (error) {
      logger.error(`Create chat error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Send a message in a chat
   * POST /api/v1/chats/:id/messages
   */
  async addMessage(req, res, next) {
    try {
      const { id } = req.params;
      const { question } = req.body;

      if (!question || question.trim().length === 0) {
        return ApiResponse.badRequest(res, 'Question is required');
      }

      const result = await chatService.sendMessage(
        req.userId,
        id,
        question.trim()
      );

      return ApiResponse.success(res, result, 'Message sent successfully');
    } catch (error) {
      logger.error(`Add message error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Delete a chat
   * DELETE /api/v1/chats/:id
   */
  async deleteChat(req, res, next) {
    try {
      const { id } = req.params;
      await chatService.deleteChat(req.userId, id);
      
      return ApiResponse.success(res, null, 'Chat deleted successfully');
    } catch (error) {
      logger.error(`Delete chat error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Archive/unarchive a chat
   * PUT /api/v1/chats/:id/archive
   */
  async archiveChat(req, res, next) {
    try {
      const { id } = req.params;
      const chat = await chatService.toggleArchive(req.userId, id);
      
      return ApiResponse.success(
        res, 
        { isArchived: chat.isArchived }, 
        chat.isArchived ? 'Chat archived' : 'Chat unarchived'
      );
    } catch (error) {
      logger.error(`Archive chat error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Pin/unpin a chat
   * PUT /api/v1/chats/:id/pin
   */
  async pinChat(req, res, next) {
    try {
      const { id } = req.params;
      const chat = await chatService.togglePin(req.userId, id);
      
      return ApiResponse.success(
        res, 
        { isPinned: chat.isPinned }, 
        chat.isPinned ? 'Chat pinned' : 'Chat unpinned'
      );
    } catch (error) {
      logger.error(`Pin chat error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Update chat title
   * PUT /api/v1/chats/:id/title
   */
  async updateTitle(req, res, next) {
    try {
      const { id } = req.params;
      const { title } = req.body;

      if (!title || title.trim().length === 0) {
        return ApiResponse.badRequest(res, 'Title is required');
      }

      const chat = await chatService.updateTitle(req.userId, id, title);
      
      return ApiResponse.success(res, { title: chat.title }, 'Title updated successfully');
    } catch (error) {
      logger.error(`Update title error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Search chats by content
   * GET /api/v1/chats/search/:query
   */
  async searchChats(req, res, next) {
    try {
      const { query } = req.params;
      const results = await chatService.searchChats(req.userId, query);
      
      return ApiResponse.success(res, results, 'Search completed');
    } catch (error) {
      logger.error(`Search chats error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Export chat as markdown
   * GET /api/v1/chats/:id/export
   */
  async exportChat(req, res, next) {
    try {
      const { id } = req.params;
      const { filename, content } = await chatService.exportChat(req.userId, id);
      
      res.setHeader('Content-Type', 'text/markdown');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.send(content);
    } catch (error) {
      logger.error(`Export chat error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get chat statistics
   * GET /api/v1/chats/stats
   */
  async getStats(req, res, next) {
    try {
      const stats = await chatService.getStats(req.userId);
      return ApiResponse.success(res, stats, 'Stats retrieved');
    } catch (error) {
      logger.error(`Get stats error: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new ChatController();