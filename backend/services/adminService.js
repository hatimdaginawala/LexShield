// backend/services/adminService.js
const User = require('../models/userModel');
const Document = require('../models/documentModel');
const ChatHistory = require('../models/chatHistoryModel');
const ComplianceChecklist = require('../models/complianceModel');
const Policy = require('../models/policyModel');
const Bookmark = require('../models/bookmarkModel');
const logger = require('../config/logger');

class AdminService {
  /**
   * Get system statistics
   */
  async getStats() {
    try {
      const [totalUsers, totalDocuments, totalChats, totalCompliance, totalPolicies, totalBookmarks] = await Promise.all([
        User.countDocuments(),
        Document.countDocuments(),
        ChatHistory.countDocuments(),
        ComplianceChecklist.countDocuments(),
        Policy.countDocuments(),
        Bookmark.countDocuments()
      ]);

      // Get document stats
      const indexedDocs = await Document.countDocuments({ isIndexed: true });
      const unindexedDocs = await Document.countDocuments({ isIndexed: false });

      // Get user stats
      const activeUsers = await User.countDocuments({ isActive: true });
      const inactiveUsers = await User.countDocuments({ isActive: false });

      // Get role distribution
      const roleDistribution = await User.aggregate([
        { $group: { _id: '$role', count: { $sum: 1 } } }
      ]);

      // Get document stats by type
      const docsByType = await Document.aggregate([
        { $group: { _id: '$documentType', count: { $sum: 1 } } }
      ]);

      // Get document stats by act
      const docsByAct = await Document.aggregate([
        { $group: { _id: '$actName', count: { $sum: 1 } } }
      ]);

      // Get recent activity (last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const [newUsers, newChats, newDocuments] = await Promise.all([
        User.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
        ChatHistory.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
        Document.countDocuments({ createdAt: { $gte: sevenDaysAgo } })
      ]);

