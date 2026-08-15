// backend/services/riskAssessmentService.js
const RiskAssessment = require('../models/riskAssessmentModel');
const IncidentCase = require('../models/incidentCaseModel');
const Evidence = require('../models/evidenceModel');
const Document = require('../models/documentModel');
const logger = require('../config/logger');

class RiskAssessmentService {
  /**
   * Create a risk assessment for an incident
   */
  async createRiskAssessment(incidentId, data, userId) {
    try {
      const {
        title,
        description,
        likelihood,
        impact,
        riskFactors,
        affectedAssets,
        existingControls,
        recommendations
      } = data;

      // Validate incident exists
      const incident = await IncidentCase.findById(incidentId);
      if (!incident) {
        throw new Error('Incident not found');
      }

      // Validate required fields
      if (!title) throw new Error('Title is required');
      if (!likelihood || likelihood < 1 || likelihood > 5) {
        throw new Error('Likelihood must be between 1 and 5');
      }
      if (!impact || impact < 1 || impact > 5) {
        throw new Error('Impact must be between 1 and 5');
      }

      // Check for existing assessment
      const existing = await RiskAssessment.findOne({ incidentId });
      if (existing) {
        throw new Error('Risk assessment already exists for this incident');
      }

      // Calculate risk score
      const riskScore = likelihood * impact;
      let riskLevel;
      if (riskScore >= 20) riskLevel = 'critical';
      else if (riskScore >= 15) riskLevel = 'high';
      else if (riskScore >= 9) riskLevel = 'medium';
      else riskLevel = 'low';

      // Generate assessment ID
      const assessmentId = `RA-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

      const assessment = new RiskAssessment({
        assessmentId,
        incidentId,
        title,
        description,
        likelihood,
        impact,
        riskScore,
        riskLevel,
        riskFactors: riskFactors || [],
        affectedAssets: affectedAssets || [],
        existingControls: existingControls || [],
        recommendations: recommendations || [],
        assessedBy: userId,
        assessedAt: new Date(),
        createdBy: userId,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      await assessment.save();
      logger.info(`Risk assessment created: ${assessmentId} for incident ${incidentId}`);

      return assessment;
    } catch (error) {
      logger.error(`Create risk assessment error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get risk assessment by incident
   */
  async getAssessmentByIncident(incidentId) {
    try {
      const assessment = await RiskAssessment.findOne({ incidentId })
        .populate('assessedBy', 'name email')
        .populate('reviewedBy', 'name email')
        .populate('approvedBy', 'name email');

      if (!assessment) {
        return null;
      }

      // Get incident details for context
      const incident = await IncidentCase.findById(incidentId)
        .select('caseId title severity status incidentType');

      return {
        assessment,
        incident
      };
    } catch (error) {
      logger.error(`Get assessment by incident error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get risk assessment by ID
   */
  async getAssessment(id) {
    try {
      const assessment = await RiskAssessment.findById(id)
        .populate('assessedBy', 'name email')
        .populate('reviewedBy', 'name email')
        .populate('approvedBy', 'name email');

      if (!assessment) {
        throw new Error('Risk assessment not found');
      }

      return assessment;
    } catch (error) {
      logger.error(`Get assessment error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update risk assessment
   */
  async updateAssessment(id, data, userId) {
    try {
      const assessment = await RiskAssessment.findById(id);
      if (!assessment) {
        throw new Error('Risk assessment not found');
      }

      if (assessment.status === 'approved') {
        throw new Error('Cannot update an approved assessment');
      }

      const allowedFields = [
        'title', 'description', 'likelihood', 'impact',
        'riskFactors', 'affectedAssets', 'existingControls',
        'recommendations'
      ];

      let updated = false;
      allowedFields.forEach(field => {
        if (data[field] !== undefined) {
          assessment[field] = data[field];
          updated = true;
        }
      });

      if (updated) {
        // Recalculate risk score
        assessment.riskScore = assessment.likelihood * assessment.impact;
        if (assessment.riskScore >= 20) assessment.riskLevel = 'critical';
        else if (assessment.riskScore >= 15) assessment.riskLevel = 'high';
        else if (assessment.riskScore >= 9) assessment.riskLevel = 'medium';
        else assessment.riskLevel = 'low';

        assessment.updatedAt = new Date();
        assessment.updatedBy = userId;
        await assessment.save();

        logger.info(`Risk assessment updated: ${assessment.assessmentId} by user ${userId}`);
      }

      return assessment;
    } catch (error) {
      logger.error(`Update assessment error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Review risk assessment
   */
  async reviewAssessment(id, userId, notes) {
    try {
      const assessment = await RiskAssessment.findById(id);
      if (!assessment) {
        throw new Error('Risk assessment not found');
      }

      if (assessment.status === 'approved') {
        throw new Error('Assessment is already approved');
      }

      assessment.status = 'review';
      assessment.reviewedBy = userId;
      assessment.reviewedAt = new Date();
      assessment.reviewNotes = notes || assessment.reviewNotes;
      assessment.updatedAt = new Date();
      assessment.updatedBy = userId;
      await assessment.save();

      logger.info(`Risk assessment reviewed: ${assessment.assessmentId} by user ${userId}`);

      return assessment;
    } catch (error) {
      logger.error(`Review assessment error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Approve risk assessment
   */
  async approveAssessment(id, userId, notes) {
    try {
      const assessment = await RiskAssessment.findById(id);
      if (!assessment) {
        throw new Error('Risk assessment not found');
      }

      assessment.approve(userId, notes);
      await assessment.save();

      logger.info(`Risk assessment approved: ${assessment.assessmentId} by user ${userId}`);

      return assessment;
    } catch (error) {
      logger.error(`Approve assessment error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Archive risk assessment
   */
  async archiveAssessment(id, userId) {
    try {
      const assessment = await RiskAssessment.findById(id);
      if (!assessment) {
        throw new Error('Risk assessment not found');
      }

      assessment.archive(userId);
      await assessment.save();

      logger.info(`Risk assessment archived: ${assessment.assessmentId} by user ${userId}`);

      return assessment;
    } catch (error) {
      logger.error(`Archive assessment error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Delete risk assessment
   */
  async deleteAssessment(id) {
    try {
      const assessment = await RiskAssessment.findById(id);
      if (!assessment) {
        throw new Error('Risk assessment not found');
      }

      if (assessment.status === 'approved') {
        throw new Error('Cannot delete an approved assessment');
      }

      await assessment.deleteOne();
      logger.info(`Risk assessment deleted: ${assessment.assessmentId}`);

      return assessment;
    } catch (error) {
      logger.error(`Delete assessment error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get risk assessment statistics
   */
  async getStats() {
    try {
      const stats = await RiskAssessment.getStats();
      const total = await RiskAssessment.countDocuments();
      const byStatus = await RiskAssessment.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]);

      return {
        total,
        averageScore: stats[0]?.averageScore || 0,
        maxScore: stats[0]?.maxScore || 0,
        minScore: stats[0]?.minScore || 0,
        levelBreakdown: stats[0]?.levelBreakdown || {},
        statusBreakdown: byStatus.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {})
      };
    } catch (error) {
      logger.error(`Get stats error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Generate risk assessment recommendations based on controls
   */
  async generateRecommendations(incidentId) {
    try {
      const incident = await IncidentCase.findById(incidentId);
      if (!incident) {
        throw new Error('Incident not found');
      }

      const recommendations = [];

      // Base recommendations based on incident type
      const typeRecs = {
        unauthorized_access: [
          'Implement multi-factor authentication for all systems',
          'Review and update access control policies',
          'Conduct user access review and clean-up'
        ],
        data_breach: [
          'Implement data encryption at rest and in transit',
          'Review data retention and deletion policies',
          'Conduct data mapping and classification exercise'
        ],
        ransomware: [
          'Implement regular offline backups',
          'Review and update patch management policy',
          'Deploy endpoint detection and response (EDR)'
        ]
      };

      const recs = typeRecs[incident.incidentType] || [
        'Conduct security awareness training',
        'Review and update incident response plan',
        'Implement security monitoring and logging'
      ];

      recs.forEach((title, index) => {
        recommendations.push({
          id: `REC-${Date.now()}-${index + 1}`,
          title,
          description: `Recommended based on ${incident.incidentType} incident`,
          priority: index < 2 ? 'high' : 'medium',
          category: 'technical',
          effort: 'medium',
          status: 'pending'
        });
      });

      return recommendations;
    } catch (error) {
      logger.error(`Generate recommendations error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Calculate risk for an incident based on severity and evidence
   */
  async calculateIncidentRisk(incidentId) {
    try {
      const incident = await IncidentCase.findById(incidentId);
      if (!incident) {
        throw new Error('Incident not found');
      }

      // Base likelihood on incident type
      const likelihoodMap = {
        critical: 5,
        high: 4,
        medium: 3,
        low: 2
      };
      const likelihood = likelihoodMap[incident.severity] || 3;

      // Calculate impact based on affected systems and data
      const impact = incident.affectedSystems?.length > 0
        ? Math.min(4 + Math.floor(incident.affectedSystems.length / 2), 5)
        : 3;

      const riskScore = likelihood * impact;
      let riskLevel;
      if (riskScore >= 20) riskLevel = 'critical';
      else if (riskScore >= 15) riskLevel = 'high';
      else if (riskScore >= 9) riskLevel = 'medium';
      else riskLevel = 'low';

      return {
        likelihood,
        impact,
        riskScore,
        riskLevel,
        riskLevelDescription: this.getRiskLevelDescription(riskLevel)
      };
    } catch (error) {
      logger.error(`Calculate incident risk error: ${error.message}`);
      throw error;
    }
  }

  getRiskLevelDescription(level) {
    const descriptions = {
      critical: 'Critical - Immediate action required. Significant legal and financial impact expected.',
      high: 'High - Priority action required. Major legal and financial impact expected.',
      medium: 'Medium - Action required. Moderate legal and financial impact expected.',
      low: 'Low - Monitor and review. Minimal legal and financial impact expected.'
    };
    return descriptions[level] || 'Unknown';
  }
}

module.exports = new RiskAssessmentService();