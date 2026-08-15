// backend/services/incidentCaseService.js
const IncidentCase = require('../models/incidentCaseModel');
const Evidence = require('../models/evidenceModel');
const ChainOfCustody = require('../models/chainOfCustodyModel');
const RiskAssessment = require('../models/riskAssessmentModel');
const ComplianceChecklist = require('../models/complianceModel');
const logger = require('../config/logger');

class IncidentCaseService {
  /**
   * Create a new incident case
   */
  async createIncident(data, userId) {
    try {
      const {
        title,
        description,
        incidentType,
        severity,
        organization,
        affectedSystems,
        incidentDate,
        discoveredDate,
        reportedDate,
        tags,
        priority,
        source,
        detectionMethod
      } = data;

      // Validate required fields
      if (!title) throw new Error('Title is required');
      if (!description) throw new Error('Description is required');
      if (!incidentType) throw new Error('Incident type is required');
      if (!incidentDate) throw new Error('Incident date is required');
      if (!discoveredDate) throw new Error('Discovery date is required');

      // Generate case ID
      const caseId = `INC-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

      const incident = new IncidentCase({
        caseId,
        title,
        description,
        incidentType,
        severity: severity || 'medium',
        organization,
        affectedSystems,
        incidentDate: new Date(incidentDate),
        discoveredDate: new Date(discoveredDate),
        reportedDate: reportedDate ? new Date(reportedDate) : undefined,
        tags: tags || [],
        priority: priority || 'medium',
        source: source || 'internal',
        detectionMethod: detectionMethod || 'manual',
        status: 'open',
        createdBy: userId,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      await incident.save();
      logger.info(`Incident case created: ${caseId} by user ${userId}`);

      // Create audit log entry
      await this.logIncidentAction(incident._id, 'created', userId, { caseId, title });

      return incident;
    } catch (error) {
      logger.error(`Create incident error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get incident by ID
   */
  async getIncident(id) {
    try {
      const incident = await IncidentCase.findById(id)
        .populate('assignedTo', 'name email role')
        .populate('assignedBy', 'name email')
        .populate('createdBy', 'name email')
        .populate('investigationTeam.userId', 'name email role')
        .populate('resolvedBy', 'name email')
        .populate('closedBy', 'name email')
        .populate('updatedBy', 'name email');

      if (!incident) {
        throw new Error('Incident not found');
      }

      // Get related counts
      const evidenceCount = await Evidence.countDocuments({ 
        incidentId: incident._id, 
        isDeleted: false 
      });

      const custodyEvents = await ChainOfCustody.countDocuments({ 
        evidenceId: { $in: await Evidence.find({ incidentId: incident._id }).distinct('_id') }
      });

      const riskAssessment = await RiskAssessment.findOne({ 
        incidentId: incident._id 
      }).sort({ createdAt: -1 });

      const compliance = await ComplianceChecklist.findOne({ 
        incidentId: incident._id 
      });

      return {
        ...incident.toObject(),
        stats: {
          evidenceCount,
          custodyEvents,
          hasRiskAssessment: !!riskAssessment,
          hasCompliance: !!compliance
        }
      };
    } catch (error) {
      logger.error(`Get incident error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get incident by case ID
   */
  async getIncidentByCaseId(caseId) {
    try {
      const incident = await IncidentCase.findOne({ caseId })
        .populate('assignedTo', 'name email role')
        .populate('createdBy', 'name email')
        .populate('investigationTeam.userId', 'name email role');

      if (!incident) {
        throw new Error('Incident not found');
      }

      return incident;
    } catch (error) {
      logger.error(`Get incident by case ID error: ${error.message}`);
      throw error;
    }
  }

  /**
   * List incidents with filters
   */
  async listIncidents(options = {}) {
    try {
      const {
        limit = 20,
        page = 1,
        status,
        severity,
        incidentType,
        assignedTo,
        organizationName,
        search,
        fromDate,
        toDate,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = options;

      const query = {};

      if (status) query.status = status;
      if (severity) query.severity = severity;
      if (incidentType) query.incidentType = incidentType;
      if (assignedTo) query.assignedTo = assignedTo;
      if (organizationName) {
        query['organization.name'] = { $regex: organizationName, $options: 'i' };
      }
      if (fromDate) query.incidentDate = { $gte: new Date(fromDate) };
      if (toDate) {
        query.incidentDate = {
          ...query.incidentDate,
          $lte: new Date(toDate)
        };
      }
      if (search) {
        query.$or = [
          { title: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
          { caseId: { $regex: search, $options: 'i' } },
          { tags: { $in: [search] } }
        ];
      }

      const skip = (page - 1) * limit;
      const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

      const [incidents, total] = await Promise.all([
        IncidentCase.find(query)
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .populate('assignedTo', 'name email')
          .populate('createdBy', 'name email'),
        IncidentCase.countDocuments(query)
      ]);

      // Get evidence counts for each incident
      const incidentIds = incidents.map(i => i._id);
      const evidenceCounts = await Evidence.aggregate([
        { $match: { incidentId: { $in: incidentIds }, isDeleted: false } },
        { $group: { _id: '$incidentId', count: { $sum: 1 } } }
      ]);

      const countMap = {};
      evidenceCounts.forEach(item => {
        countMap[item._id.toString()] = item.count;
      });

      const enrichedIncidents = incidents.map(incident => ({
        ...incident.toObject(),
        evidenceCount: countMap[incident._id.toString()] || 0
      }));

      return {
        incidents: enrichedIncidents,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error(`List incidents error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update incident
   */
  async updateIncident(id, data, userId) {
    try {
      const incident = await IncidentCase.findById(id);
      if (!incident) {
        throw new Error('Incident not found');
      }

      const allowedFields = [
        'title', 'description', 'incidentType', 'severity', 'organization',
        'affectedSystems', 'incidentDate', 'discoveredDate', 'reportedDate',
        'tags', 'priority', 'source', 'detectionMethod', 'resolutionNotes'
      ];

      let updated = false;
      allowedFields.forEach(field => {
        if (data[field] !== undefined) {
          incident[field] = data[field];
          updated = true;
        }
      });

      if (updated) {
        incident.updatedAt = new Date();
        incident.updatedBy = userId;
        await incident.save();
        logger.info(`Incident updated: ${incident.caseId} by user ${userId}`);
        await this.logIncidentAction(incident._id, 'updated', userId, { fields: Object.keys(data) });
      }

      return incident;
    } catch (error) {
      logger.error(`Update incident error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update incident status
   */
  async updateStatus(id, status, userId, notes) {
    try {
      const incident = await IncidentCase.findById(id);
      if (!incident) {
        throw new Error('Incident not found');
      }

      const validStatuses = ['open', 'under_investigation', 'legal_analysis', 'compliance_review', 'resolved', 'closed', 'archived'];
      if (!validStatuses.includes(status)) {
        throw new Error(`Invalid status: ${status}`);
      }

      incident.updateStatus(status, userId, notes);
      await incident.save();

      logger.info(`Incident status updated: ${incident.caseId} -> ${status} by user ${userId}`);
      await this.logIncidentAction(incident._id, 'status_changed', userId, { 
        fromStatus: incident.status,
        toStatus: status,
        notes 
      });

      return incident;
    } catch (error) {
      logger.error(`Update status error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update incident severity
   */
  async updateSeverity(id, severity, userId) {
    try {
      const incident = await IncidentCase.findById(id);
      if (!incident) {
        throw new Error('Incident not found');
      }

      const validSeverities = ['low', 'medium', 'high', 'critical'];
      if (!validSeverities.includes(severity)) {
        throw new Error(`Invalid severity: ${severity}`);
      }

      const oldSeverity = incident.severity;
      incident.severity = severity;
      incident.updatedAt = new Date();
      incident.updatedBy = userId;
      await incident.save();

      logger.info(`Incident severity updated: ${incident.caseId} -> ${severity} by user ${userId}`);
      await this.logIncidentAction(incident._id, 'severity_changed', userId, { 
        fromSeverity: oldSeverity,
        toSeverity: severity 
      });

      return incident;
    } catch (error) {
      logger.error(`Update severity error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Assign incident to a user
   */
  async assignIncident(id, assignedToId, userId) {
    try {
      const incident = await IncidentCase.findById(id);
      if (!incident) {
        throw new Error('Incident not found');
      }

      incident.assignTo(assignedToId, userId);
      await incident.save();

      logger.info(`Incident assigned: ${incident.caseId} -> ${assignedToId} by user ${userId}`);
      await this.logIncidentAction(incident._id, 'assigned', userId, { 
        assignedTo: assignedToId,
        assignedBy: userId 
      });

      return incident;
    } catch (error) {
      logger.error(`Assign incident error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Add team member to incident
   */
  async addTeamMember(id, userId, role, addedBy) {
    try {
      const incident = await IncidentCase.findById(id);
      if (!incident) {
        throw new Error('Incident not found');
      }

      incident.addTeamMember(userId, role);
      incident.updatedBy = addedBy;
      await incident.save();

      logger.info(`Team member added: ${userId} -> ${incident.caseId} by user ${addedBy}`);
      await this.logIncidentAction(incident._id, 'team_added', addedBy, { 
        userId, 
        role 
      });

      return incident;
    } catch (error) {
      logger.error(`Add team member error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Remove team member from incident
   */
  async removeTeamMember(id, userId, removedBy) {
    try {
      const incident = await IncidentCase.findById(id);
      if (!incident) {
        throw new Error('Incident not found');
      }

      incident.removeTeamMember(userId);
      incident.updatedBy = removedBy;
      await incident.save();

      logger.info(`Team member removed: ${userId} -> ${incident.caseId} by user ${removedBy}`);
      await this.logIncidentAction(incident._id, 'team_removed', removedBy, { userId });

      return incident;
    } catch (error) {
      logger.error(`Remove team member error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get incident timeline
   */
  async getTimeline(id) {
    try {
      const incident = await IncidentCase.findById(id);
      if (!incident) {
        throw new Error('Incident not found');
      }

      // Get all evidence for this incident
      const evidence = await Evidence.find({ 
        incidentId: incident._id,
        isDeleted: false 
      }).populate('collectedBy', 'name email');

      // Get all custody events for this incident's evidence
      const evidenceIds = evidence.map(e => e._id);
      const custodyEvents = await ChainOfCustody.find({
        evidenceId: { $in: evidenceIds }
      })
        .sort({ timestamp: 1 })
        .populate('performedBy', 'name email')
        .populate('fromUser', 'name email')
        .populate('toUser', 'name email');

      // Get risk assessment if exists
      const riskAssessment = await RiskAssessment.findOne({ 
        incidentId: incident._id 
      });

      // Build timeline
      const timeline = [];

      // Incident creation
      timeline.push({
        type: 'incident_created',
        date: incident.createdAt,
        description: `Incident "${incident.title}" created`,
        user: incident.createdBy,
        details: { caseId: incident.caseId }
      });

      // Status changes
      if (incident.resolvedAt) {
        timeline.push({
          type: 'incident_resolved',
          date: incident.resolvedAt,
          description: 'Incident resolved',
          user: incident.resolvedBy,
          details: { notes: incident.resolutionNotes }
        });
      }

      if (incident.closedAt) {
        timeline.push({
          type: 'incident_closed',
          date: incident.closedAt,
          description: 'Incident closed',
          user: incident.closedBy,
          details: { notes: incident.closureNotes }
        });
      }

      // Evidence collected
      evidence.forEach(e => {
        timeline.push({
          type: 'evidence_collected',
          date: e.collectedAt,
          description: `Evidence "${e.name}" collected`,
          user: e.collectedBy,
          details: { 
            evidenceId: e.evidenceId,
            evidenceType: e.evidenceType,
            fileSize: e.fileSize
          }
        });
      });

      // Custody events
      custodyEvents.forEach(event => {
        timeline.push({
          type: 'custody_event',
          date: event.timestamp,
          description: `${event.actionDisplay}: ${event.reason}`,
          user: event.performedBy,
          details: {
            action: event.action,
            fromUser: event.fromUser,
            toUser: event.toUser,
            eventId: event.eventId
          }
        });
      });

      // Risk assessment
      if (riskAssessment) {
        timeline.push({
          type: 'risk_assessment',
          date: riskAssessment.assessedAt,
          description: `Risk assessment completed: ${riskAssessment.riskLevel.toUpperCase()}`,
          user: riskAssessment.assessedBy,
          details: {
            score: riskAssessment.riskScore,
            level: riskAssessment.riskLevel,
            assessmentId: riskAssessment.assessmentId
          }
        });
      }

      // Sort by date
      timeline.sort((a, b) => new Date(a.date) - new Date(b.date));

      return timeline;
    } catch (error) {
      logger.error(`Get timeline error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Delete incident
   */
  async deleteIncident(id, userId) {
    try {
      const incident = await IncidentCase.findById(id);
      if (!incident) {
        throw new Error('Incident not found');
      }

      // Check if there's evidence that would be orphaned
      const evidenceCount = await Evidence.countDocuments({ 
        incidentId: incident._id,
        isDeleted: false 
      });

      if (evidenceCount > 0) {
        throw new Error(`Cannot delete incident with ${evidenceCount} evidence items. Delete evidence first.`);
      }

      await incident.deleteOne();
      logger.info(`Incident deleted: ${incident.caseId} by user ${userId}`);
      await this.logIncidentAction(incident._id, 'deleted', userId, { caseId: incident.caseId });

      return incident;
    } catch (error) {
      logger.error(`Delete incident error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get incident statistics
   */
  async getStats(userId) {
    try {
      const [total, byStatus, bySeverity, byType, recent] = await Promise.all([
        IncidentCase.countDocuments(),
        IncidentCase.aggregate([
          { $group: { _id: '$status', count: { $sum: 1 } } }
        ]),
        IncidentCase.aggregate([
          { $group: { _id: '$severity', count: { $sum: 1 } } }
        ]),
        IncidentCase.aggregate([
          { $group: { _id: '$incidentType', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 5 }
        ]),
        IncidentCase.find()
          .sort({ createdAt: -1 })
          .limit(5)
          .populate('assignedTo', 'name email')
          .populate('createdBy', 'name email')
      ]);

      // Get open incidents count
      const openCount = await IncidentCase.countDocuments({ 
        status: { $in: ['open', 'under_investigation', 'legal_analysis', 'compliance_review'] }
      });

      return {
        total,
        open: openCount,
        byStatus: byStatus.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        bySeverity: bySeverity.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        byType: byType.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        recent
      };
    } catch (error) {
      logger.error(`Get stats error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Log incident action (internal method)
   */
  async logIncidentAction(incidentId, action, userId, metadata) {
    try {
      // This could be extended to use a proper audit log system
      logger.info(`Incident Action: ${action}`, {
        incidentId,
        userId,
        action,
        metadata,
        timestamp: new Date()
      });
    } catch (error) {
      logger.error(`Log incident action error: ${error.message}`);
    }
  }
}

module.exports = new IncidentCaseService();