// backend/services/chatService.js
const ChatHistory = require('../models/chatHistoryModel');
const questionService = require('./questionService');
const logger = require('../config/logger');
const mongoose = require('mongoose');

class ChatService {
  /**
   * Create a new chat
   */
  async createChat(userId, title = 'New Conversation') {
    try {
      const chat = new ChatHistory({
        userId,
        title,
        messages: [],
        metadata: {
          totalMessages: 0,
          lastMessageAt: new Date(),
          questionCount: 0
        }
      });
      await chat.save();
      logger.info(`Chat created for user ${userId}: ${chat._id}`);
      return chat;
    } catch (error) {
      logger.error(`Create chat error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Send a message in a chat
   */
  async sendMessage(userId, chatId, question, options = {}) {
    try {
      let chat;

      // Find existing chat or create new one
      if (chatId) {
        chat = await ChatHistory.findOne({ _id: chatId, userId });
        if (!chat) {
          throw new Error('Chat not found');
        }
      } else {
        chat = await this.createChat(userId);
      }

      // Add user message to chat
      chat.addMessage('user', question);
      await chat.save();

      // Get AI response
      const messages = chat.messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      const response = await questionService.processQuestion({
        question,
        chatHistory: messages.slice(0, -1) // Exclude current question
      });

      // Add AI response to chat
      chat.addMessage(
        'assistant',
        response.answer,
        response.citations || [],
        {
          processingTime: response.processingTime || 0
        }
      );

      // Update title if this is the first message
      if (chat.messages.length === 2) {
        chat.updateTitle();
      }

      await chat.save();

      // Prepare response with chat info
      return {
        chatId: chat._id,
        message: chat.messages[chat.messages.length - 1],
        citations: response.citations || [],
        confidenceScore: response.confidenceScore || 0.85,
        disclaimer: "This is for educational purposes only and does not constitute legal advice. Please consult a qualified legal professional for legal advice.",
        chat: {
          id: chat._id,
          title: chat.title,
          messageCount: chat.messages.length,
          createdAt: chat.createdAt
        }
      };
    } catch (error) {
      logger.error(`Send message error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get user's chats
   */
  async getUserChats(userId, options = {}) {
    try {
      const { limit = 20, page = 1, isArchived = false, searchQuery } = options;

      const query = { userId, isArchived };

      if (searchQuery) {
        query.$or = [
          { title: { $regex: searchQuery, $options: 'i' } },
          { 'messages.content': { $regex: searchQuery, $options: 'i' } }
        ];
      }

      const skip = (page - 1) * limit;

      const [chats, total] = await Promise.all([
        ChatHistory.find(query)
          .sort({ isPinned: -1, updatedAt: -1 })
          .skip(skip)
          .limit(limit)
          .select('title messages metadata isPinned isArchived createdAt updatedAt'),
        ChatHistory.countDocuments(query)
      ]);

      return {
        chats,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error(`Get user chats error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get a single chat by ID
   */
  async getChat(userId, chatId) {
    try {
      const chat = await ChatHistory.findOne({ _id: chatId, userId });
      if (!chat) {
        throw new Error('Chat not found');
      }
      return chat;
    } catch (error) {
      logger.error(`Get chat error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Delete a chat
   */
  async deleteChat(userId, chatId) {
    try {
      const result = await ChatHistory.findOneAndDelete({ _id: chatId, userId });
      if (!result) {
        throw new Error('Chat not found');
      }
      logger.info(`Chat deleted: ${chatId}`);
      return result;
    } catch (error) {
      logger.error(`Delete chat error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Archive/unarchive a chat
   */
  async toggleArchive(userId, chatId) {
    try {
      const chat = await ChatHistory.findOne({ _id: chatId, userId });
      if (!chat) {
        throw new Error('Chat not found');
      }
      chat.isArchived = !chat.isArchived;
      await chat.save();
      return chat;
    } catch (error) {
      logger.error(`Toggle archive error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Pin/unpin a chat
   */
  async togglePin(userId, chatId) {
    try {
      const chat = await ChatHistory.findOne({ _id: chatId, userId });
      if (!chat) {
        throw new Error('Chat not found');
      }
      chat.isPinned = !chat.isPinned;
      await chat.save();
      return chat;
    } catch (error) {
      logger.error(`Toggle pin error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update chat title
   */
  async updateTitle(userId, chatId, title) {
    try {
      if (!title || title.trim().length === 0) {
        throw new Error('Title is required');
      }
      
      const chat = await ChatHistory.findOne({ _id: chatId, userId });
      if (!chat) {
        throw new Error('Chat not found');
      }
      
      chat.title = title.trim();
      await chat.save();
      return chat;
    } catch (error) {
      logger.error(`Update title error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Search chats by content
   */
  async searchChats(userId, query) {
    try {
      if (!query || query.trim().length === 0) {
        return [];
      }

      const chats = await ChatHistory.find({
        userId,
        $or: [
          { title: { $regex: query, $options: 'i' } },
          { 'messages.content': { $regex: query, $options: 'i' } }
        ]
      })
      .sort({ updatedAt: -1 })
      .select('title messages metadata updatedAt');

      // Highlight matching messages
      const results = chats.map(chat => {
        const matchingMessages = chat.messages.filter(msg =>
          msg.content.toLowerCase().includes(query.toLowerCase())
        );
        return {
          chatId: chat._id,
          title: chat.title,
          matchingMessages: matchingMessages.map(msg => ({
            role: msg.role,
            content: msg.content,
            timestamp: msg.timestamp,
            preview: msg.content.substring(0, 200) + '...'
          })),
          matchCount: matchingMessages.length,
          updatedAt: chat.updatedAt
        };
      });

      return results;
    } catch (error) {
      logger.error(`Search chats error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Export chat to markdown
   */
  async exportChat(userId, chatId) {
    try {
      const chat = await ChatHistory.findOne({ _id: chatId, userId });
      if (!chat) {
        throw new Error('Chat not found');
      }

      let markdown = `# ${chat.title}\n\n`;
      markdown += `**Created:** ${new Date(chat.createdAt).toLocaleString()}\n`;
      markdown += `**Last Updated:** ${new Date(chat.updatedAt).toLocaleString()}\n`;
      markdown += `**Total Messages:** ${chat.messages.length}\n\n`;
      markdown += `---\n\n`;

      for (const msg of chat.messages) {
        const role = msg.role === 'user' ? '**Question:**' : '**Answer:**';
        markdown += `${role}\n\n`;
        markdown += `${msg.content}\n\n`;
        
        if (msg.citations && msg.citations.length > 0) {
          markdown += `*Citations:*\n`;
          for (const citation of msg.citations) {
            markdown += `  - ${citation.citation || citation.documentName}\n`;
          }
          markdown += `\n`;
        }

        markdown += `---\n\n`;
      }

      return {
        filename: `${chat.title.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.md`,
        content: markdown
      };
    } catch (error) {
      logger.error(`Export chat error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get chat statistics for a user
   */
  async getStats(userId) {
    try {
      const [totalChats, totalMessages, lastChat] = await Promise.all([
        ChatHistory.countDocuments({ userId }),
        ChatHistory.aggregate([
          { $match: { userId: new mongoose.Types.ObjectId(userId) } },
          { $group: { _id: null, total: { $sum: '$metadata.totalMessages' } } }
        ]),
        ChatHistory.findOne({ userId })
          .sort({ updatedAt: -1 })
          .select('updatedAt')
      ]);

      return {
        totalChats,
        totalMessages: totalMessages.length > 0 ? totalMessages[0].total : 0,
        lastChatAt: lastChat ? lastChat.updatedAt : null
      };
    } catch (error) {
      logger.error(`Get stats error: ${error.message}`);
      return { totalChats: 0, totalMessages: 0, lastChatAt: null };
    }
  }
}

module.exports = new ChatService();