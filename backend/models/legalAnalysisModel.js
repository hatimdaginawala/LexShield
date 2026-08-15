// backend/models/legalAnalysisModel.js
const mongoose = require('mongoose');

const legalAnalysisSchema = new mongoose.Schema({
  // Core identification
  analysisId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  
  // Relationships
  incidentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'IncidentCase',
    required: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Query information
  query: {
    type: String,
    required: true
  },
  focusAreas: [String],
  
  // ============================================
  // ANALYSIS SECTIONS
  // ============================================
  
  // 1. Incident Summary
  summary: {
    type: String,
    required: true
  },
  
  // 2. Applicable Laws
  applicableLaws: [{
    actName: String,
    section: String,
    rule: String,
    description: String,
    relevance: {
      type: String,
      enum: ['direct', 'related', 'tangential'],
      default: 'direct'
    }
  }],
  
  // 3. Legal Obligations
  legalObligations: [{
    description: String,
    source: String,
    deadline: String,
    priority: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low'],
      default: 'medium'
    }
  }],
  
  // 4. Potential Liability
  potentialLiability: {
    type: String
  },
  
  // 5. Recommended Actions
  recommendedActions: [{
    action: String,
    priority: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low'],
      default: 'medium'
    },
    timeline: String,
    responsible: String,
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'not_started'],
      default: 'pending'
    }
  }],
  
  // 6. Sources
  sources: [{
    title: String,
    actName: String,
    section: String,
    reference: String,
    type: {
      type: String,
      enum: ['document', 'case_law', 'regulation', 'guideline', 'other'],
      default: 'document'
    }
  }],
  
  // ============================================
  // CITATIONS
  // ============================================
  citations: [{
    reference: String,
    type: {
      type: String,
      enum: ['document', 'case_law', 'regulation', 'guideline'],
      default: 'document'
    },
    actName: String,
    section: String,
    title: String,
    content: String,
    confidenceScore: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.5
    },
    sourceId: String // documentId or caseId
  }],
  
  // ============================================
  // RETRIEVED SOURCES (for audit)
  // ============================================
  retrievedDocuments: [{
    documentId: String,
    documentName: String,
    actName: String,
    section: String,
    similarityScore: Number,
    content: String
  }],
  
  retrievedCases: [{
    caseId: String,
    title: String,
    citation: String,
    court: String,
    relevanceScore: Number,
    summary: String
  }],
  
  // ============================================
  // CONFIDENCE & QUALITY
  // ============================================
  confidence: {
    type: String,
    enum: ['HIGH', 'MEDIUM', 'LOW'],
    default: 'MEDIUM'
  },
  confidenceScore: {
    type: Number,
    min: 0,
    max: 1,
    default: 0.5
  },
  hasSufficientSources: {
    type: Boolean,
    default: false
  },
  sourceCount: {
    type: Number,
    default: 0
  },
  
  // ============================================
  // RAW RESPONSE (for audit)
  // ============================================
  rawAnalysis: {
    type: String,
    required: true
  },
  
  // ============================================
  // STATUS & REVIEW
  // ============================================
  status: {
    type: String,
    enum: ['draft', 'review', 'approved', 'archived'],
    default: 'draft'
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: Date,
  reviewNotes: String,
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: Date,
  
  // ============================================
  // VERSIONING
  // ============================================
  version: {
    type: Number,
    default: 1
  },
  previousVersionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LegalAnalysis'
  },
  
  // ============================================
  // AUDIT
  // ============================================
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ============================================
// Indexes
// ============================================

// Primary indexes
legalAnalysisSchema.index({ incidentId: 1, createdAt: -1 });
legalAnalysisSchema.index({ userId: 1, createdAt: -1 });
legalAnalysisSchema.index({ analysisId: 1 });

// Search indexes
legalAnalysisSchema.index({ summary: 'text', query: 'text' });
legalAnalysisSchema.index({ 'applicableLaws.actName': 1 });
legalAnalysisSchema.index({ status: 1 });

// Compound indexes
legalAnalysisSchema.index({ incidentId: 1, status: 1 });
legalAnalysisSchema.index({ userId: 1, confidence: 1 });

// ============================================
// Virtuals
// ============================================

legalAnalysisSchema.virtual('isLatest').get(function() {
  return this.status !== 'archived';
});

legalAnalysisSchema.virtual('hasCitations').get(function() {
  return this.citations && this.citations.length > 0;
});

legalAnalysisSchema.virtual('hasRecommendations').get(function() {
  return this.recommendedActions && this.recommendedActions.length > 0;
});

legalAnalysisSchema.virtual('lawCount').get(function() {
  return this.applicableLaws ? this.applicableLaws.length : 0;
});

