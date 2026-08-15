// backend/models/riskAssessmentModel.js
const mongoose = require('mongoose');

const riskFactorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  description: String,
  likelihood: {
    type: Number,
    min: 1,
    max: 5,
    required: true
  },
  impact: {
    type: Number,
    min: 1,
    max: 5,
    required: true
  },
  score: {
    type: Number,
    min: 1,
    max: 25
  },
  weight: {
    type: Number,
    min: 0,
    max: 1,
    default: 1
  }
});

const controlGapSchema = new mongoose.Schema({
  control: {
    type: String,
    required: true
  },
  description: String,
  status: {
    type: String,
    enum: ['missing', 'partial', 'present', 'unknown'],
    default: 'unknown'
  },
  priority: {
    type: String,
    enum: ['critical', 'high', 'medium', 'low'],
    default: 'medium'
  }
});

const riskAssessmentSchema = new mongoose.Schema({
  assessmentId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  incidentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'IncidentCase',
    required: true,
    index: true
  },
  
  // Assessment metadata
  title: {
    type: String,
    required: true
  },
  description: String,
  assessedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  assessedAt: {
    type: Date,
    required: true,
    default: Date.now
  },
  
  // Risk scoring
  likelihood: {
    type: Number,
    min: 1,
    max: 5,
    required: true
  },
  impact: {
    type: Number,
    min: 1,
    max: 5,
    required: true
  },
  riskScore: {
    type: Number,
    min: 1,
    max: 25,
    required: true
  },
  riskLevel: {
    type: String,
    enum: ['critical', 'high', 'medium', 'low'],
    required: true
  },
  
  // Risk factors
  riskFactors: [riskFactorSchema],
  
  // Affected assets
  affectedAssets: [{
    name: String,
    type: String,
    description: String,
    value: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low'],
      default: 'medium'
    }
  }],
  
  // Security controls
  existingControls: [{
    name: String,
    description: String,
    effectiveness: {
      type: String,
      enum: ['high', 'medium', 'low', 'none'],
      default: 'medium'
    }
  }],
  controlGaps: [controlGapSchema],
  
  // Recommendations
  recommendations: [{
    id: {
      type: String,
      required: true
    },
    title: {
      type: String,
      required: true
    },
    description: String,
    priority: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low'],
      default: 'medium'
    },
    category: {
      type: String,
      enum: ['technical', 'administrative', 'physical', 'legal', 'compliance']
    },
    effort: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium'
    },
    timeline: String,
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'implemented', 'rejected'],
      default: 'pending'
    }
  }],
  
  // Status
  status: {
    type: String,
    enum: ['draft', 'review', 'approved', 'archived'],
    default: 'draft'
  },
  
  // Review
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
  
  // Audit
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

// Indexes
riskAssessmentSchema.index({ incidentId: 1 });
riskAssessmentSchema.index({ riskLevel: 1, status: 1 });
riskAssessmentSchema.index({ assessedBy: 1 });

// Virtuals
riskAssessmentSchema.virtual('scoreDescription').get(function() {
  const levels = {
    critical: 'Critical - Immediate action required',
    high: 'High - Priority action required',
    medium: 'Medium - Action required',
    low: 'Low - Monitor and review'
  };
  return levels[this.riskLevel] || 'Unknown';
});

riskAssessmentSchema.virtual('controlGapCount').get(function() {
  return this.controlGaps ? this.controlGaps.length : 0;
});

riskAssessmentSchema.virtual('recommendationCount').get(function() {
  return this.recommendations ? this.recommendations.length : 0;
});

// Instance methods
riskAssessmentSchema.methods.calculateScore = function() {
  this.riskScore = this.likelihood * this.impact;
  
  if (this.riskScore >= 20) this.riskLevel = 'critical';
  else if (this.riskScore >= 15) this.riskLevel = 'high';
  else if (this.riskScore >= 9) this.riskLevel = 'medium';
  else this.riskLevel = 'low';
  
  this.updatedAt = new Date();
  return this;
};

riskAssessmentSchema.methods.addRiskFactor = function(name, likelihood, impact, description, weight) {
  if (!this.riskFactors) this.riskFactors = [];
  const score = likelihood * impact;
  this.riskFactors.push({
    name,
    description,
    likelihood,
    impact,
    score,
    weight: weight || 1
  });
  this.updatedAt = new Date();
  return this;
};

riskAssessmentSchema.methods.addRecommendation = function(title, description, priority, category, effort, timeline) {
  if (!this.recommendations) this.recommendations = [];
  const id = `REC-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
  this.recommendations.push({
    id,
    title,
    description,
    priority: priority || 'medium',
    category: category || 'technical',
    effort: effort || 'medium',
    timeline,
    status: 'pending'
  });
  this.updatedAt = new Date();
  return this;
};

riskAssessmentSchema.methods.updateRecommendationStatus = function(id, status) {
  const rec = this.recommendations.find(r => r.id === id);
  if (rec) {
    rec.status = status;
    this.updatedAt = new Date();
  }
  return this;
};

riskAssessmentSchema.methods.approve = function(userId, notes) {
  this.status = 'approved';
  this.approvedBy = userId;
  this.approvedAt = new Date();
  this.reviewNotes = notes || this.reviewNotes;
  this.updatedAt = new Date();
  return this;
};

riskAssessmentSchema.methods.archive = function(userId) {
  this.status = 'archived';
  this.updatedAt = new Date();
  this.updatedBy = userId;
  return this;
};

// Static methods
riskAssessmentSchema.statics.findByIncident = function(incidentId) {
  return this.findOne({ incidentId })
    .sort({ createdAt: -1 });
};

riskAssessmentSchema.statics.findByRiskLevel = function(riskLevel, options = {}) {
  const { limit = 20, page = 1 } = options;
  const skip = (page - 1) * limit;
  
  return this.find({ riskLevel, status: { $ne: 'archived' } })
    .sort({ riskScore: -1 })
    .skip(skip)
    .limit(limit);
};

riskAssessmentSchema.statics.getStats = function() {
  return this.aggregate([
    { $match: { status: { $ne: 'archived' } } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        byLevel: { $push: '$riskLevel' },
        averageScore: { $avg: '$riskScore' },
        maxScore: { $max: '$riskScore' },
        minScore: { $min: '$riskScore' }
      }
    },
    {
      $project: {
        total: 1,
        averageScore: { $round: ['$averageScore', 2] },
        maxScore: 1,
        minScore: 1,
        levelBreakdown: {
          $arrayToObject: {
            $map: {
              input: { $setUnion: ['$byLevel'] },
              as: 'level',
              in: {
                k: '$$level',
                v: { $size: { $filter: { input: '$byLevel', cond: { $eq: ['$$this', '$$level'] } } } }
              }
            }
          }
        }
      }
    }
  ]);
};

module.exports = mongoose.model('RiskAssessment', riskAssessmentSchema);