// backend/models/evidenceModel.js
const mongoose = require('mongoose');
const { EVIDENCE_TYPES } = require('../utils/constants');

const evidenceSchema = new mongoose.Schema({
  evidenceId: {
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
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  evidenceType: {
    type: String,
    enum: Object.values(EVIDENCE_TYPES),
    required: true,
    index: true
  },
  
  // File information
  fileName: {
    type: String,
    required: true
  },
  filePath: {
    type: String,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  
  // Integrity - SHA-256 calculated server-side
  sha256: {
    type: String,
    required: true,
    index: true,
    match: [/^[a-fA-F0-9]{64}$/, 'Invalid SHA-256 hash']
  },
  
  // Collection metadata
  collectedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  collectedAt: {
    type: Date,
    required: true,
    default: Date.now
  },
  collectionMethod: {
    type: String,
    enum: ['manual', 'automated', 'export', 'user_upload', 'other']
  },
  
  // Source information
  source: {
    type: String,
    enum: ['system_log', 'network', 'endpoint', 'cloud', 'mobile', 'email', 'user', 'other']
  },
  sourceLocation: String,
  sourceSystem: String,
  
  // Status
  status: {
    type: String,
    enum: ['uploaded', 'verified', 'analyzed', 'archived', 'corrupted'],
    default: 'uploaded'
  },
  
  // Metadata
  metadata: {
    originalPath: String,
    createdDate: Date,
    modifiedDate: Date,
    accessedDate: Date,
    owner: String,
    permissions: String,
    tags: [String]
  },
  
  // Chain of custody reference
  currentCustodian: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  custodyEvents: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ChainOfCustody'
  }],
  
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
  
  // Deletion tracking
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: Date,
  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  deletionReason: String
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
evidenceSchema.index({ incidentId: 1, evidenceType: 1 });
evidenceSchema.index({ sha256: 1 });
evidenceSchema.index({ status: 1 });
evidenceSchema.index({ collectedBy: 1 });

// Virtuals
evidenceSchema.virtual('fileSizeFormatted').get(function() {
  if (!this.fileSize) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(this.fileSize) / Math.log(1024));
  return `${(this.fileSize / Math.pow(1024, i)).toFixed(2)} ${units[i]}`;
});

evidenceSchema.virtual('isIntact').get(function() {
  return this.status !== 'corrupted';
});

evidenceSchema.virtual('custodyCount').get(function() {
  return this.custodyEvents ? this.custodyEvents.length : 0;
});

// Instance methods
evidenceSchema.methods.verifyIntegrity = function(computedHash) {
  return this.sha256 === computedHash;
};

evidenceSchema.methods.updateCustodian = function(userId, custodyEventId) {
  this.currentCustodian = userId;
  if (!this.custodyEvents) {
    this.custodyEvents = [];
  }
  this.custodyEvents.push(custodyEventId);
  this.updatedAt = new Date();
  return this;
};

evidenceSchema.methods.markCorrupted = function(userId) {
  this.status = 'corrupted';
  this.updatedAt = new Date();
  this.updatedBy = userId;
  return this;
};

evidenceSchema.methods.markVerified = function(userId) {
  this.status = 'verified';
  this.updatedAt = new Date();
  this.updatedBy = userId;
  return this;
};

evidenceSchema.methods.markArchived = function(userId) {
  this.status = 'archived';
  this.updatedAt = new Date();
  this.updatedBy = userId;
  return this;
};

// Static methods
evidenceSchema.statics.findByIncident = function(incidentId, options = {}) {
  const { limit = 20, page = 1, type } = options;
  const query = { incidentId, isDeleted: false };
  if (type) query.evidenceType = type;
  
  const skip = (page - 1) * limit;
  
  return this.find(query)
    .sort({ collectedAt: -1 })
    .skip(skip)
    .limit(limit);
};

evidenceSchema.statics.findByStatus = function(status, options = {}) {
  const { limit = 20, page = 1 } = options;
  const skip = (page - 1) * limit;
  
  return this.find({ status, isDeleted: false })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
};

evidenceSchema.statics.findByHash = function(sha256) {
  return this.findOne({ sha256, isDeleted: false });
};

evidenceSchema.statics.getStats = function(incidentId) {
  return this.aggregate([
    { $match: { incidentId: incidentId, isDeleted: false } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        byType: { $push: '$evidenceType' },
        byStatus: { $push: '$status' },
        totalSize: { $sum: '$fileSize' }
      }
    },
    {
      $project: {
        total: 1,
        totalSize: 1,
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
        },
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
        }
      }
    }
  ]);
};

module.exports = mongoose.model('Evidence', evidenceSchema);