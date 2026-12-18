// backend/services/caseLawService.js
const CaseLaw = require('../models/caseLawModel');
const logger = require('../config/logger');
const embeddingService = require('./embeddingService');
const retrievalService = require('./retrievalService');
const mongoose = require('mongoose');
class CaseLawService {
  /**
   * Create a new case law entry
   */
async createCase(data, userId) {
  try {
    const requiredFields = [
      'title',
      'citation',
      'court',
      'judgmentDate',
      'summary',
      'decision'
    ];

    for (const field of requiredFields) {
      if (!data[field]) {
        throw new Error(`${field} is required`);
      }
    }

    const caseId = `CASE-${Date.now()}-${Math.random()
      .toString(36)
      .substring(2, 8)}`;

    const caseLaw = new CaseLaw({
      ...data,
      caseId,
      judgmentDate: new Date(data.judgmentDate),
      createdBy: userId,
      embeddingText: this.buildEmbeddingText(data),
      isIndexed: false
    });

    // Save the case first. A vector indexing failure must not
    // prevent the case from being stored in MongoDB.
    await caseLaw.save();

    try {
      const embedding = await embeddingService.generateEmbedding(
        caseLaw.embeddingText
      );

      const vectorId = await retrievalService.indexCaseLaw(
        caseLaw,
        embedding
      );

      caseLaw.vectorId = vectorId;
      caseLaw.isIndexed = true;

      await caseLaw.save();
    } catch (embeddingError) {
      logger.warn(
        `Case saved but vector indexing failed for ${caseId}: ${embeddingError.message}`
      );
    }

    logger.info(`Case law created: ${caseId}`);

    return caseLaw;
  } catch (error) {
    logger.error(`Create case law error: ${error.message}`);
    throw error;
  }
}

  /**
   * Get case by ID
   */
async getCase(identifier) {
  try {
    const conditions = [
      { caseId: identifier }
    ];

    if (mongoose.Types.ObjectId.isValid(identifier)) {
      conditions.push({ _id: identifier });
    }

    const caseLaw = await CaseLaw.findOne({
      $or: conditions,
      isActive: true
    });

    if (!caseLaw) {
      throw new Error('Case not found');
    }

    return caseLaw;
  } catch (error) {
    logger.error(`Get case error: ${error.message}`);
    throw error;
  }
}

