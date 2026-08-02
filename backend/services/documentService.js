// backend/services/documentService.js
const Document = require('../models/documentModel');
const logger = require('../config/logger');

class DocumentService {
  /**
   * Create a single document
   */
  async createDocument(data) {
    try {
      const doc = new Document(data);
      await doc.save();
      logger.info(`Document created: ${doc.documentId}`);
      return doc;
    } catch (error) {
      if (error.code === 11000) {
        logger.warn(`Duplicate document: ${data.documentId}`);
        return null;
      }
      throw error;
    }
  }

  /**
   * Bulk create documents
   */
  async bulkCreateDocuments(documents) {
    const results = {
      inserted: 0,
      skipped: 0,
      errors: 0
    };

    for (const docData of documents) {
      try {
        const doc = await this.createDocument(docData);
        if (doc) {
          results.inserted++;
        } else {
          results.skipped++;
        }
      } catch (error) {
        logger.error(`Error creating document ${docData.documentId}: ${error.message}`);
        results.errors++;
      }
    }

    logger.info(`Bulk create completed: ${results.inserted} inserted, ${results.skipped} skipped, ${results.errors} errors`);
    return results;
  }

  /**
   * Get document by ID
   */
  async getDocumentById(id) {
    return Document.findById(id);
  }

  /**
   * Get document by documentId
   */
  async getDocumentByDocumentId(documentId) {
    return Document.findOne({ documentId, isActive: true });
  }

  /**
   * Update document vectorId
   */
  async updateVectorId(documentId, vectorId) {
    return Document.findOneAndUpdate(
      { documentId },
      { vectorId, isIndexed: true, processedAt: new Date() },
      { new: true }
    );
  }

  /**
   * Get unindexed documents
   */
  async getUnindexedDocuments(limit = 1000) {
    return Document.find({
      isIndexed: false,
      isActive: true
    }).limit(limit);
  }

  /**
   * Get documents by IDs
   */
  async getDocumentsByIds(documentIds) {
    return Document.find({
      documentId: { $in: documentIds },
      isActive: true
    });
  }

  /**
   * Search documents by query
   */
  async searchDocuments(query, options = {}) {
    const {
      page = 1,
      limit = 20,
      documentType,
      actName,
      section,
      keyword
    } = options;

    const filter = { isActive: true };

    if (documentType) {
      filter.documentType = documentType;
    }

    if (actName) {
      filter.actName = { $regex: actName, $options: 'i' };
    }

    if (section) {
      filter.section = section;
    }

    if (keyword) {
      filter.$or = [
        { keywords: { $in: [keyword] } },
        { title: { $regex: keyword, $options: 'i' } },
        { content: { $regex: keyword, $options: 'i' } },
        { summary: { $regex: keyword, $options: 'i' } }
      ];
    }

    if (query) {
      filter.$or = filter.$or || [];
      filter.$or.push(
        { documentName: { $regex: query, $options: 'i' } },
        { actName: { $regex: query, $options: 'i' } },
        { title: { $regex: query, $options: 'i' } },
        { content: { $regex: query, $options: 'i' } },
        { summary: { $regex: query, $options: 'i' } }
      );
    }

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Document.find(filter)
        .skip(skip)
        .limit(limit)
        .sort({ documentName: 1, section: 1 }),
      Document.countDocuments(filter)
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  /**
   * Get document statistics
   */
  async getStatistics() {
    const [
      total,
      indexed,
      byType,
      byAct
    ] = await Promise.all([
      Document.countDocuments({ isActive: true }),
      Document.countDocuments({ isActive: true, isIndexed: true }),
      Document.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$documentType', count: { $sum: 1 } } }
      ]),
      Document.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$actName', count: { $sum: 1 } } }
      ])
    ]);

    return {
      total,
      indexed,
      unindexed: total - indexed,
      byType: byType.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      byAct: byAct.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {})
    };
  }

  /**
   * Delete document
   */
  async deleteDocument(documentId) {
    return Document.findOneAndDelete({ documentId });
  }

  /**
   * Delete all documents (soft delete)
   */
  async deleteAllDocuments() {
    return Document.updateMany(
      {},
      { isActive: false }
    );
  }

  /**
   * Get all document types
   */
  async getDocumentTypes() {
    const types = await Document.distinct('documentType', { isActive: true });
    return types.sort();
  }

  /**
   * Get all acts
   */
  async getActs() {
    const acts = await Document.distinct('actName', { isActive: true, actName: { $ne: null } });
    return acts.sort();
  }

  /**
   * Get sections by act
   */
  async getSectionsByAct(actName) {
    const sections = await Document.find(
      { actName, isActive: true },
      { section: 1, title: 1, _id: 0 }
    ).sort({ section: 1 });
    return sections;
  }
}

module.exports = new DocumentService();