// backend/services/complianceService.js
const ComplianceChecklist = require('../models/complianceModel');
const complianceTemplates = require('../templates/complianceTemplates');
const documentService = require('./documentService');
const logger = require('../config/logger');

class ComplianceService {
  /**
   * Generate a compliance checklist for an organization
   */
  async generateChecklist(userId, data) {
    try {
      const {
        organizationType,
        organizationName,
        industry,
        employeeCount,
        customItems = []
      } = data;

      // Get template for organization type
      const template = complianceTemplates[organizationType];
      if (!template) {
        throw new Error(`No template found for organization type: ${organizationType}`);
      }

      // Build checklist items from template
      const items = [...template.items];

      // Add custom items
      if (customItems && customItems.length > 0) {
        for (const customItem of customItems) {
          const newItem = {
            itemId: `CUSTOM-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
            category: customItem.category || 'other',
            description: customItem.description,
            legalReference: customItem.legalReference || {},
            priority: customItem.priority || 'medium',
            status: 'pending',
            evidenceRequired: customItem.evidenceRequired || false
          };
          items.push(newItem);
        }
      }

      // Calculate metadata
      const metadata = {
        totalItems: items.length,
        completedItems: 0,
        inProgressItems: 0,
        pendingItems: items.length,
        notApplicableItems: 0,
        completionPercentage: 0
      };

      // Create checklist
      const checklist = new ComplianceChecklist({
        userId,
        title: template.title,
        organizationType,
        organizationName,
        industry,
        employeeCount: employeeCount || 0,
        complianceAreas: template.areas || [],
        items,
        metadata,
        status: 'active'
      });

      await checklist.save();
      logger.info(`Compliance checklist generated for user ${userId}: ${checklist._id}`);
      
      return checklist;
    } catch (error) {
      logger.error(`Generate checklist error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get user's checklists
   */
  async getUserChecklists(userId, options = {}) {
    try {
      const {
        limit = 20,
        page = 1,
        status,
        organizationType,
        searchQuery
      } = options;

      const query = { userId };
      
      if (status) query.status = status;
      if (organizationType) query.organizationType = organizationType;
      
      if (searchQuery) {
        query.$or = [
          { title: { $regex: searchQuery, $options: 'i' } },
          { organizationName: { $regex: searchQuery, $options: 'i' } }
        ];
      }

      const skip = (page - 1) * limit;

      const [checklists, total] = await Promise.all([
        ComplianceChecklist.find(query)
          .sort({ updatedAt: -1 })
          .skip(skip)
          .limit(limit)
          .select('title organizationType organizationName status metadata createdAt updatedAt'),
        ComplianceChecklist.countDocuments(query)
      ]);

      return {
        checklists,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error(`Get user checklists error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get a single checklist by ID
   */
  async getChecklist(userId, checklistId) {
    try {
      const checklist = await ComplianceChecklist.findOne({ _id: checklistId, userId });
      if (!checklist) {
        throw new Error('Checklist not found');
      }
      return checklist;
    } catch (error) {
      logger.error(`Get checklist error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update checklist item status
   */
  async updateItemStatus(userId, checklistId, itemId, status, notes) {
    try {
      const checklist = await ComplianceChecklist.findOne({ _id: checklistId, userId });
      if (!checklist) {
        throw new Error('Checklist not found');
      }

      const item = checklist.items.find(i => i.itemId === itemId);
      if (!item) {
        throw new Error('Item not found');
      }

      item.status = status;
      if (notes) item.notes = notes;
      
      if (status === 'completed') {
        item.completedAt = new Date();
      }

      // Update metadata
      const summary = checklist.summary;
      checklist.metadata = {
        totalItems: summary.total,
        completedItems: summary.completed,
        inProgressItems: summary.inProgress,
        pendingItems: summary.pending,
        notApplicableItems: summary.notApplicable,
        completionPercentage: checklist.completionPercentage
      };

      await checklist.save();
      return checklist;
    } catch (error) {
      logger.error(`Update item status error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Add item to checklist
   */
  async addItem(userId, checklistId, itemData) {
    try {
      const checklist = await ComplianceChecklist.findOne({ _id: checklistId, userId });
      if (!checklist) {
        throw new Error('Checklist not found');
      }

      const newItem = {
        itemId: `CUSTOM-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        ...itemData,
        status: 'pending'
      };

      checklist.addItem(newItem);
      await checklist.save();
      
      return checklist;
    } catch (error) {
      logger.error(`Add item error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Remove item from checklist
   */
  async removeItem(userId, checklistId, itemId) {
    try {
      const checklist = await ComplianceChecklist.findOne({ _id: checklistId, userId });
      if (!checklist) {
        throw new Error('Checklist not found');
      }

      checklist.removeItem(itemId);
      await checklist.save();
      
      return checklist;
    } catch (error) {
      logger.error(`Remove item error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Export checklist as report
   */
  async exportChecklist(userId, checklistId, format = 'json') {
    try {
      const checklist = await ComplianceChecklist.findOne({ _id: checklistId, userId });
      if (!checklist) {
        throw new Error('Checklist not found');
      }

      if (format === 'json') {
        return {
          filename: `compliance_checklist_${checklist._id}.json`,
          content: JSON.stringify(checklist.toObject(), null, 2)
        };
      }

      // Generate markdown report
      let markdown = `# ${checklist.title}\n\n`;
      markdown += `**Organization:** ${checklist.organizationName}\n`;
      markdown += `**Type:** ${checklist.organizationType}\n`;
      markdown += `**Industry:** ${checklist.industry}\n`;
      markdown += `**Status:** ${checklist.status}\n`;
      markdown += `**Completion:** ${checklist.completionPercentage}%\n\n`;
      markdown += `---\n\n`;
      markdown += `## Compliance Items\n\n`;

      const categories = {};
      for (const item of checklist.items) {
        if (!categories[item.category]) {
          categories[item.category] = [];
        }
        categories[item.category].push(item);
      }

      for (const [category, items] of Object.entries(categories)) {
        markdown += `### ${category.replace('-', ' ').toUpperCase()}\n\n`;
        markdown += `| Item | Description | Priority | Status | Reference |\n`;
        markdown += `|------|-------------|----------|--------|-----------|\n`;
        
        for (const item of items) {
          const ref = item.legalReference?.actName || 'N/A';
          const section = item.legalReference?.section || '';
          const statusEmoji = {
            'completed': '✅',
            'in-progress': '🔄',
            'pending': '⏳',
            'not-applicable': '➖'
          }[item.status] || '⏳';
          
          markdown += `| ${item.itemId} | ${item.description.substring(0, 50)}... | ${item.priority} | ${statusEmoji} ${item.status} | ${ref} ${section} |\n`;
        }
        markdown += `\n`;
      }

      markdown += `---\n\n`;
      markdown += `*Generated on: ${new Date().toLocaleString()}*\n`;

      return {
        filename: `compliance_checklist_${checklist._id}.md`,
        content: markdown
      };
    } catch (error) {
      logger.error(`Export checklist error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Delete a checklist
   */
  async deleteChecklist(userId, checklistId) {
    try {
      const result = await ComplianceChecklist.findOneAndDelete({ _id: checklistId, userId });
      if (!result) {
        throw new Error('Checklist not found');
      }
      logger.info(`Compliance checklist deleted: ${checklistId}`);
      return result;
    } catch (error) {
      logger.error(`Delete checklist error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get organization types
   */
  getOrganizationTypes() {
    return [
      'company',
      'educational-institution',
      'small-business',
      'startup',
      'government-office',
      'hospital',
      'bank',
      'ngo',
      'e-commerce',
      'cloud-provider'
    ];
  }
}

module.exports = new ComplianceService();