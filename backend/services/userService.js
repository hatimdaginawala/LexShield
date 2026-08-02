// backend/services/userService.js
const User = require('../models/userModel');
const logger = require('../config/logger');

class UserService {
  /**
   * Get user profile
   */
  async getProfile(userId) {
    try {
      const user = await User.findById(userId)
        .select('-password -refreshToken -resetPasswordToken -resetPasswordExpires');
      
      if (!user) {
        throw new Error('User not found');
      }
      
      return user.getPublicProfile();
    } catch (error) {
      logger.error(`Get profile error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update user profile
   */
  async updateProfile(userId, updateData) {
    try {
      const { name, email, profilePicture, preferences } = updateData;

      // Find user
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Update fields
      if (name) user.name = name;
      if (email && email !== user.email) {
        // Check if email is already taken
        const existingUser = await User.findOne({ email, _id: { $ne: userId } });
        if (existingUser) {
          throw new Error('Email already in use');
        }
        user.email = email;
        user.isEmailVerified = false; // Require reverification
      }
      if (profilePicture) user.profilePicture = profilePicture;
      
      if (preferences) {
        user.preferences = {
          ...user.preferences,
          ...preferences
        };
      }

      await user.save();
      return user.getPublicProfile();
    } catch (error) {
      logger.error(`Update profile error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Change user password
   */
  async changePassword(userId, currentPassword, newPassword) {
    try {
      // Find user with password field
      const user = await User.findById(userId).select('+password');
      if (!user) {
        throw new Error('User not found');
      }

      // Verify current password
      const isPasswordValid = await user.comparePassword(currentPassword);
      if (!isPasswordValid) {
        throw new Error('Current password is incorrect');
      }

      // Update password
      user.password = newPassword;
      user.refreshToken = null; // Invalidate all sessions
      await user.save();

      return { success: true };
    } catch (error) {
      logger.error(`Change password error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Delete user account
   */
  async deleteAccount(userId) {
    try {
      const user = await User.findByIdAndDelete(userId);
      if (!user) {
        throw new Error('User not found');
      }
      return { success: true };
    } catch (error) {
      logger.error(`Delete account error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get user preferences
   */
  async getPreferences(userId) {
    try {
      const user = await User.findById(userId)
        .select('preferences');
      
      if (!user) {
        throw new Error('User not found');
      }
      
      return user.preferences || {};
    } catch (error) {
      logger.error(`Get preferences error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update user preferences
   */
  async updatePreferences(userId, preferences) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      user.preferences = {
        ...user.preferences,
        ...preferences
      };

      await user.save();
      return user.preferences;
    } catch (error) {
      logger.error(`Update preferences error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get all users (admin only)
   */
  async getAllUsers(filters = {}) {
    try {
      const { page = 1, limit = 20, search, role, isActive } = filters;

      const query = {};
      if (role) query.role = role;
      if (isActive !== undefined) query.isActive = isActive;
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ];
      }

      const skip = (page - 1) * limit;

      const [users, total] = await Promise.all([
        User.find(query)
          .select('-password -refreshToken -resetPasswordToken -resetPasswordExpires')
          .skip(skip)
          .limit(limit)
          .sort({ createdAt: -1 }),
        User.countDocuments(query)
      ]);

      return {
        users: users.map(u => u.getPublicProfile()),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error(`Get all users error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get user by ID (admin only)
   */
  async getUserById(userId) {
    try {
      const user = await User.findById(userId)
        .select('-password -refreshToken -resetPasswordToken -resetPasswordExpires');
      
      if (!user) {
        throw new Error('User not found');
      }
      
      return user.getPublicProfile();
    } catch (error) {
      logger.error(`Get user by ID error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update user role (admin only)
   */
  async updateUserRole(userId, role) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      user.role = role;
      await user.save();

      return user.getPublicProfile();
    } catch (error) {
      logger.error(`Update user role error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update user status (admin only)
   */
  async updateUserStatus(userId, isActive) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      user.isActive = isActive;
      if (!isActive) {
        user.refreshToken = null; // Invalidate sessions
      }
      await user.save();

      return user.getPublicProfile();
    } catch (error) {
      logger.error(`Update user status error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Delete user (admin only)
   */
  async deleteUser(userId) {
    try {
      const user = await User.findByIdAndDelete(userId);
      if (!user) {
        throw new Error('User not found');
      }
      return { success: true };
    } catch (error) {
      logger.error(`Delete user error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get user statistics
   */
  async getStats() {
    try {
      const [total, active, byRole] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ isActive: true }),
        User.aggregate([
          { $group: { _id: '$role', count: { $sum: 1 } } }
        ])
      ]);

      return {
        total,
        active,
        inactive: total - active,
        byRole: byRole.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {})
      };
    } catch (error) {
      logger.error(`Get stats error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Search users
   */
  async searchUsers(query, limit = 10) {
    try {
      return await User.find({
        $or: [
          { name: { $regex: query, $options: 'i' } },
          { email: { $regex: query, $options: 'i' } }
        ],
        isActive: true
      })
      .select('name email role profilePicture')
      .limit(limit);
    } catch (error) {
      logger.error(`Search users error: ${error.message}`);
      return [];
    }
  }
}

module.exports = new UserService();