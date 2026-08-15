// backend/services/chainOfCustodyService.js
const ChainOfCustody = require('../models/chainOfCustodyModel');
const Evidence = require('../models/evidenceModel');
const logger = require('../config/logger');

class ChainOfCustodyService {
  /**
   * Get custody history for evidence
   */
  async getCustodyHistory(evidenceId, options = {}) {
    try {
      const { limit = 50, page = 1 } = options;

      const evidence = await Evidence.findById(evidenceId);
      if (!evidence || evidence.isDeleted) {
        throw new Error('Evidence not found');
      }

      const result = await ChainOfCustody.findByEvidence(evidenceId, { limit, page });

      return {
        evidence: {
          evidenceId: evidence.evidenceId,
          name: evidence.name,
          currentCustodian: evidence.currentCustodian,
          status: evidence.status
        },
        custodyEvents: result,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit)
        }
      };
    } catch (error) {
      logger.error(`Get custody history error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get full custody timeline for evidence
   */
  async getCustodyTimeline(evidenceId) {
    try {
      const evidence = await Evidence.findById(evidenceId);
      if (!evidence || evidence.isDeleted) {
        throw new Error('Evidence not found');
      }

      const timeline = await ChainOfCustody.getTimeline(evidenceId);

      return {
        evidence: {
          evidenceId: evidence.evidenceId,
          name: evidence.name,
          sha256: evidence.sha256,
          status: evidence.status,
          currentCustodian: evidence.currentCustodian
        },
        timeline
      };
    } catch (error) {
      logger.error(`Get custody timeline error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get custody statistics for evidence
   */
  async getCustodyStats(evidenceId) {
    try {
      const evidence = await Evidence.findById(evidenceId);
      if (!evidence || evidence.isDeleted) {
        throw new Error('Evidence not found');
      }

      const stats = await ChainOfCustody.getStats(evidenceId);
      const latest = await ChainOfCustody.getLatest(evidenceId);

      return {
        evidence: {
          evidenceId: evidence.evidenceId,
          name: evidence.name,
          status: evidence.status,
          currentCustodian: evidence.currentCustodian
        },
        stats: stats[0] || { totalEvents: 0 },
        latestEvent: latest
      };
    } catch (error) {
      logger.error(`Get custody stats error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get custody chain completeness check
   */
  async verifyCustodyChain(evidenceId) {
    try {
      const evidence = await Evidence.findById(evidenceId);
      if (!evidence || evidence.isDeleted) {
        throw new Error('Evidence not found');
      }

      const events = await ChainOfCustody.find({ evidenceId })
        .sort({ timestamp: 1 });

      if (events.length === 0) {
        return {
          isComplete: false,
          issues: ['No custody events found'],
          events: []
        };
      }

      const issues = [];

      // Check: First event should be 'collected' or 'uploaded'
      const firstEvent = events[0];
      if (!['collected', 'uploaded'].includes(firstEvent.action)) {
        issues.push(`First event should be 'collected' or 'uploaded', but got '${firstEvent.action}'`);
      }

      // Check: Every transfer should have fromUser and toUser
      const transfers = events.filter(e => e.action === 'transferred');
      transfers.forEach(transfer => {
        if (!transfer.fromUser) {
          issues.push(`Transfer event ${transfer.eventId} missing fromUser`);
        }
        if (!transfer.toUser) {
          issues.push(`Transfer event ${transfer.eventId} missing toUser`);
        }
      });

      // Check: Verify events should have performedBy
      const verifications = events.filter(e => e.action === 'verified');
      verifications.forEach(verify => {
        if (!verify.performedBy) {
          issues.push(`Verification event ${verify.eventId} missing performedBy`);
        }
      });

      // Check: Timeline continuity
      let lastCustodian = null;
      for (const event of events) {
        if (event.action === 'transferred') {
          if (lastCustodian && event.fromUser && event.fromUser.toString() !== lastCustodian.toString()) {
            issues.push(`Custody chain break: Event ${event.eventId} - fromUser doesn't match previous custodian`);
          }
          if (event.toUser) {
            lastCustodian = event.toUser;
          }
        } else if (['collected', 'uploaded'].includes(event.action)) {
          lastCustodian = event.performedBy;
        }
      }

      return {
        evidence: {
          evidenceId: evidence.evidenceId,
          name: evidence.name,
          status: evidence.status
        },
        isComplete: issues.length === 0,
        issues,
        totalEvents: events.length,
        firstEvent: events[0],
        lastEvent: events[events.length - 1]
      };
    } catch (error) {
      logger.error(`Verify custody chain error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get all evidence with custody issues
   */
  async findCustodyIssues() {
    try {
      // Find all evidence with custody events
      const allEvidence = await Evidence.find({ isDeleted: false });
      const results = [];

      for (const evidence of allEvidence) {
        const verification = await this.verifyCustodyChain(evidence._id);
        if (!verification.isComplete) {
          results.push({
            evidenceId: evidence.evidenceId,
            name: evidence.name,
            issues: verification.issues,
            totalEvents: verification.totalEvents
          });
        }
      }

      return results;
    } catch (error) {
      logger.error(`Find custody issues error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Export custody chain as report
   */
  async exportCustodyChain(evidenceId, format = 'json') {
    try {
      const timeline = await this.getCustodyTimeline(evidenceId);

      if (format === 'json') {
        return {
          filename: `custody_chain_${timeline.evidence.evidenceId}.json`,
          content: JSON.stringify(timeline, null, 2)
        };
      }

      // Generate markdown report
      let markdown = `# Chain of Custody Report\n\n`;
      markdown += `## Evidence Information\n\n`;
      markdown += `| Field | Value |\n`;
      markdown += `|-------|-------|\n`;
      markdown += `| Evidence ID | ${timeline.evidence.evidenceId} |\n`;
      markdown += `| Name | ${timeline.evidence.name} |\n`;
      markdown += `| SHA-256 | ${timeline.evidence.sha256} |\n`;
      markdown += `| Status | ${timeline.evidence.status} |\n`;
      markdown += `| Current Custodian | ${timeline.evidence.currentCustodian || 'None'} |\n\n`;
      
      markdown += `## Custody Timeline\n\n`;
      markdown += `| Date/Time | Action | Performed By | From | To | Reason |\n`;
      markdown += `|-----------|--------|--------------|------|----|--------|\n`;

      for (const event of timeline.timeline) {
        const fromUser = event.fromUser ? event.fromUser.name : '-';
        const toUser = event.toUser ? event.toUser.name : '-';
        const performedBy = event.performedBy ? event.performedBy.name : 'Unknown';
        markdown += `| ${event.timestamp.toLocaleString()} | ${event.actionDisplay} | ${performedBy} | ${fromUser} | ${toUser} | ${event.reason} |\n`;
      }

      markdown += `\n## Verification\n\n`;
      markdown += `*Report generated on: ${new Date().toLocaleString()}*\n`;
      markdown += `*Chain integrity: ${timeline.timeline.length > 0 ? 'Verified' : 'No events'}*\n`;

      return {
        filename: `custody_chain_${timeline.evidence.evidenceId}.md`,
        content: markdown
      };
    } catch (error) {
      logger.error(`Export custody chain error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Create a view event (for audit purposes)
   */
  async createViewEvent(evidenceId, userId, reason) {
    try {
      const evidence = await Evidence.findById(evidenceId);
      if (!evidence || evidence.isDeleted) {
        throw new Error('Evidence not found');
      }

      const custodyEvent = await ChainOfCustody.create({
        eventId: `CUST-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
        evidenceId: evidence._id,
        action: 'viewed',
        performedBy: userId,
        timestamp: new Date(),
        reason: reason || 'Evidence viewed',
        notes: `Viewed by user ${userId}`,
        createdBy: userId
      });

      logger.info(`View event created for evidence ${evidence.evidenceId} by user ${userId}`);

      return custodyEvent;
    } catch (error) {
      logger.error(`Create view event error: ${error.message}`);
      throw error;
    }
  }
}

module.exports = new ChainOfCustodyService();