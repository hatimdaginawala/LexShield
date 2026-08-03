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
  
  // ============================================
  // ENRICHED FIELDS (Added for knowledge base enrichment)
  // ============================================
  
  // Keywords - Generated from content analysis
  keywords: {
    type: [String],
    default: [],
    index: true
  },
  
  // Semantic search terms - Natural language queries
  searchTerms: {
    type: [String],
    default: [],
    index: true
  },
  
  // Document relationships - Related sections and documents
  relationships: [{
    targetId: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['same-act', 'same-chapter', 'keyword-overlap', 'related-offence', 'reference', 'cross-citation', 'parent-child'],
      required: true
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.5
    },
    reason: String
  }],
  
  // Compliance checklist - Required compliance controls
  complianceChecklist: [{
    control: {
      type: String,
      required: true
    },
    applicable: {
      type: Boolean,
      default: true
    },
    evidenceRequired: {
      type: Boolean,
      default: true
    },
    priority: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low'],
      default: 'medium'
    },
    reason: [String]
  }],
  
  // Security controls - Recommended security measures
  securityControls: [{
    id: {
      type: String,
      required: true
    },
    name: {
      type: String,
      required: true
    },
    description: String,
    applicable: {
      type: Boolean,
      default: true
    },
    examples: [String],
    priority: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low'],
      default: 'medium'
    },
    status: {
      type: String,
      enum: ['recommended', 'required', 'optional'],
      default: 'recommended'
    },
    implementation: String
  }],
  
  // Industries - Applicable industry sectors
  industries: [{
    industry: {
      type: String,
      required: true
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.5
    },
    matches: [String]
  }],
  
  // Severity and risk assessment
  severity: {
    type: String,
    enum: ['critical', 'high', 'medium', 'low'],
    default: 'medium'
  },
  priority: {
    type: String,
    enum: ['critical', 'high', 'medium', 'low'],
    default: 'medium'
  },
  riskLevel: {
    type: String,
    enum: ['Extreme', 'High', 'Moderate', 'Low'],
    default: 'Moderate'
  },
  severityScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  severityFactors: [{
    type: {
      type: String,
      enum: ['punishment', 'offence', 'section', 'act', 'content_keyword', 'keyword', 'content_imprisonment', 'content_fine']
    },
    description: String,
    score: {
      type: Number,
      min: 0,
      max: 100
    }
  }],
  
  // Real-world examples
  examples: [{
    concept: String,
    description: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['real_world', 'generic'],
      default: 'real_world'
    }
  }],
  
  // User questions
  questions: {
    type: [String],
    default: [],
    index: true
  },
  
  // Embedding text - Optimized for vector embeddings
  embeddingText: {
    type: String,
    required: true
  },
  
  // Embedding quality metrics
  embeddingQuality: {
    score: {
      type: Number,
      min: 0,
      max: 100
    },
    feedback: [String]
  },
  
  // Comprehensive metadata
  metadata: {
    tags: [String],
    aliases: [String],
    offenceCategory: String,
    authority: String,
    requiredEvidence: [String],
    commonViolations: [String],
    documentVersion: String,
    knowledgeSource: String,
    sourceType: {
      type: String,
      enum: ['Legislation', 'Subordinate Legislation', 'Government Notification', 'Guidance Document', 'Judicial Precedent', 'Advisory Document', 'Circular', 'Academic Material', 'Document']
    }
  },
  
  // ============================================
  // END ENRICHED FIELDS
  // ============================================
  
  // Original metadata (keep for backward compatibility)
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

// ============================================
// Indexes for Enriched Fields
// ============================================

// Compound indexes
documentSchema.index({ actName: 1, section: 1 });
documentSchema.index({ documentName: 1, section: 1 });
documentSchema.index({ keywords: 1 });
documentSchema.index({ relatedSections: 1 });
documentSchema.index({ searchTerms: 1 });
documentSchema.index({ questions: 1 });
documentSchema.index({ 'metadata.tags': 1 });
documentSchema.index({ 'metadata.aliases': 1 });

// Text index for full-text search
documentSchema.index({ 
  content: 'text', 
  title: 'text', 
  summary: 'text',
  documentName: 'text'
});

// ============================================
// Virtuals
// ============================================

// Citation for display
documentSchema.virtual('citation').get(function() {
  if (this.actName && this.section) {
    return `${this.actName}, Section ${this.section}`;
  }
  return this.documentName;
});

// Full text for search (combines key fields)
documentSchema.virtual('fullText').get(function() {
  return [
    this.title,
    this.summary,
    this.content,
    ...(this.keywords || []),
    ...(this.searchTerms || []),
    ...(this.questions || [])
  ].filter(Boolean).join(' ');
});

// Has enrichment fields
documentSchema.virtual('isEnriched').get(function() {
  return this.keywords && this.keywords.length > 0 &&
         this.searchTerms && this.searchTerms.length > 0 &&
         this.severityScore !== undefined;
});

// ============================================
// Instance Methods
// ============================================

// Format for search results (with enriched data)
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
    searchTerms: this.searchTerms,
    questions: this.questions,
    citation: this.citation,
    severity: this.severity,
    priority: this.priority,
    riskLevel: this.riskLevel,
    confidenceScore: 0 // To be filled by search
  };
};

// Get compliance summary
documentSchema.methods.getComplianceSummary = function() {
  if (!this.complianceChecklist || this.complianceChecklist.length === 0) {
    return { total: 0, applicable: 0, completed: 0 };
  }
  
  const total = this.complianceChecklist.length;
  const applicable = this.complianceChecklist.filter(c => c.applicable).length;
  const critical = this.complianceChecklist.filter(c => c.priority === 'critical').length;
  const high = this.complianceChecklist.filter(c => c.priority === 'high').length;
  
  return { total, applicable, critical, high };
};

// Get security controls summary
documentSchema.methods.getSecuritySummary = function() {
  if (!this.securityControls || this.securityControls.length === 0) {
    return { total: 0, applicable: 0 };
  }
  
  const total = this.securityControls.length;
  const applicable = this.securityControls.filter(c => c.applicable).length;
  const critical = this.securityControls.filter(c => c.priority === 'critical').length;
  const high = this.securityControls.filter(c => c.priority === 'high').length;
  
  return { total, applicable, critical, high };
};

// ============================================
// Static Methods
// ============================================

// Find by enrichment status
documentSchema.statics.findByEnrichmentStatus = function(isEnriched) {
  const query = isEnriched ? 
    { 'keywords.0': { $exists: true }, 'searchTerms.0': { $exists: true } } :
    { $or: [{ keywords: { $size: 0 } }, { searchTerms: { $size: 0 } }] };
  return this.find(query);
};

// Find documents by industry
documentSchema.statics.findByIndustry = function(industry) {
  return this.find({ 'industries.industry': industry });
};

// Find documents by severity
documentSchema.statics.findBySeverity = function(severity) {
  return this.find({ severity });
};

// Find documents with compliance checklists
documentSchema.statics.findWithCompliance = function() {
  return this.find({ 'complianceChecklist.0': { $exists: true } });
};

module.exports = mongoose.model('Document', documentSchema);