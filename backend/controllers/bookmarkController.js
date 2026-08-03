// backend/controllers/bookmarkController.js
const ApiResponse = require('../utils/apiResponse');
const logger = require('../config/logger');
const Bookmark = require('../models/bookmarkModel');

class BookmarkController {
  /**
   * Create a new bookmark
   * POST /api/v1/bookmarks
   */
  async createBookmark(req, res, next) {
    try {
      const {
        type,
        chatId,
        messageIndex,
        documentId,
        documentName,
        title,
        content,
        actName,
        section,
        rule,
        citations,
        tags,
        notes,
        sourceUrl,
        caseName,
        court,
        judgmentDate
      } = req.body;

      // Validate required fields
      if (!title) {
        return ApiResponse.badRequest(res, 'Title is required');
      }
      if (!content) {
        return ApiResponse.badRequest(res, 'Content is required');
      }

      // Check for duplicate bookmark
      if (chatId && messageIndex !== undefined) {
        const existing = await Bookmark.findOne({
          userId: req.userId,
          chatId,
          messageIndex,
          type: 'chat_message'
        });
        if (existing) {
          return ApiResponse.badRequest(res, 'This message is already bookmarked');
        }
      }

      const bookmark = new Bookmark({
        userId: req.userId,
        type: type || 'chat_message',
        chatId,
        messageIndex: messageIndex || 0,
        documentId,
        documentName,
        title: title.trim(),
        content: content.trim(),
        actName: actName || '',
        section: section || '',
        rule: rule || '',
        citations: citations || [],
        tags: tags || [],
        notes: notes || '',
        sourceUrl: sourceUrl || '',
        caseName: caseName || '',
        court: court || '',
        judgmentDate: judgmentDate ? new Date(judgmentDate) : undefined
      });

      await bookmark.save();
      logger.info(`Bookmark created for user ${req.userId}: ${bookmark._id}`);
      
      return ApiResponse.created(res, bookmark, 'Bookmark created successfully');
    } catch (error) {
      logger.error(`Create bookmark error: ${error.message}`);
      logger.error(error.stack);
      next(error);
    }
  }

