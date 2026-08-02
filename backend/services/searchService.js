// backend/services/searchService.js
const documentService = require('./documentService');
const embeddingService = require('./embeddingService');
const vectorService = require('./retrievalService');
const searchUtils = require('../utils/searchUtils');
const logger = require('../config/logger');

class SearchService {
  /**
   * Perform semantic search using embeddings
   */
  async semanticSearch(query, options = {}) {
    try {
      const {
        limit = 20,
        page = 1,
        documentType,
        actName,
        section,
        minScore = 0.3
      } = options;

      // Generate query embedding
      const embedding = await embeddingService.generateEmbedding(query);
      
      // Search FAISS
      const searchResults = await vectorService.search(embedding, limit * 2);
      
      if (!searchResults.results || searchResults.results.length === 0) {
        return { items: [], total: 0 };
      }

      // Get full documents
      const documentIds = searchResults.results.map(r => r.documentId);
      const documents = await documentService.getDocumentsByIds(documentIds);

      // Map results with documents
      const results = [];
      for (const result of searchResults.results) {
        const doc = documents.find(d => d.documentId === result.documentId);
        if (!doc) continue;

        // Apply filters
        if (documentType && doc.documentType !== documentType) continue;
        if (actName && !doc.actName?.toLowerCase().includes(actName.toLowerCase())) continue;
        if (section && doc.section !== section) continue;

        // Calculate relevance score
        const relevanceScore = searchUtils.calculateRelevanceScore(doc, query, embedding);
        
        if (relevanceScore < minScore) continue;

        results.push({
          ...doc.toSearchResult(),
          similarityScore: result.similarity,
          relevanceScore,
          combinedScore: (result.similarity + relevanceScore) / 2,
          highlightedContent: searchUtils.highlightText(doc.content, query)
        });
      }

      // Sort by combined score
      results.sort((a, b) => b.combinedScore - a.combinedScore);

      // Paginate
      const start = (page - 1) * limit;
      const paginatedItems = results.slice(start, start + limit);

      return {
        items: paginatedItems,
        total: results.length,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(results.length / limit),
        query
      };
    } catch (error) {
      logger.error(`Semantic search error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Search by section number
   */
  async searchBySection(actName, section, options = {}) {
    try {
      const { limit = 20, page = 1 } = options;
      
      const result = await documentService.searchDocuments('', {
        actName,
        section,
        limit,
        page
      });

      return result;
    } catch (error) {
      logger.error(`Search by section error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Search by Act name
   */
  async searchByAct(actName, options = {}) {
    try {
      const { limit = 20, page = 1 } = options;
      
      const result = await documentService.searchDocuments('', {
        actName,
        limit,
        page
      });

      return result;
    } catch (error) {
      logger.error(`Search by act error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Search by keyword
   */
  async searchByKeyword(keyword, options = {}) {
    try {
      const { limit = 20, page = 1 } = options;
      
      const result = await documentService.searchDocuments('', {
        keyword,
        limit,
        page
      });

      return result;
    } catch (error) {
      logger.error(`Search by keyword error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Advanced search with multiple filters
   */
  async advancedSearch(filters) {
    try {
      const {
        query,
        actName,
        section,
        documentType,
        year,
        keyword,
        limit = 20,
        page = 1,
        sortBy = 'relevance'
      } = filters;

      // Build search query
      let searchQuery = query || '';
      if (keyword) searchQuery += ` ${keyword}`;

      // Perform search
      const result = await this.semanticSearch(searchQuery, {
        actName,
        section,
        documentType,
        limit,
        page
      });

      // Apply additional filters
      let items = result.items;
      if (year) {
        items = items.filter(item => {
          if (item.effectiveDate) {
            return new Date(item.effectiveDate).getFullYear() === year;
          }
          return false;
        });
      }

      // Sort
      if (sortBy === 'date') {
        items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      } else if (sortBy === 'title') {
        items.sort((a, b) => a.title?.localeCompare(b.title || '') || 0);
      }

      return {
        items,
        total: items.length,
        page,
        limit,
        filters: { actName, section, documentType, year, keyword }
      };
    } catch (error) {
      logger.error(`Advanced search error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get search suggestions
   */
  async getSuggestions(query) {
    try {
      // Get all documents for suggestions
      const allDocs = await documentService.searchDocuments('', {
        limit: 100
      });

      const suggestions = searchUtils.generateSuggestions(query, allDocs.items || []);
      
      // Add search type suggestions
      const typeSuggestions = [
        { type: 'search', text: `"${query}"`, description: `Search for "${query}"` },
        { type: 'act', text: `act:${query}`, description: `Search in Acts containing "${query}"` },
        { type: 'section', text: `section:${query}`, description: `Search for section "${query}"` }
      ];

      return {
        suggestions: [...typeSuggestions, ...suggestions]
      };
    } catch (error) {
      logger.error(`Get suggestions error: ${error.message}`);
      return { suggestions: [] };
    }
  }

  /**
   * Get search filters for faceted search
   */
  async getSearchFilters(query) {
    try {
      const result = await documentService.searchDocuments(query, {
        limit: 100
      });

      const items = result.items || [];
      
      // Build filter options
      const filters = {
        documentTypes: [...new Set(items.map(d => d.documentType).filter(Boolean))],
        acts: [...new Set(items.map(d => d.actName).filter(Boolean))],
        years: [...new Set(
          items.map(d => d.effectiveDate ? new Date(d.effectiveDate).getFullYear() : null)
            .filter(Boolean)
        )].sort((a, b) => b - a),
        sections: [...new Set(items.map(d => d.section).filter(Boolean))]
      };

      return filters;
    } catch (error) {
      logger.error(`Get search filters error: ${error.message}`);
      return { documentTypes: [], acts: [], years: [], sections: [] };
    }
  }
}

module.exports = new SearchService();