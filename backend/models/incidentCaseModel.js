// backend/models/incidentCaseModel.js
const mongoose = require('mongoose');
const {
  INCIDENT_TYPES,
  INCIDENT_STATUSES,
  INCIDENT_SEVERITY
} = require('../utils/constants');

const incidentCaseSchema = new mongoose.Schema({
  caseId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  description: {
    type: String,
    required: true
  },
  incidentType: {
    type: String,
    enum: Object.values(INCIDENT_TYPES),
    required: true,
    index: true
  },
  severity: {
    type: String,
    enum: Object.values(INCIDENT_SEVERITY),
    default: INCIDENT_SEVERITY.MEDIUM,
    index: true
  },
  status: {
    type: String,
    enum: Object.values(INCIDENT_STATUSES),
    default: INCIDENT_STATUSES.OPEN,
    index: true
  },
  
  // Organization information
  organization: {
    name: String,
    type: String,
    industry: String,
    employeeCount: Number,
    contactPerson: String,
    contactEmail: String,
    contactPhone: String
  },
  
  // Systems affected
  affectedSystems: [{
    name: String,
    type: {
      type: String,
      enum: ['server', 'network', 'application', 'database', 'endpoint', 'cloud', 'mobile', 'other']
    },
    description: String,
    ipAddress: String,
    hostname: String,
    os: String,
    criticality: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low']
    }
  }],
  
  // Timeline
  incidentDate: {
    type: Date,
    required: true
  },
  discoveredDate: {
    type: Date,
    required: true
  },
  reportedDate: Date,
  
  // Assignment
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  assignedAt: Date,
  assignedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // Teams
  investigationTeam: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['lead', 'investigator', 'analyst', 'legal', 'compliance', 'support']
    },
    assignedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // References
  legalAnalysisId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LegalAnalysis'
  },
  riskAssessmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RiskAssessment'
  },
  complianceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ComplianceChecklist'
  },
  
  // Additional metadata
  tags: [String],
  priority: {
    type: String,
    enum: ['critical', 'high', 'medium', 'low'],
    default: 'medium'
  },
  source: {
    type: String,
    enum: ['internal', 'customer', 'vendor', 'regulator', 'cert', 'other']
  },
  detectionMethod: {
    type: String,
    enum: ['automated', 'manual', 'reported', 'audit', 'other']
  },
  
  // Resolution
  resolutionNotes: String,
  resolvedAt: Date,
  resolvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  closureNotes: String,
  closedAt: Date,
  closedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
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
  },
    legalAnalysisId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LegalAnalysis',
    index: true,
    sparse: true
  },
  legalAnalysisHistory: [{
    analysisId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LegalAnalysis'
    },
    createdAt: {
      type: Date,
      default: Date.now
    },
    version: Number
  }],
  riskAssessmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RiskAssessment',
    index: true,
    sparse: true
  },
  complianceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ComplianceChecklist',
    index: true,
    sparse: true
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
incidentCaseSchema.index({ status: 1, severity: 1 });
incidentCaseSchema.index({ incidentType: 1, createdAt: -1 });
incidentCaseSchema.index({ assignedTo: 1, status: 1 });
incidentCaseSchema.index({ 'organization.name': 'text', title: 'text', description: 'text' });

// Virtuals
incidentCaseSchema.virtual('evidenceCount').get(function() {
  return this.evidence ? this.evidence.length : 0;
});

incidentCaseSchema.virtual('timeline').get(function() {
  const events = [];
  
  if (this.createdAt) {
    events.push({
      type: 'created',
      date: this.createdAt,
      description: 'Incident created',
      user: this.createdBy
    });
  }
  
  if (this.assignedAt) {
    events.push({
      type: 'assigned',
      date: this.assignedAt,
      description: 'Incident assigned',
      user: this.assignedBy
    });
  }
  
  if (this.resolvedAt) {
    events.push({
      type: 'resolved',
      date: this.resolvedAt,
      description: 'Incident resolved',
      user: this.resolvedBy
    });
  }
  
  if (this.closedAt) {
    events.push({
      type: 'closed',
      date: this.closedAt,
      description: 'Incident closed',
      user: this.closedBy
    });
  }
  
  return events.sort((a, b) => a.date - b.date);
});

// Instance methods
incidentCaseSchema.methods.updateStatus = function(status, userId, notes) {
  this.status = status;
  this.updatedAt = new Date();
  this.updatedBy = userId;
  
  if (status === 'resolved') {
    this.resolvedAt = new Date();
    this.resolvedBy = userId;
    this.resolutionNotes = notes || this.resolutionNotes;
  }
  
  if (status === 'closed') {
    this.closedAt = new Date();
    this.closedBy = userId;
    this.closureNotes = notes || this.closureNotes;
  }
  
  return this;
};

incidentCaseSchema.methods.assignTo = function(userId, assignedById) {
  this.assignedTo = userId;
  this.assignedAt = new Date();
  this.assignedBy = assignedById;
  this.updatedAt = new Date();
  return this;
};

incidentCaseSchema.methods.addTeamMember = function(userId, role) {
  if (!this.investigationTeam) {
    this.investigationTeam = [];
  }
  
  const existing = this.investigationTeam.find(m => 
    m.userId.toString() === userId.toString()
  );
  
  if (existing) {
    existing.role = role;
  } else {
    this.investigationTeam.push({ userId, role, assignedAt: new Date() });
  }
  
  this.updatedAt = new Date();
  return this;
};

incidentCaseSchema.methods.removeTeamMember = function(userId) {
  this.investigationTeam = this.investigationTeam.filter(
    m => m.userId.toString() !== userId.toString()
  );
  this.updatedAt = new Date();
  return this;
};

// Static methods
incidentCaseSchema.statics.findByStatus = function(status, options = {}) {
  const { limit = 20, page = 1 } = options;
  const skip = (page - 1) * limit;
  
  return this.find({ status })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
};

incidentCaseSchema.statics.findBySeverity = function(severity, options = {}) {
  const { limit = 20, page = 1 } = options;
  const skip = (page - 1) * limit;
  
  return this.find({ severity })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
};

incidentCaseSchema.statics.findByType = function(incidentType, options = {}) {
  const { limit = 20, page = 1 } = options;
  const skip = (page - 1) * limit;
  
  return this.find({ incidentType })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
};

incidentCaseSchema.statics.getStats = function() {
  return this.aggregate([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        byStatus: { $push: '$status' },
        bySeverity: { $push: '$severity' },
        byType: { $push: '$incidentType' }
      }
    },
    {
      $project: {
        total: 1,
        statusBreakdown: {
          $arrayToObject: {
            $map: {
              input: { $setUnion: ['$byStatus'] },
              as: 'status',
              in: {
                k: '$$status',
                v: { $size: { $filter: { input: '$byStatus', cond: { $eq: ['$$this', '$$status'] } } } }
              }
            }
          }
        },
        severityBreakdown: {
          $arrayToObject: {
            $map: {
              input: { $setUnion: ['$bySeverity'] },
              as: 'severity',
              in: {
                k: '$$severity',
                v: { $size: { $filter: { input: '$bySeverity', cond: { $eq: ['$$this', '$$severity'] } } } }
              }
            }
          }
        },
        typeBreakdown: {
          $arrayToObject: {
            $map: {
              input: { $setUnion: ['$byType'] },
              as: 'type',
              in: {
                k: '$$type',
                v: { $size: { $filter: { input: '$byType', cond: { $eq: ['$$this', '$$type'] } } } }
              }
            }
          }
        }
      }
    }
  ]);
};

module.exports = mongoose.model('IncidentCase', incidentCaseSchema);