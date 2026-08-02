    // backend/services/policyService.js
const Policy = require('../models/policyModel');
const policyTemplates = require('../templates/policyTemplates');
const logger = require('../config/logger');

class PolicyService {
  /**
   * Get available policy templates
   */
  getPolicyTemplates() {
    const templates = Object.entries(policyTemplates).map(([key, value]) => ({
      type: key,
      title: value.title,
      description: value.description,
      sectionsCount: value.sections.length
    }));
    return templates;
  }

  /**
   * Get a specific policy template
   */
  getPolicyTemplate(type) {
    const template = policyTemplates[type];
    if (!template) {
      throw new Error(`Template not found for type: ${type}`);
    }
    return template;
  }

  /**
   * Generate a policy from template
   */
  async generatePolicy(userId, type, organizationName, customSections = []) {
    try {
      const template = this.getPolicyTemplate(type);
      
      // Build sections from template
      const sections = template.sections.map(s => ({
        title: s.title,
        content: s.content.replace(/\[Organization Name\]/g, organizationName),
        legalReferences: s.legalReferences || []
      }));

      // Add custom sections
      for (const custom of customSections) {
        sections.push({
          title: custom.title,
          content: custom.content,
          legalReferences: custom.legalReferences || []
        });
      }

      // Create policy
      const policy = new Policy({
        userId,
        title: template.title,
        type,
        organizationName,
        sections,
        status: 'draft',
        metadata: {
          effectiveDate: new Date(),
          reviewDate: new Date(),
          tags: [type, organizationName]
        }
      });

      await policy.save();
      logger.info(`Policy generated for user ${userId}: ${policy._id}`);
      
      return policy;
    } catch (error) {
      logger.error(`Generate policy error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get user's policies
   */
  async getUserPolicies(userId, options = {}) {
    try {
      const {
        limit = 20,
        page = 1,
        status,
        type,
        searchQuery
      } = options;

      const query = { userId };
      
      if (status) query.status = status;
      if (type) query.type = type;
      
      if (searchQuery) {
        query.$or = [
          { title: { $regex: searchQuery, $options: 'i' } },
          { organizationName: { $regex: searchQuery, $options: 'i' } }
        ];
      }

      const skip = (page - 1) * limit;

      const [policies, total] = await Promise.all([
        Policy.find(query)
          .sort({ updatedAt: -1 })
          .skip(skip)
          .limit(limit)
          .select('title type status version sections metadata createdAt updatedAt'),
        Policy.countDocuments(query)
      ]);

      return {
        policies,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error(`Get user policies error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get a single policy by ID
   */
  async getPolicy(userId, policyId) {
    try {
      const policy = await Policy.findOne({ _id: policyId, userId });
      if (!policy) {
        throw new Error('Policy not found');
      }
      return policy;
    } catch (error) {
      logger.error(`Get policy error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update policy
   */
  async updatePolicy(userId, policyId, data) {
    try {
      const policy = await Policy.findOne({ _id: policyId, userId });
      if (!policy) {
        throw new Error('Policy not found');
      }

      if (data.title) policy.title = data.title;
      if (data.status) policy.status = data.status;
      if (data.metadata) Object.assign(policy.metadata, data.metadata);
      
      policy.updatedAt = new Date();
      await policy.save();
      
      return policy;
    } catch (error) {
      logger.error(`Update policy error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update policy section
   */
  async updateSection(userId, policyId, sectionIndex, sectionData) {
    try {
      const policy = await Policy.findOne({ _id: policyId, userId });
      if (!policy) {
        throw new Error('Policy not found');
      }

      policy.updateSection(sectionIndex, sectionData);
      await policy.save();
      
      return policy;
    } catch (error) {
      logger.error(`Update section error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Add section to policy
   */
  async addSection(userId, policyId, sectionData) {
    try {
      const policy = await Policy.findOne({ _id: policyId, userId });
      if (!policy) {
        throw new Error('Policy not found');
      }

      policy.addSection(
        sectionData.title,
        sectionData.content,
        sectionData.legalReferences || []
      );
      await policy.save();
      
      return policy;
    } catch (error) {
      logger.error(`Add section error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Remove section from policy
   */
  async removeSection(userId, policyId, sectionIndex) {
    try {
      const policy = await Policy.findOne({ _id: policyId, userId });
      if (!policy) {
        throw new Error('Policy not found');
      }

      policy.removeSection(sectionIndex);
      await policy.save();
      
      return policy;
    } catch (error) {
      logger.error(`Remove section error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Delete policy
   */
  async deletePolicy(userId, policyId) {
    try {
      const result = await Policy.findOneAndDelete({ _id: policyId, userId });
      if (!result) {
        throw new Error('Policy not found');
      }
      logger.info(`Policy deleted: ${policyId}`);
      return result;
    } catch (error) {
      logger.error(`Delete policy error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Export policy
   */
  async exportPolicy(userId, policyId, format = 'markdown') {
    try {
      const policy = await Policy.findOne({ _id: policyId, userId });
      if (!policy) {
        throw new Error('Policy not found');
      }

      if (format === 'json') {
        return {
          filename: `policy_${policy._id}.json`,
          content: JSON.stringify(policy.toObject(), null, 2)
        };
      }

      // Generate markdown
      let markdown = `# ${policy.title}\n\n`;
      markdown += `**Organization:** ${policy.organizationName}\n`;
      markdown += `**Version:** ${policy.version}\n`;
      markdown += `**Status:** ${policy.status}\n`;
      markdown += `**Effective Date:** ${policy.metadata.effectiveDate ? new Date(policy.metadata.effectiveDate).toLocaleDateString() : 'N/A'}\n\n`;
      markdown += `---\n\n`;

      for (let i = 0; i < policy.sections.length; i++) {
        const section = policy.sections[i];
        markdown += `## ${i + 1}. ${section.title}\n\n`;
        markdown += `${section.content}\n\n`;
        
        if (section.legalReferences && section.legalReferences.length > 0) {
          markdown += `**Legal References:**\n\n`;
          for (const ref of section.legalReferences) {
            markdown += `- **${ref.actName}**`;
            if (ref.section) markdown += `, Section ${ref.section}`;
            if (ref.rule) markdown += `, Rule ${ref.rule}`;
            if (ref.description) markdown += ` - ${ref.description}`;
            markdown += `\n`;
          }
          markdown += `\n`;
        }
      }

      markdown += `---\n\n`;
      markdown += `*Generated on: ${new Date().toLocaleString()}*\n`;

      return {
        filename: `policy_${policy._id}.md`,
        content: markdown
      };
    } catch (error) {
      logger.error(`Export policy error: ${error.message}`);
      throw error;
    }
  }
}

module.exports = new PolicyService();