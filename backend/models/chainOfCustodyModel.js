// backend/models/chainOfCustodyModel.js
const mongoose = require('mongoose');
const { CUSTODY_ACTIONS } = require('../utils/constants');

const chainOfCustodySchema = new mongoose.Schema({
  eventId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  evidenceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Evidence',
    required: true,
    index: true
  },
  action: {
    type: String,
    enum: Object.values(CUSTODY_ACTIONS),
    required: true,
    index: true
  },
  
  // User information
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  fromUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  toUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // Event details
  timestamp: {
    type: Date,
    required: true,
    default: Date.now
  },
  reason: {
    type: String,
    required: true
  },
  notes: {
    type: String
  },
  
  // Authentication
  signature: {
    type: String,
    select: false
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: Date,
  
  // Metadata
  location: String,
  ipAddress: String,
  userAgent: String,
  
  // Audit - these are immutable
  createdAt: {
    type: Date,
    default: Date.now,
    immutable: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    immutable: true
  }
}, {
  timestamps: false,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
chainOfCustodySchema.index({ evidenceId: 1, timestamp: -1 });
chainOfCustodySchema.index({ performedBy: 1, timestamp: -1 });
chainOfCustodySchema.index({ action: 1 });

// Ensure immutability - prevent updates
chainOfCustodySchema.pre('update', function(next) {
  next(new Error('Chain of custody records cannot be modified'));
});

chainOfCustodySchema.pre('findOneAndUpdate', function(next) {
  next(new Error('Chain of custody records cannot be modified'));
});

chainOfCustodySchema.pre('updateOne', function(next) {
  next(new Error('Chain of custody records cannot be modified'));
});

// Virtuals
chainOfCustodySchema.virtual('actionDisplay').get(function() {
  const actionMap = {
    collected: 'Evidence Collected',
    uploaded: 'Evidence Uploaded',
    viewed: 'Evidence Viewed',
    downloaded: 'Evidence Downloaded',
    transferred: 'Custody Transferred',
    verified: 'Integrity Verified',
    exported: 'Evidence Exported',
    archived: 'Evidence Archived'
  };
  return actionMap[this.action] || this.action;
});

// Instance methods
chainOfCustodySchema.methods.toEventLog = function() {
  return {
    eventId: this.eventId,
    action: this.action,
    actionDisplay: this.actionDisplay,
    performedBy: this.performedBy,
    fromUser: this.fromUser,
    toUser: this.toUser,
    timestamp: this.timestamp,
    reason: this.reason,
    notes: this.notes
  };
};

// Static methods
chainOfCustodySchema.statics.findByEvidence = function(evidenceId, options = {}) {
  const { limit = 50, page = 1 } = options;
  const skip = (page - 1) * limit;
  
  return this.find({ evidenceId })
    .sort({ timestamp: -1 })
    .skip(skip)
    .limit(limit)
    .populate('performedBy', 'name email')
    .populate('fromUser', 'name email')
    .populate('toUser', 'name email');
};

chainOfCustodySchema.statics.getLatest = function(evidenceId) {
  return this.findOne({ evidenceId })
    .sort({ timestamp: -1 })
    .populate('performedBy', 'name email')
    .populate('toUser', 'name email');
};

chainOfCustodySchema.statics.getTimeline = function(evidenceId) {
  return this.find({ evidenceId })
    .sort({ timestamp: 1 })
    .populate('performedBy', 'name email')
    .populate('fromUser', 'name email')
    .populate('toUser', 'name email');
};

chainOfCustodySchema.statics.getStats = function(evidenceId) {
  return this.aggregate([
    { $match: { evidenceId: evidenceId } },
    {
      $group: {
        _id: null,
        totalEvents: { $sum: 1 },
        byAction: { $push: '$action' },
        firstEvent: { $min: '$timestamp' },
        lastEvent: { $max: '$timestamp' }
      }
    },
    {
      $project: {
        totalEvents: 1,
        firstEvent: 1,
        lastEvent: 1,
        actionBreakdown: {
          $arrayToObject: {
            $map: {
              input: { $setUnion: ['$byAction'] },
              as: 'action',
              in: {
                k: '$$action',
                v: { $size: { $filter: { input: '$byAction', cond: { $eq: ['$$this', '$$action'] } } } }
              }
            }
          }
        }
      }
    }
  ]);
};

module.exports = mongoose.model('ChainOfCustody', chainOfCustodySchema);