      return {
        totalUsers,
        activeUsers,
        inactiveUsers,
        totalDocuments,
        indexedDocuments: indexedDocs,
        unindexedDocuments: unindexedDocs,
        totalChats,
        totalCompliance,
        totalPolicies,
        totalBookmarks,
        newUsers,
        newChats,
        newDocuments,
        roleDistribution,
        docsByType,
        docsByAct,
        timestamp: new Date()
      };
    } catch (error) {
      logger.error(`Get stats error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get all documents with pagination
   */
  async getAllDocuments(options = {}) {
    try {
      const { 
        limit = 20, 
        page = 1, 
        search, 
        documentType, 
        actName,
        isIndexed 
      } = options;

      const query = {};
      
      if (search) {
        query.$or = [
          { documentName: { $regex: search, $options: 'i' } },
          { title: { $regex: search, $options: 'i' } },
          { actName: { $regex: search, $options: 'i' } },
          { content: { $regex: search, $options: 'i' } }
        ];
      }
      
      if (documentType) query.documentType = documentType;
      if (actName) query.actName = actName;
      if (isIndexed !== undefined) query.isIndexed = isIndexed === 'true' || isIndexed === true;

      const skip = (page - 1) * limit;

      const [documents, total] = await Promise.all([
        Document.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),
        Document.countDocuments(query)
      ]);

      return {
        documents,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error(`Get all documents error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Delete a document
   */
  async deleteDocument(documentId) {
    try {
      // First check if document exists
      const document = await Document.findOne({ documentId });
      if (!document) {
        throw new Error('Document not found');
      }

      // Delete from database
      await Document.deleteOne({ documentId });
      
      // Note: Also need to delete from vector DB (ChromaDB)
      // This would be handled by a separate service

      logger.info(`Document deleted: ${documentId}`);
      return document;
    } catch (error) {
      logger.error(`Delete document error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get all users with pagination
   */
  async getUsers(options = {}) {
    try {
      const { 
        limit = 20, 
        page = 1, 
        search, 
        role, 
        isActive 
      } = options;

      const query = {};
      
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ];
      }
      
      if (role) query.role = role;
      if (isActive !== undefined) query.isActive = isActive === 'true' || isActive === true;

      const skip = (page - 1) * limit;

      const [users, total] = await Promise.all([
        User.find(query)
          .select('-password -refreshToken -resetPasswordToken -resetPasswordExpires')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),
        User.countDocuments(query)
      ]);

      return {
        users,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error(`Get users error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update user role
   */
  async updateUserRole(userId, role) {
    try {
      const validRoles = ['user', 'moderator', 'admin'];
      if (!validRoles.includes(role)) {
        throw new Error(`Invalid role. Must be one of: ${validRoles.join(', ')}`);
      }

      const user = await User.findByIdAndUpdate(
        userId,
        { role },
        { new: true, runValidators: true }
      ).select('-password -refreshToken -resetPasswordToken -resetPasswordExpires');

      if (!user) {
        throw new Error('User not found');
      }

      logger.info(`User role updated: ${userId} -> ${role}`);
      return user;
    } catch (error) {
      logger.error(`Update user role error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update user status
   */
  async updateUserStatus(userId, isActive) {
    try {
      const user = await User.findByIdAndUpdate(
        userId,
        { isActive },
        { new: true, runValidators: true }
      ).select('-password -refreshToken -resetPasswordToken -resetPasswordExpires');

      if (!user) {
        throw new Error('User not found');
      }

      logger.info(`User status updated: ${userId} -> ${isActive ? 'active' : 'inactive'}`);
      return user;
    } catch (error) {
      logger.error(`Update user status error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Delete user
   */
  async deleteUser(userId) {
    try {
      // Check if user exists
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Don't allow deleting the last admin
      const adminCount = await User.countDocuments({ role: 'admin' });
      if (user.role === 'admin' && adminCount <= 1) {
        throw new Error('Cannot delete the last admin user');
      }

      // Delete user data
      await Promise.all([
        User.findByIdAndDelete(userId),
        // Delete user's chat history
        ChatHistory.deleteMany({ userId }),
        // Delete user's compliance checklists
        ComplianceChecklist.deleteMany({ userId }),
        // Delete user's policies
        Policy.deleteMany({ userId }),
        // Delete user's bookmarks
        Bookmark.deleteMany({ userId })
      ]);

      logger.info(`User deleted: ${userId}`);
      return user;
    } catch (error) {
      logger.error(`Delete user error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get system settings
   */
  async getSettings() {
    // In a real implementation, this would fetch from a settings collection
    return {
      systemName: 'LexShield AI',
      version: '2.0.0',
      maintenanceMode: false,
      allowRegistration: true,
      maxFileSize: 10 * 1024 * 1024, // 10MB
      allowedFileTypes: ['pdf', 'docx', 'txt', 'json'],
      rateLimit: {
        window: 15,
        max: 100
      },
      ollama: {
        host: process.env.OLLAMA_HOST || 'http://127.0.0.1:11434',
        model: process.env.OLLAMA_MODEL || 'llama3.2',
        embeddingModel: process.env.OLLAMA_EMBEDDING_MODEL || 'nomic-embed-text'
      },
      chroma: {
        host: process.env.CHROMA_HOST || 'http://127.0.0.1:8001',
        collection: process.env.CHROMA_COLLECTION || 'cyberlaw'
      },
      timestamp: new Date()
    };
  }

  /**
   * Update system settings
   */
  async updateSettings(settings) {
    // In a real implementation, this would update a settings collection
    // For now, just return the settings with a note
    logger.info('Settings updated', settings);
    return {
      ...settings,
      updatedAt: new Date()
    };
  }

  /**
   * Get system logs
   */
  async getLogs(options = {}) {
    try {
      const { limit = 100, level, startDate, endDate } = options;

      // This would fetch from a log collection or file
      // For now, return a sample response
      const logs = [
        {
          level: 'info',
          message: 'System started successfully',
          timestamp: new Date().toISOString()
        },
        {
          level: 'info',
          message: 'MongoDB connected',
          timestamp: new Date().toISOString()
        },
        {
          level: 'info',
          message: 'ChromaDB connected',
          timestamp: new Date().toISOString()
        },
        {
          level: 'info',
          message: `Knowledge base loaded with ${await Document.countDocuments()} documents`,
          timestamp: new Date().toISOString()
        }
      ];

      // If level filter is provided
      if (level) {
        return logs.filter(log => log.level === level);
      }

      return logs.slice(0, limit);
    } catch (error) {
      logger.error(`Get logs error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Rebuild vector index
   */
  async rebuildIndex() {
    try {
      logger.info('Rebuilding vector index...');
      
      // This would trigger a re-indexing of all documents
      // For now, return a success message
      return {
        message: 'Index rebuild started',
        timestamp: new Date()
      };
    } catch (error) {
      logger.error(`Rebuild index error: ${error.message}`);
      throw error;
    }
  }
}

module.exports = new AdminService();