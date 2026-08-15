// backend/models/complianceModel.js
const mongoose = require('mongoose');

const checklistItemSchema = new mongoose.Schema({
  itemId: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  legalReference: {
    actName: String,
    section: String,
    rule: String,
    description: String
  },
  priority: {
    type: String,
    enum: ['critical', 'high', 'medium', 'low'],
    default: 'medium'
  },
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'completed', 'verified', 'not-applicable'],
    default: 'pending'
  },
  notes: String,
  evidenceRequired: {
    type: Boolean,
    default: false
  },
  deadline: Date,
  completedAt: Date,
  completedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  subItems: [{
    description: String,
    status: {
      type: String,
      enum: ['pending', 'in-progress', 'completed'],
      default: 'pending'
    },
    notes: String
  }]
});

const complianceChecklistSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  incidentId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'IncidentCase',
  index: true,
  sparse: true
},
sourceType: {
  type: String,
  enum: ['organization', 'incident'],
  default: 'organization'
},
  title: {
    type: String,
    required: true
  },
  organizationType: {
    type: String,
    enum: [
      'financial',
      'healthcare',
      'it',
      'ecommerce',
      'telecom',
      'government',
      'educational',
      'manufacturing',
      'retail',
      'startup',
      'general'
    ],
    required: true
  },
  organizationName: {
    type: String,
    required: true
  },
  industry: {
    type: String,
    required: true
  },
  employeeCount: {
    type: Number,
    default: 0
  },
  complianceAreas: [{
    type: String,
    enum: [
      'data-protection',
      'cyber-security',
      'incident-response',
      'employee-policy',
      'infrastructure',
      'third-party',
      'audit',
      'training',
      'documentation',
      'reporting'
    ]
  }],
  items: [checklistItemSchema],
  metadata: {
    totalItems: {
      type: Number,
      default: 0
    },
    completedItems: {
      type: Number,
      default: 0
    },
    inProgressItems: {
      type: Number,
      default: 0
    },
    pendingItems: {
      type: Number,
      default: 0
    },
    notApplicableItems: {
      type: Number,
      default: 0
    },
    completionPercentage: {
      type: Number,
      default: 0
    }
  },
  priority: {
    type: String,
    enum: ['critical', 'high', 'medium', 'low'],
    default: 'medium'
  },
  status: {
    type: String,
    enum: ['draft', 'active', 'in-progress', 'completed', 'archived'],
    default: 'draft'
  },
  dueDate: Date,
  tags: [String],
  sharedWith: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    permission: {
      type: String,
      enum: ['view', 'edit'],
      default: 'view'
    },
    sharedAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
complianceChecklistSchema.index({ userId: 1, status: 1 });
complianceChecklistSchema.index({ userId: 1, organizationType: 1 });
complianceChecklistSchema.index({ tags: 1 });

// Virtual for completion percentage
complianceChecklistSchema.virtual('completionPercentage').get(function() {
  if (!this.items || this.items.length === 0) return 0;
  const completed = this.items.filter(i => i.status === 'completed' || i.status === 'verified').length;
  return Math.round((completed / this.items.length) * 100);
});

// Virtual for summary
complianceChecklistSchema.virtual('summary').get(function() {
  if (!this.items || this.items.length === 0) {
    return { total: 0, completed: 0, inProgress: 0, pending: 0, notApplicable: 0 };
  }
  const total = this.items.length;
  const completed = this.items.filter(i => i.status === 'completed' || i.status === 'verified').length;
  const inProgress = this.items.filter(i => i.status === 'in-progress').length;
  const pending = this.items.filter(i => i.status === 'pending').length;
  const notApplicable = this.items.filter(i => i.status === 'not-applicable').length;
  
  return { total, completed, inProgress, pending, notApplicable };
});

// Methods
complianceChecklistSchema.methods.updateStatus = function(itemId, status, notes) {
  const item = this.items.find(i => i.itemId === itemId);
  if (!item) return null;
  
  item.status = status;
  if (notes) item.notes = notes;
  
  if (status === 'completed' || status === 'verified') {
    item.completedAt = new Date();
  }
  
  // Update metadata
  const summary = this.summary;
  this.metadata = {
    totalItems: summary.total,
    completedItems: summary.completed,
    inProgressItems: summary.inProgress,
    pendingItems: summary.pending,
    notApplicableItems: summary.notApplicable,
    completionPercentage: this.completionPercentage
  };
  
  this.updatedAt = new Date();
  return this;
};

complianceChecklistSchema.methods.addItem = function(item) {
  this.items.push(item);
  const summary = this.summary;
  this.metadata = {
    totalItems: summary.total,
    completedItems: summary.completed,
    inProgressItems: summary.inProgress,
    pendingItems: summary.pending,
    notApplicableItems: summary.notApplicable,
    completionPercentage: this.completionPercentage
  };
  this.updatedAt = new Date();
  return this;
};

complianceChecklistSchema.methods.removeItem = function(itemId) {
  this.items = this.items.filter(i => i.itemId !== itemId);
  const summary = this.summary;
  this.metadata = {
    totalItems: summary.total,
    completedItems: summary.completed,
    inProgressItems: summary.inProgress,
    pendingItems: summary.pending,
    notApplicableItems: summary.notApplicable,
    completionPercentage: this.completionPercentage
  };
  this.updatedAt = new Date();
  return this;
};

module.exports = mongoose.model('ComplianceChecklist', complianceChecklistSchema);