// backend/models/documentModel.js
const mongoose = require('mongoose');
const { DOCUMENT_TYPES } = require('../utils/constants');

const documentSchema = new mongoose.Schema({
  // Core identification
  documentId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  documentName: {
    type: String,
    required: true,
    index: true
  },
  documentType: {
    type: String,
    required: true,
    enum: Object.values(DOCUMENT_TYPES),
    index: true
  },
  actName: {
    type: String,
    index: true
  },
  
  // Legal structure
  chapter: String,
  chapterNumber: String,
  part: String,
  section: {
    type: String,
    index: true
  },
  subSection: String,
  title: {
    type: String,
    index: true
  },
  
  // Content
  content: {
    type: String,
    required: true
  },
  summary: String,
  keywords: [String],
  embeddingText: {
    type: String,
    required: true
  },
  
  // Metadata
  sourcePage: String,
  effectiveDate: Date,
  references: [String],
  relatedSections: [String],
  offenceType: [String],
  punishment: String,
  applicableTo: [String],
  
  // File information
  fileName: String,
  filePath: String,
  fileSize: Number,
  
  // Vector information
  vectorId: {
    type: Number,
    index: true
  },
  isIndexed: {
    type: Boolean,
    default: false,
    index: true
  },
  
  // Status
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  processedAt: Date,
  
  // Audit
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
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

// Compound indexes
documentSchema.index({ actName: 1, section: 1 });
documentSchema.index({ documentName: 1, section: 1 });
documentSchema.index({ keywords: 1 });
documentSchema.index({ relatedSections: 1 });

// Virtual for display
documentSchema.virtual('citation').get(function() {
  if (this.actName && this.section) {
    return `${this.actName}, Section ${this.section}`;
  }
  return this.documentName;
});

// Method to format for search results
documentSchema.methods.toSearchResult = function() {
  return {
    id: this._id,
    documentId: this.documentId,
    documentName: this.documentName,
    documentType: this.documentType,
    actName: this.actName,
    section: this.section,
    title: this.title,
    summary: this.summary,
    content: this.content,
    sourcePage: this.sourcePage,
    keywords: this.keywords,
    citation: this.citation,
    confidenceScore: 0 // To be filled by search
  };
};

module.exports = mongoose.model('Document', documentSchema);