  /**
   * Get case by MongoDB ID
   */
  async getCaseById(id) {
    try {
      const caseLaw = await CaseLaw.findById(id);
      if (!caseLaw) {
        throw new Error('Case not found');
      }
      return caseLaw;
    } catch (error) {
      logger.error(`Get case by ID error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update a case
   */
  async updateCase(id, data, userId) {
    try {
      const caseLaw = await CaseLaw.findById(id);
      if (!caseLaw) {
        throw new Error('Case not found');
      }

      // Update fields
      const allowedFields = [
        'title', 'citation', 'court', 'bench', 'judges', 'actName', 'section',
        'rule', 'relatedActs', 'relatedSections', 'judgmentDate', 'filedDate',
        'decidedDate', 'summary', 'headnotes', 'facts', 'issues', 'arguments',
        'reasoning', 'decision', 'holding', 'ratio', 'obiter', 'fullText',
        'outcome', 'outcomeDescription', 'penalties', 'legalPrinciples',
        'keywords', 'tags', 'jurisdiction', 'subject', 'category', 'importance',
        'source'
      ];

      allowedFields.forEach(field => {
        if (data[field] !== undefined) {
          caseLaw[field] = data[field];
        }
      });

      caseLaw.updatedBy = userId;

      // Update embedding text
      caseLaw.embeddingText = this.buildEmbeddingText(caseLaw);

      // Re-index if embedding text changed
      if (data.summary || data.decision || data.keywords) {
        try {
  const embedding = await embeddingService.generateEmbedding(
  caseLaw.embeddingText
);
          caseLaw.vectorId = await retrievalService.updateCaseLaw(caseLaw, embedding);
          caseLaw.isIndexed = true;
        } catch (embedError) {
          logger.warn(`Failed to re-index case law ${caseLaw.caseId}: ${embedError.message}`);
        }
      }

      await caseLaw.save();
      logger.info(`Case law updated: ${caseLaw.caseId}`);
      return caseLaw;
    } catch (error) {
      logger.error(`Update case error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Delete a case
   */
  async deleteCase(id) {
    try {
      const caseLaw = await CaseLaw.findByIdAndDelete(id);
      if (!caseLaw) {
        throw new Error('Case not found');
      }

      // Remove from vector index
      if (caseLaw.vectorId) {
        try {
          await retrievalService.deleteCaseLaw(caseLaw.vectorId);
        } catch (err) {
          logger.warn(`Failed to delete vector for case ${caseLaw.caseId}: ${err.message}`);
        }
      }

      logger.info(`Case law deleted: ${caseLaw.caseId}`);
      return caseLaw;
    } catch (error) {
      logger.error(`Delete case error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Search cases by query
   */
async searchCases(query, options = {}) {
  try {
    const {
      limit = 20,
      page = 1,
      actName,
      section,
      court,
      category,
      importance,
      fromDate,
      toDate
    } = options;

    const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const safePage = Math.max(Number(page) || 1, 1);
    const skip = (safePage - 1) * safeLimit;

    const filter = {
      isActive: true
    };

    if (actName) {
      filter.actName = {
        $regex: this.escapeRegex(actName),
        $options: 'i'
      };
    }

    if (section) {
      filter.section = {
        $regex: this.escapeRegex(section),
        $options: 'i'
      };
    }

    if (court) {
      filter.court = {
        $regex: this.escapeRegex(court),
        $options: 'i'
      };
    }

    if (category) filter.category = category;
    if (importance) filter.importance = importance;

    if (fromDate || toDate) {
      filter.judgmentDate = {};

      if (fromDate) {
        filter.judgmentDate.$gte = new Date(fromDate);
      }

      if (toDate) {
        filter.judgmentDate.$lte = new Date(toDate);
      }
    }

    if (query && query.trim()) {
      const searchRegex = {
        $regex: this.escapeRegex(query.trim()),
        $options: 'i'
      };

      filter.$or = [
        { title: searchRegex },
        { citation: searchRegex },
        { court: searchRegex },
        { actName: searchRegex },
        { section: searchRegex },
        { summary: searchRegex },
        { facts: searchRegex },
        { decision: searchRegex },
        { legalPrinciples: searchRegex },
        { keywords: searchRegex },
        { tags: searchRegex }
      ];
    }

    const [cases, total] = await Promise.all([
      CaseLaw.find(filter)
        .sort({
          importance: 1,
          judgmentDate: -1
        })
        .skip(skip)
        .limit(safeLimit)
        .lean(),

      CaseLaw.countDocuments(filter)
    ]);

    return {
      cases,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit)
      },
      searchMethod: 'mongodb'
    };
  } catch (error) {
    logger.error(`Search cases error: ${error.message}`);
    throw error;
  }
}

  /**
   * Get cases by Act
   */
  async getByAct(actName, options = {}) {
    try {
      const { limit = 20, page = 1 } = options;
      const skip = (page - 1) * limit;

      const [cases, total] = await Promise.all([
        CaseLaw.find({ 
          actName: { $regex: actName, $options: 'i' },
          isActive: true 
        })
          .sort({ judgmentDate: -1 })
          .skip(skip)
          .limit(limit),
        CaseLaw.countDocuments({ 
          actName: { $regex: actName, $options: 'i' },
          isActive: true 
        })
      ]);

      return {
        cases,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error(`Get by Act error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get cases by Section
   */
  async getBySection(section, options = {}) {
    try {
      const { limit = 20, page = 1 } = options;
      const skip = (page - 1) * limit;

      const [cases, total] = await Promise.all([
        CaseLaw.find({ 
          section: section,
          isActive: true 
        })
          .sort({ judgmentDate: -1 })
          .skip(skip)
          .limit(limit),
        CaseLaw.countDocuments({ 
          section: section,
          isActive: true 
        })
      ]);

      return {
        cases,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error(`Get by Section error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get cases by Court
   */
  async getByCourt(court, options = {}) {
    try {
      const { limit = 20, page = 1 } = options;
      const skip = (page - 1) * limit;

      const [cases, total] = await Promise.all([
        CaseLaw.find({ 
          court: { $regex: court, $options: 'i' },
          isActive: true 
        })
          .sort({ judgmentDate: -1 })
          .skip(skip)
          .limit(limit),
        CaseLaw.countDocuments({ 
          court: { $regex: court, $options: 'i' },
          isActive: true 
        })
      ]);

      return {
        cases,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error(`Get by Court error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get recent cases
   */
  async getRecent(options = {}) {
    try {
      const { limit = 20, page = 1 } = options;
      const skip = (page - 1) * limit;

      const [cases, total] = await Promise.all([
        CaseLaw.find({ isActive: true })
          .sort({ judgmentDate: -1 })
          .skip(skip)
          .limit(limit),
        CaseLaw.countDocuments({ isActive: true })
      ]);

      return {
        cases,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error(`Get recent cases error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get cases by category
   */
  async getByCategory(category, options = {}) {
    try {
      const { limit = 20, page = 1 } = options;
      const skip = (page - 1) * limit;

      const [cases, total] = await Promise.all([
        CaseLaw.find({ 
          category,
          isActive: true 
        })
          .sort({ importance: -1, judgmentDate: -1 })
          .skip(skip)
          .limit(limit),
        CaseLaw.countDocuments({ 
          category,
          isActive: true 
        })
      ]);

      return {
        cases,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error(`Get by category error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get landmark cases
   */
  async getLandmark(options = {}) {
    try {
      const { limit = 20, page = 1 } = options;
      const skip = (page - 1) * limit;

      const [cases, total] = await Promise.all([
        CaseLaw.find({ 
          importance: 'landmark',
          isActive: true 
        })
          .sort({ judgmentDate: -1 })
          .skip(skip)
          .limit(limit),
        CaseLaw.countDocuments({ 
          importance: 'landmark',
          isActive: true 
        })
      ]);

      return {
        cases,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error(`Get landmark cases error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get cases related to a specific case
   */
  async getRelatedCases(caseId) {
    try {
      const caseLaw = await CaseLaw.findOne({ caseId });
      if (!caseLaw) {
        throw new Error('Case not found');
      }

      const relatedIds = [];
      
      // Get precedents
      if (caseLaw.precedent) {
        caseLaw.precedent.forEach(p => relatedIds.push(p.caseId));
      }
      
      // Get subsequent cases
      if (caseLaw.subsequentCases) {
        caseLaw.subsequentCases.forEach(p => relatedIds.push(p.caseId));
      }

      // Get related by Act and Section
      if (caseLaw.actName) {
        const relatedByAct = await CaseLaw.find({
          actName: caseLaw.actName,
          section: caseLaw.section,
          caseId: { $ne: caseId },
          isActive: true
        })
          .limit(10)
          .select('caseId title citation court judgmentDate');
        relatedIds.push(...relatedByAct.map(c => c.caseId));
      }

      // Fetch all related cases
      const relatedCases = await CaseLaw.find({
        caseId: { $in: relatedIds },
        isActive: true
      });

      return relatedCases;
    } catch (error) {
      logger.error(`Get related cases error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get case statistics
   */
  async getStats() {
    try {
      const [
        total,
        byCategory,
        byCourt,
        byImportance,
        byYear,
        recent
      ] = await Promise.all([
        CaseLaw.countDocuments({ isActive: true }),
        CaseLaw.aggregate([
          { $match: { isActive: true } },
          { $group: { _id: '$category', count: { $sum: 1 } } },
          { $sort: { count: -1 } }
        ]),
        CaseLaw.aggregate([
          { $match: { isActive: true } },
          { $group: { _id: '$court', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 10 }
        ]),
        CaseLaw.aggregate([
          { $match: { isActive: true } },
          { $group: { _id: '$importance', count: { $sum: 1 } } }
        ]),
        CaseLaw.aggregate([
          { $match: { isActive: true } },
          { $group: { 
            _id: { $year: '$judgmentDate' }, 
            count: { $sum: 1 } 
          } },
          { $sort: { _id: -1 } },
          { $limit: 10 }
        ]),
        CaseLaw.find({ isActive: true })
          .sort({ judgmentDate: -1 })
          .limit(5)
          .select('caseId title citation court judgmentDate')
      ]);

      return {
        total,
        byCategory,
        byCourt,
        byImportance,
        byYear,
        recent
      };
    } catch (error) {
      logger.error(`Get stats error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Build embedding text for a case
   */
  buildEmbeddingText(data) {
    const parts = [
      data.title,
      data.summary,
      data.facts,
      data.decision,
      data.holding,
      ...(data.keywords || []),
      ...(data.legalPrinciples || []),
      data.actName,
      data.section,
      data.court
    ];
    return parts.filter(Boolean).join(' ');
  }
  escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
}

module.exports = new CaseLawService();