// ============================================
// Instance Methods
// ============================================

/**
 * Approve the analysis
 */
legalAnalysisSchema.methods.approve = function(userId, notes) {
  this.status = 'approved';
  this.approvedBy = userId;
  this.approvedAt = new Date();
  this.reviewNotes = notes || this.reviewNotes;
  this.updatedAt = new Date();
  this.updatedBy = userId;
  return this;
};

/**
 * Review the analysis
 */
legalAnalysisSchema.methods.review = function(userId, notes) {
  this.status = 'review';
  this.reviewedBy = userId;
  this.reviewedAt = new Date();
  this.reviewNotes = notes || this.reviewNotes;
  this.updatedAt = new Date();
  this.updatedBy = userId;
  return this;
};

/**
 * Archive the analysis
 */
legalAnalysisSchema.methods.archive = function(userId) {
  this.status = 'archived';
  this.updatedAt = new Date();
  this.updatedBy = userId;
  return this;
};

/**
 * Create a new version from this analysis
 */
legalAnalysisSchema.methods.createVersion = async function(data, userId) {
  const newVersion = new mongoose.model('LegalAnalysis')({
    ...data,
    previousVersionId: this._id,
    version: this.version + 1,
    createdBy: userId,
    createdAt: new Date()
  });
  await newVersion.save();
  return newVersion;
};

/**
 * Get applicable laws as formatted text
 */
legalAnalysisSchema.methods.getLawsText = function() {
  return this.applicableLaws
    .map(law => {
      let text = law.actName;
      if (law.section) text += `, Section ${law.section}`;
      if (law.rule) text += `, Rule ${law.rule}`;
      if (law.description) text += ` - ${law.description}`;
      return text;
    })
    .join('\n');
};

/**
 * Get recommendations as formatted text
 */
legalAnalysisSchema.methods.getRecommendationsText = function() {
  return this.recommendedActions
    .map(action => {
      let text = `[${action.priority.toUpperCase()}] ${action.action}`;
      if (action.timeline) text += ` (${action.timeline})`;
      return text;
    })
    .join('\n');
};

// ============================================
// Static Methods
// ============================================

/**
 * Find latest analysis for an incident
 */
legalAnalysisSchema.statics.findLatestByIncident = function(incidentId) {
  return this.findOne({ 
    incidentId, 
    status: { $ne: 'archived' } 
  })
    .sort({ createdAt: -1 })
    .populate('userId', 'name email')
    .populate('reviewedBy', 'name email')
    .populate('approvedBy', 'name email');
};

/**
 * Find all analyses for an incident
 */
legalAnalysisSchema.statics.findAllByIncident = function(incidentId, options = {}) {
  const { limit = 10, page = 1, status } = options;
  const query = { incidentId };
  if (status) query.status = status;
  
  const skip = (page - 1) * limit;
  
  return this.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('userId', 'name email');
};

/**
 * Search analyses by query text
 */
legalAnalysisSchema.statics.searchByText = function(searchTerm, options = {}) {
  const { limit = 20, page = 1, status, incidentId } = options;
  
  const query = {
    $text: { $search: searchTerm }
  };
  
  if (status) query.status = status;
  if (incidentId) query.incidentId = incidentId;
  
  const skip = (page - 1) * limit;
  
  return this.find(query, { score: { $meta: 'textScore' } })
    .sort({ score: { $meta: 'textScore' } })
    .skip(skip)
    .limit(limit)
    .populate('userId', 'name email');
};

/**
 * Get analysis statistics
 */
legalAnalysisSchema.statics.getStats = function() {
  return this.aggregate([
    { $match: { status: { $ne: 'archived' } } },
    {
      $facet: {
        total: [{ $count: 'count' }],
        byConfidence: [
          { $group: { _id: '$confidence', count: { $sum: 1 } } }
        ],
        byStatus: [
          { $group: { _id: '$status', count: { $sum: 1 } } }
        ],
        averageConfidence: [
          { $group: { _id: null, avg: { $avg: '$confidenceScore' } } }
        ],
        recent: [
          { $sort: { createdAt: -1 } },
          { $limit: 5 },
          { 
            $project: {
              analysisId: 1,
              summary: { $substr: ['$summary', 0, 100] },
              confidence: 1,
              createdAt: 1
            }
          }
        ]
      }
    },
    {
      $project: {
        total: { $arrayElemAt: ['$total.count', 0] },
        byConfidence: 1,
        byStatus: 1,
        averageConfidence: { $arrayElemAt: ['$averageConfidence.avg', 0] },
        recent: 1
      }
    }
  ]);
};

// ============================================
// Pre-save middleware
// ============================================

legalAnalysisSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('LegalAnalysis', legalAnalysisSchema);