  /**
   * Toggle bookmark (create/delete)
   * POST /api/v1/bookmarks/toggle
   */
  async toggleBookmark(req, res, next) {
    try {
      const { chatId, messageIndex, type, title, content, actName, section } = req.body;

      if (!chatId || messageIndex === undefined) {
        return ApiResponse.badRequest(res, 'chatId and messageIndex are required');
      }

      // Check if bookmark exists
      const existing = await Bookmark.findOne({
        userId: req.userId,
        chatId,
        messageIndex,
        type: type || 'chat_message'
      });

      if (existing) {
        await Bookmark.deleteOne({ _id: existing._id });
        logger.info(`Bookmark removed: ${existing._id}`);
        return ApiResponse.success(res, { action: 'removed', bookmark: null }, 'Bookmark removed');
      }

      // Create new bookmark
      const bookmark = new Bookmark({
        userId: req.userId,
        type: type || 'chat_message',
        chatId,
        messageIndex,
        title: title || 'Bookmarked message',
        content: content || '',
        actName: actName || '',
        section: section || '',
        tags: ['chat']
      });

      await bookmark.save();
      logger.info(`Bookmark created: ${bookmark._id}`);
      
      return ApiResponse.created(res, { action: 'added', bookmark }, 'Bookmark added');
    } catch (error) {
      logger.error(`Toggle bookmark error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get all bookmarks for the current user
   * GET /api/v1/bookmarks
   */
  async getBookmarks(req, res, next) {
    try {
      const { 
        limit = 50, 
        page = 1, 
        type, 
        actName, 
        tag, 
        search 
      } = req.query;

      const query = { userId: req.userId };
      
      if (type) query.type = type;
      if (actName) query.actName = { $regex: actName, $options: 'i' };
      if (tag) query.tags = tag;
      
      if (search) {
        query.$or = [
          { title: { $regex: search, $options: 'i' } },
          { content: { $regex: search, $options: 'i' } },
          { actName: { $regex: search, $options: 'i' } }
        ];
      }

      const skip = (page - 1) * limit;

      const [bookmarks, total] = await Promise.all([
        Bookmark.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(parseInt(limit))
          .populate('chatId', 'title updatedAt'),
        Bookmark.countDocuments(query)
      ]);

      return ApiResponse.paginated(res, bookmarks, {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }, 'Bookmarks retrieved successfully');
    } catch (error) {
      logger.error(`Get bookmarks error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get a single bookmark
   * GET /api/v1/bookmarks/:id
   */
  async getBookmark(req, res, next) {
    try {
      const { id } = req.params;
      
      const bookmark = await Bookmark.findOne({ _id: id, userId: req.userId })
        .populate('chatId', 'title updatedAt messages');
      
      if (!bookmark) {
        return ApiResponse.notFound(res, 'Bookmark not found');
      }
      
      return ApiResponse.success(res, bookmark, 'Bookmark retrieved successfully');
    } catch (error) {
      logger.error(`Get bookmark error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Update a bookmark
   * PUT /api/v1/bookmarks/:id
   */
  async updateBookmark(req, res, next) {
    try {
      const { id } = req.params;
      const { title, content, notes, tags, actName, section, rule } = req.body;

      const bookmark = await Bookmark.findOne({ _id: id, userId: req.userId });
      if (!bookmark) {
        return ApiResponse.notFound(res, 'Bookmark not found');
      }

      if (title) bookmark.title = title.trim();
      if (content) bookmark.content = content.trim();
      if (notes !== undefined) bookmark.notes = notes;
      if (tags) bookmark.tags = tags;
      if (actName) bookmark.actName = actName;
      if (section) bookmark.section = section;
      if (rule) bookmark.rule = rule;

      await bookmark.save();
      
      return ApiResponse.success(res, bookmark, 'Bookmark updated successfully');
    } catch (error) {
      logger.error(`Update bookmark error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Delete a bookmark
   * DELETE /api/v1/bookmarks/:id
   */
  async deleteBookmark(req, res, next) {
    try {
      const { id } = req.params;
      
      const bookmark = await Bookmark.findOneAndDelete({ _id: id, userId: req.userId });
      if (!bookmark) {
        return ApiResponse.notFound(res, 'Bookmark not found');
      }
      
      return ApiResponse.success(res, null, 'Bookmark deleted successfully');
    } catch (error) {
      logger.error(`Delete bookmark error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Delete all bookmarks for the current user
   * DELETE /api/v1/bookmarks
   */
  async deleteAllBookmarks(req, res, next) {
    try {
      const result = await Bookmark.deleteMany({ userId: req.userId });
      return ApiResponse.success(res, { deletedCount: result.deletedCount }, 'All bookmarks deleted successfully');
    } catch (error) {
      logger.error(`Delete all bookmarks error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get bookmark statistics
   * GET /api/v1/bookmarks/stats
   */
  async getBookmarkStats(req, res, next) {
    try {
      const [total, byType, byAct, recent] = await Promise.all([
        Bookmark.countDocuments({ userId: req.userId }),
        Bookmark.aggregate([
          { $match: { userId: req.userId } },
          { $group: { _id: '$type', count: { $sum: 1 } } }
        ]),
        Bookmark.aggregate([
          { $match: { userId: req.userId, actName: { $exists: true, $ne: null, $ne: '' } } },
          { $group: { _id: '$actName', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 5 }
        ]),
        Bookmark.find({ userId: req.userId })
          .sort({ createdAt: -1 })
          .limit(5)
          .select('title type actName createdAt')
      ]);

      return ApiResponse.success(res, {
        total,
        byType: byType.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {}),
        topActs: byAct,
        recent
      }, 'Bookmark statistics retrieved successfully');
    } catch (error) {
      logger.error(`Get bookmark stats error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Search bookmarks
   * GET /api/v1/bookmarks/search
   */
  async searchBookmarks(req, res, next) {
    try {
      const { q, type, limit = 20 } = req.query;
      
      if (!q || q.length < 2) {
        return ApiResponse.badRequest(res, 'Search query must be at least 2 characters');
      }

      const query = {
        userId: req.userId,
        $or: [
          { title: { $regex: q, $options: 'i' } },
          { content: { $regex: q, $options: 'i' } },
          { actName: { $regex: q, $options: 'i' } },
          { tags: { $regex: q, $options: 'i' } }
        ]
      };

      if (type) query.type = type;

      const bookmarks = await Bookmark.find(query)
        .sort({ createdAt: -1 })
        .limit(parseInt(limit));

      return ApiResponse.success(res, bookmarks, 'Search results retrieved successfully');
    } catch (error) {
      logger.error(`Search bookmarks error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get bookmarks by act
   * GET /api/v1/bookmarks/act/:actName
   */
  async getBookmarksByAct(req, res, next) {
    try {
      const { actName } = req.params;
      
      const bookmarks = await Bookmark.find({
        userId: req.userId,
        actName: { $regex: actName, $options: 'i' }
      }).sort({ createdAt: -1 });

      return ApiResponse.success(res, bookmarks, `Bookmarks for ${actName} retrieved successfully`);
    } catch (error) {
      logger.error(`Get bookmarks by act error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Export bookmarks
   * GET /api/v1/bookmarks/export
   */
  async exportBookmarks(req, res, next) {
    try {
      const { format = 'json' } = req.query;
      
      const bookmarks = await Bookmark.find({ userId: req.userId }).sort({ createdAt: -1 });

      if (format === 'json') {
        const filename = `bookmarks_${new Date().toISOString().split('T')[0]}.json`;
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        return res.send(JSON.stringify(bookmarks, null, 2));
      }

      // Generate markdown
      let markdown = '# My Bookmarks\n\n';
      markdown += `*Exported on: ${new Date().toLocaleString()}*\n\n`;
      markdown += `Total: ${bookmarks.length} bookmarks\n\n`;
      markdown += '---\n\n';

      bookmarks.forEach((b, index) => {
        markdown += `## ${index + 1}. ${b.title}\n\n`;
        markdown += `**Type:** ${b.type}\n`;
        if (b.actName) markdown += `**Act:** ${b.actName}\n`;
        if (b.section) markdown += `**Section:** ${b.section}\n`;
        markdown += `\n${b.content}\n\n`;
        if (b.tags && b.tags.length > 0) {
          markdown += `**Tags:** ${b.tags.join(', ')}\n\n`;
        }
        if (b.notes) {
          markdown += `**Notes:** ${b.notes}\n\n`;
        }
        markdown += `*Bookmarked on: ${b.createdAt.toLocaleString()}*\n\n`;
        markdown += '---\n\n';
      });

      const filename = `bookmarks_${new Date().toISOString().split('T')[0]}.md`;
      res.setHeader('Content-Type', 'text/markdown');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.send(markdown);
    } catch (error) {
      logger.error(`Export bookmarks error: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new BookmarkController();