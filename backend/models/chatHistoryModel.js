// backend/models/chatHistoryModel.js
const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'assistant', 'system'],
    required: true
  },
  content: {
    type: String,
    required: true
  },
  citations: [{
    documentId: String,
    documentName: String,
    actName: String,
    section: String,
    title: String,
    content: String,
    sourcePage: String,
    confidenceScore: Number
  }],
  timestamp: {
    type: Date,
    default: Date.now
  },
  metadata: {
    tokens: Number,
    processingTime: Number
  }
});

const chatHistorySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    default: 'New Conversation',
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  messages: [messageSchema],
  context: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  metadata: {
    totalMessages: {
      type: Number,
      default: 0
    },
    lastMessageAt: {
      type: Date,
      default: Date.now
    },
    questionCount: {
      type: Number,
      default: 0
    },
    categories: [String],
    tags: [String]
  },
  isArchived: {
    type: Boolean,
    default: false
  },
  isPinned: {
    type: Boolean,
    default: false
  },
  sharedWith: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    permission: {
      type: String,
      enum: ['read', 'write'],
      default: 'read'
    },
    sharedAt: {
      type: Date,
      default: Date.now
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
chatHistorySchema.index({ userId: 1, createdAt: -1 });
chatHistorySchema.index({ userId: 1, isArchived: 1 });
chatHistorySchema.index({ userId: 1, isPinned: 1 });
chatHistorySchema.index({ 'messages.content': 'text' });
chatHistorySchema.index({ title: 'text' });

// Virtual for message count
chatHistorySchema.virtual('messageCount').get(function() {
  return this.messages ? this.messages.length : 0;
});

// Virtual for last message
chatHistorySchema.virtual('lastMessage').get(function() {
  if (this.messages && this.messages.length > 0) {
    return this.messages[this.messages.length - 1];
  }
  return null;
});

// Methods
chatHistorySchema.methods.addMessage = function(role, content, citations = [], metadata = {}) {
  this.messages.push({
    role,
    content,
    citations,
    timestamp: new Date(),
    metadata
  });
  this.metadata.totalMessages = this.messages.length;
  this.metadata.lastMessageAt = new Date();
  
  if (role === 'user') {
    this.metadata.questionCount = (this.metadata.questionCount || 0) + 1;
  }
  
  this.updatedAt = new Date();
  return this;
};

chatHistorySchema.methods.updateTitle = function() {
  if (this.messages && this.messages.length > 0) {
    const firstUserMessage = this.messages.find(m => m.role === 'user');
    if (firstUserMessage) {
      const title = firstUserMessage.content
        .substring(0, 60)
        .replace(/[^\w\s]/gi, '')
        .trim();
      if (title) {
        this.title = title + (firstUserMessage.content.length > 60 ? '...' : '');
      }
    }
  }
  return this;
};

// Static methods
chatHistorySchema.statics.getUserChats = function(userId, options = {}) {
  const {
    limit = 20,
    page = 1,
    isArchived = false,
    isPinned,
    searchQuery
  } = options;

  const query = { userId, isArchived };
  
  if (isPinned !== undefined) {
    query.isPinned = isPinned;
  }

  let searchFilter = {};
  if (searchQuery) {
    searchFilter = {
      $or: [
        { title: { $regex: searchQuery, $options: 'i' } },
        { 'messages.content': { $regex: searchQuery, $options: 'i' } }
      ]
    };
  }

  const skip = (page - 1) * limit;

  return this.find({ ...query, ...searchFilter })
    .sort({ isPinned: -1, updatedAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('userId', 'name email');
};

module.exports = mongoose.model('ChatHistory', chatHistorySchema);