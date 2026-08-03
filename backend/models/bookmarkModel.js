// backend/models/bookmarkModel.js
const mongoose = require('mongoose');

const bookmarkSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['chat_message', 'document', 'case_law', 'section', 'custom'],
    default: 'chat_message'
  },
  chatId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ChatHistory'
  },
  messageIndex: {
    type: Number,
    default: 0
  },
  documentId: {
    type: String
  },
  documentName: {
    type: String
  },
  title: {
    type: String,
    required: true
  },
  content: {
    type: String,
    required: true
  },
  actName: {
    type: String
  },
  section: {
    type: String
  },
  rule: {
    type: String
  },
  citations: [{
    actName: String,
    section: String,
    title: String,
    content: String,
    confidenceScore: Number
  }],
  tags: [String],
  notes: {
    type: String
  },
  sourceUrl: {
    type: String
  },
  caseName: {
    type: String
  },
  court: {
    type: String
  },
  judgmentDate: {
    type: Date
  },
  isPublic: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
bookmarkSchema.index({ userId: 1, type: 1 });
bookmarkSchema.index({ userId: 1, actName: 1 });
bookmarkSchema.index({ userId: 1, tags: 1 });
bookmarkSchema.index({ userId: 1, createdAt: -1 });

// Virtual for reference
bookmarkSchema.virtual('reference').get(function() {
  const parts = [];
  if (this.actName) parts.push(this.actName);
  if (this.section) parts.push(`Sec. ${this.section}`);
  if (this.rule) parts.push(`Rule ${this.rule}`);
  return parts.length > 0 ? parts.join(' · ') : null;
});

// Virtual for preview
bookmarkSchema.virtual('preview').get(function() {
  if (!this.content) return '';
  return this.content.length > 200 ? this.content.substring(0, 200) + '...' : this.content;
});

module.exports = mongoose.model('Bookmark', bookmarkSchema);