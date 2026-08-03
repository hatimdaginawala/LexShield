// backend/services/bookmarkService.js
const Bookmark = require('../models/bookmarkModel');
const logger = require('../config/logger');

class BookmarkService {
  /**
   * Create a new bookmark
   */
  async createBookmark(userId, data) {
    try {
      const {
        type = 'chat_message',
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
      } = data;

      // Validate required fields
      if (!title) {
        throw new Error('Title is required');
      }
      if (!content) {
        throw new Error('Content is required');
      }

      // Check for duplicate bookmark (same user, same chat, same message)
      if (chatId && messageIndex !== undefined) {
        const existing = await Bookmark.findOne({
          userId,
          chatId,
          messageIndex,
          type: 'chat_message'
        });
        if (existing) {
          throw new Error('This message is already bookmarked');
        }
      }

      const bookmark = new Bookmark({
        userId,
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
        citations: citations || [],
        tags: tags || [],
        notes,
        sourceUrl,
        caseName,
        court,
        judgmentDate: judgmentDate ? new Date(judgmentDate) : undefined
      });

      await bookmark.save();
      logger.info(`Bookmark created for user ${userId}: ${bookmark._id}`);
      
      return bookmark;
    } catch (error) {
      logger.error(`Create bookmark error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get all bookmarks for a user
   */
  async getUserBookmarks(userId, options = {}) {
    try {
      const {
        limit = 50,
        page = 1,
        type,
        actName,
        tag,
        search
      } = options;

      const query = { userId };
      
      if (type) query.type = type;
      if (actName) query.actName = { $regex: actName, $options: 'i' };
      if (tag) query.tags = tag;
      
      if (search) {
        query.$or = [
          { title: { $regex: search, $options: 'i' } },
          { content: { $regex: search, $options: 'i' } },
          { actName: { $regex: search, $options: 'i' } },
          { caseName: { $regex: search, $options: 'i' } }
        ];
      }

      const skip = (page - 1) * limit;

      const [bookmarks, total] = await Promise.all([
        Bookmark.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate('chatId', 'title updatedAt'),
        Bookmark.countDocuments(query)
      ]);

      return {
        bookmarks,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error(`Get user bookmarks error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get a single bookmark by ID
   */
  async getBookmark(userId, bookmarkId) {
    try {
      const bookmark = await Bookmark.findOne({ _id: bookmarkId, userId })
        .populate('chatId', 'title updatedAt messages');
      
      if (!bookmark) {
        throw new Error('Bookmark not found');
      }
      
      return bookmark;
    } catch (error) {
      logger.error(`Get bookmark error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update a bookmark
   */
  async updateBookmark(userId, bookmarkId, data) {
    try {
      const bookmark = await Bookmark.findOne({ _id: bookmarkId, userId });
      if (!bookmark) {
        throw new Error('Bookmark not found');
      }

      const allowedUpdates = ['title', 'content', 'notes', 'tags', 'actName', 'section', 'rule'];
      
      allowedUpdates.forEach(field => {
        if (data[field] !== undefined) {
          bookmark[field] = data[field];
        }
      });

      bookmark.updatedAt = new Date();
      await bookmark.save();
      
      logger.info(`Bookmark updated: ${bookmarkId}`);
      return bookmark;
    } catch (error) {
      logger.error(`Update bookmark error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Delete a bookmark
   */
  async deleteBookmark(userId, bookmarkId) {
    try {
      const bookmark = await Bookmark.findOneAndDelete({ _id: bookmarkId, userId });
      if (!bookmark) {
        throw new Error('Bookmark not found');
      }
      
      logger.info(`Bookmark deleted: ${bookmarkId}`);
      return bookmark;
    } catch (error) {
      logger.error(`Delete bookmark error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Delete all bookmarks for a user
   */
  async deleteAllBookmarks(userId) {
    try {
      const result = await Bookmark.deleteMany({ userId });
      logger.info(`All bookmarks deleted for user ${userId}: ${result.deletedCount} bookmarks`);
      return result;
    } catch (error) {
      logger.error(`Delete all bookmarks error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get bookmark statistics for a user
   */
  async getBookmarkStats(userId) {
    try {
      const [total, byType, byAct] = await Promise.all([
        Bookmark.countDocuments({ userId }),
        Bookmark.aggregate([
          { $match: { userId: userId } },
          { $group: { _id: '$type', count: { $sum: 1 } } }
        ]),
        Bookmark.aggregate([
          { $match: { userId: userId, actName: { $exists: true, $ne: null } } },
          { $group: { _id: '$actName', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 5 }
        ])
      ]);

      // Get recent bookmarks
      const recent = await Bookmark.find({ userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('title type actName createdAt');

      return {
        total,
        byType: byType.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {}),
        topActs: byAct,
        recent
      };
    } catch (error) {
      logger.error(`Get bookmark stats error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Toggle bookmark (create if doesn't exist, delete if exists)
   */
  async toggleBookmark(userId, data) {
    try {
      const { chatId, messageIndex, type, title, content } = data;

      // Check if bookmark exists
      const existing = await Bookmark.findOne({
        userId,
        chatId,
        messageIndex,
        type: type || 'chat_message'
      });

      if (existing) {
        // Delete existing bookmark
        await this.deleteBookmark(userId, existing._id);
        return { action: 'removed', bookmark: null };
      }

      // Create new bookmark
      const bookmark = await this.createBookmark(userId, data);
      return { action: 'added', bookmark };
    } catch (error) {
      logger.error(`Toggle bookmark error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Search bookmarks by content
   */
  async searchBookmarks(userId, searchTerm, options = {}) {
    try {
      const { limit = 20, type } = options;
      
      const query = {
        userId,
        $or: [
          { title: { $regex: searchTerm, $options: 'i' } },
          { content: { $regex: searchTerm, $options: 'i' } },
          { actName: { $regex: searchTerm, $options: 'i' } },
          { tags: { $regex: searchTerm, $options: 'i' } }
        ]
      };

      if (type) query.type = type;

      const bookmarks = await Bookmark.find(query)
        .sort({ createdAt: -1 })
        .limit(limit);

      return bookmarks;
    } catch (error) {
      logger.error(`Search bookmarks error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get bookmarks by act
   */
  async getBookmarksByAct(userId, actName) {
    try {
      const bookmarks = await Bookmark.find({
        userId,
        actName: { $regex: actName, $options: 'i' }
      }).sort({ createdAt: -1 });

      return bookmarks;
    } catch (error) {
      logger.error(`Get bookmarks by act error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Export bookmarks
   */
  async exportBookmarks(userId, format = 'json') {
    try {
      const bookmarks = await Bookmark.find({ userId }).sort({ createdAt: -1 });

      if (format === 'json') {
        return {
          filename: `bookmarks_${new Date().toISOString().split('T')[0]}.json`,
          content: JSON.stringify(bookmarks, null, 2)
        };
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
        if (b.caseName) markdown += `**Case:** ${b.caseName}\n`;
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

      return {
        filename: `bookmarks_${new Date().toISOString().split('T')[0]}.md`,
        content: markdown
      };
    } catch (error) {
      logger.error(`Export bookmarks error: ${error.message}`);
      throw error;
    }
  }
}

module.exports = new BookmarkService();