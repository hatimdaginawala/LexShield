// backend/models/caseLawModel.js
const mongoose = require('mongoose');

const caseLawSchema = new mongoose.Schema({
  // Core identification
  caseId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    index: true
  },
  citation: {
    type: String,
    required: true,
    index: true
  },
  
  // Court information
  court: {
    type: String,
    required: true,
    index: true
  },
  bench: {
    type: String
  },
  judges: [{
    name: String,
    designation: String
  }],
  
  // Legal references
  actName: {
    type: String,
    index: true
  },
  section: {
    type: String,
    index: true
  },
  rule: {
    type: String
  },
  relatedActs: [String],
  relatedSections: [String],
  
  // Case dates
  judgmentDate: {
    type: Date,
    required: true,
    index: true
  },
  filedDate: Date,
  decidedDate: Date,
  
  // Content
  summary: {
    type: String,
    required: true
  },
  headnotes: String,
  facts: String,
  issues: [String],
  arguments: {
    petitioner: String,
    respondent: String
  },
  reasoning: String,
  decision: {
    type: String,
    required: true
  },
  holding: String,
  ratio: String,
  obiter: String,
  fullText: String,
  
  // Case outcomes
  outcome: {
    type: String,
    enum: ['allowed', 'dismissed', 'partially_allowed', 'remanded', 'referred', 'other'],
    default: 'other'
  },
  outcomeDescription: String,
  penalties: [{
    type: String,
    description: String,
    amount: Number,
    imprisonment: String
  }],
  
  // Legal principles
  legalPrinciples: [String],
  keywords: {
    type: [String],
    index: true
  },
  tags: [String],
  
  // Relationships
  precedent: [{
    caseId: String,
    caseTitle: String,
    relationship: {
      type: String,
      enum: ['followed', 'overruled', 'distinguished', 'referred', 'considered', 'cited']
    }
  }],
  subsequentCases: [{
    caseId: String,
    caseTitle: String,
    relationship: String
  }],
  
  // Metadata
  jurisdiction: {
    type: String,
    enum: ['supreme_court', 'high_court', 'district_court', 'tribunal', 'special_court', 'other'],
    default: 'other'
  },
  subject: [String],
  category: {
    type: String,
    enum: ['criminal', 'civil', 'constitutional', 'administrative', 'corporate', 'cyber', 'other'],
    default: 'cyber'
  },
  importance: {
    type: String,
    enum: ['landmark', 'significant', 'routine', 'other'],
    default: 'routine'
  },
  source: {
    name: String,
    url: String,
    database: String
  },
  
  // Vector search
  embeddingText: {
    type: String,
    required: true
  },
vectorId: {
  type: String,
  index: true,
  default: null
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
  
  // Audit
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: Date,
  verificationNotes: String
  
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ============================================
// Indexes
// ============================================

// Text search index
caseLawSchema.index({ 
  title: 'text', 
  summary: 'text', 
  fullText: 'text',
  keywords: 'text',
  legalPrinciples: 'text'
});

// Compound indexes for common queries
caseLawSchema.index({ actName: 1, section: 1 });
caseLawSchema.index({ court: 1, judgmentDate: -1 });
caseLawSchema.index({ category: 1, importance: 1 });
caseLawSchema.index({ jurisdiction: 1, judgmentDate: -1 });

// ============================================
// Virtuals
// ============================================

caseLawSchema.virtual('citationDisplay').get(function() {
  if (this.citation) return this.citation;
  return `${this.title} (${this.judgmentDate ? this.judgmentDate.getFullYear() : 'n.d.'})`;
});

caseLawSchema.virtual('fullCitation').get(function() {
  const parts = [];
  if (this.citation) parts.push(this.citation);
  if (this.court) parts.push(this.court);
  if (this.judgmentDate) parts.push(this.judgmentDate.getFullYear());
  return parts.join(', ');
});

caseLawSchema.virtual('hasFullText').get(function() {
  return this.fullText && this.fullText.length > 0;
});

// ============================================
// Instance Methods
// ============================================

caseLawSchema.methods.toSearchResult = function() {
  return {
    caseId: this.caseId,
    title: this.title,
    citation: this.citation,
    court: this.court,
    actName: this.actName,
    section: this.section,
    judgmentDate: this.judgmentDate,
    summary: this.summary,
    keywords: this.keywords,
    category: this.category,
    importance: this.importance
  };
};

caseLawSchema.methods.addPrecedent = function(caseId, caseTitle, relationship) {
  if (!this.precedent) this.precedent = [];
  this.precedent.push({ caseId, caseTitle, relationship });
  return this;
};

caseLawSchema.methods.addSubsequentCase = function(caseId, caseTitle, relationship) {
  if (!this.subsequentCases) this.subsequentCases = [];
  this.subsequentCases.push({ caseId, caseTitle, relationship });
  return this;
};

caseLawSchema.methods.addKeyword = function(keyword) {
  if (!this.keywords) this.keywords = [];
  if (!this.keywords.includes(keyword)) {
    this.keywords.push(keyword);
  }
  return this;
};

caseLawSchema.methods.addTag = function(tag) {
  if (!this.tags) this.tags = [];
  if (!this.tags.includes(tag)) {
    this.tags.push(tag);
  }
  return this;
};

// ============================================
// Static Methods
// ============================================

caseLawSchema.statics.searchByActAndSection = function(actName, section, options = {}) {
  const { limit = 20, page = 1 } = options;
  const query = { actName: { $regex: actName, $options: 'i' } };
  if (section) query.section = section;
  
  const skip = (page - 1) * limit;
  
  return this.find(query)
    .sort({ judgmentDate: -1 })
    .skip(skip)
    .limit(limit);
};

caseLawSchema.statics.searchByCourt = function(court, options = {}) {
  const { limit = 20, page = 1 } = options;
  const query = { court: { $regex: court, $options: 'i' } };
  const skip = (page - 1) * limit;
  
  return this.find(query)
    .sort({ judgmentDate: -1 })
    .skip(skip)
    .limit(limit);
};

caseLawSchema.statics.searchByKeyword = function(keyword, options = {}) {
  const { limit = 20, page = 1 } = options;
  const skip = (page - 1) * limit;
  
  return this.find({
    $or: [
      { keywords: { $regex: keyword, $options: 'i' } },
      { tags: { $regex: keyword, $options: 'i' } },
      { legalPrinciples: { $regex: keyword, $options: 'i' } }
    ]
  })
    .sort({ judgmentDate: -1 })
    .skip(skip)
    .limit(limit);
};

caseLawSchema.statics.findByCategory = function(category, options = {}) {
  const { limit = 20, page = 1 } = options;
  const query = { category };
  const skip = (page - 1) * limit;
  
  return this.find(query)
    .sort({ judgmentDate: -1, importance: -1 })
    .skip(skip)
    .limit(limit);
};

caseLawSchema.statics.findLandmark = function(options = {}) {
  const { limit = 20, page = 1 } = options;
  const query = { importance: 'landmark' };
  const skip = (page - 1) * limit;
  
  return this.find(query)
    .sort({ judgmentDate: -1 })
    .skip(skip)
    .limit(limit);
};

caseLawSchema.statics.getRecent = function(options = {}) {
  const { limit = 20, page = 1 } = options;
  const skip = (page - 1) * limit;
  
  return this.find({ isActive: true })
    .sort({ judgmentDate: -1 })
    .skip(skip)
    .limit(limit);
};

// ============================================
// Pre-save middleware
// ============================================

caseLawSchema.pre('save', function(next) {
  // Generate embedding text if not set
  if (!this.embeddingText) {
    this.embeddingText = [
      this.title,
      this.summary,
      this.facts,
      this.decision,
      this.holding,
      ...(this.keywords || []),
      ...(this.legalPrinciples || []),
      this.actName,
      this.section
    ].filter(Boolean).join(' ');
  }
  next();
});

module.exports = mongoose.model('CaseLaw', caseLawSchema);