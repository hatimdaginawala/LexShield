// backend/models/policyModel.js
const mongoose = require('mongoose');

const policySectionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  content: {
    type: String,
    required: true
  },
  legalReferences: [{
    actName: String,
    section: String,
    rule: String,
    description: String
  }],
  order: Number
});

const policySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: [
      'cybersecurity',
      'password',
      'data-protection',
      'incident-response',
      'acceptable-use',
      'privacy',
      'remote-work',
      'bring-your-own-device',
      'access-control',
      'email',
      'mobile-device',
      'cloud-security'
    ],
    required: true
  },
  organizationName: {
    type: String,
    required: true
  },
  version: {
    type: String,
    default: '1.0'
  },
  status: {
    type: String,
    enum: ['draft', 'review', 'approved', 'published', 'archived'],
    default: 'draft'
  },
  sections: [policySectionSchema],
  metadata: {
    createdBy: String,
    approvedBy: String,
    approvedAt: Date,
    reviewDate: Date,
    nextReviewDate: Date,
    effectiveDate: Date,
    department: String,
    scope: String,
    tags: [String]
  },
  summary: String,
  applicableTo: [String],
  relatedPolicies: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Policy'
  }],
  versionHistory: [{
    version: String,
    changes: String,
    updatedAt: {
      type: Date,
      default: Date.now
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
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

// Indexes
policySchema.index({ userId: 1, type: 1 });
policySchema.index({ userId: 1, status: 1 });
policySchema.index({ title: 'text' });

// Virtual for section count
policySchema.virtual('sectionCount').get(function() {
  return this.sections ? this.sections.length : 0;
});

// Virtual for full text
policySchema.virtual('fullText').get(function() {
  let text = `# ${this.title}\n\n`;
  for (const section of this.sections) {
    text += `## ${section.title}\n\n${section.content}\n\n`;
  }
  return text;
});

// Methods
policySchema.methods.addSection = function(title, content, legalReferences = []) {
  this.sections.push({
    title,
    content,
    legalReferences,
    order: this.sections.length + 1
  });
  this.updatedAt = new Date();
  return this;
};

policySchema.methods.updateSection = function(index, data) {
  if (this.sections[index]) {
    Object.assign(this.sections[index], data);
    this.updatedAt = new Date();
  }
  return this;
};

policySchema.methods.removeSection = function(index) {
  this.sections.splice(index, 1);
  this.updatedAt = new Date();
  return this;
};

policySchema.methods.addVersion = function(version, changes, userId) {
  this.versionHistory.push({
    version,
    changes,
    updatedBy: userId
  });
  this.updatedAt = new Date();
  return this;
};

module.exports = mongoose.model('Policy', policySchema);