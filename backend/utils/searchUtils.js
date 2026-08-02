// backend/utils/searchUtils.js

/**
 * Search utilities for legal research
 */
class SearchUtils {
  /**
   * Extract section numbers from text
   */
  extractSectionNumbers(text) {
    const patterns = [
      /section\s+(\d+[A-Z]?)/gi,
      /sec\.?\s+(\d+[A-Z]?)/gi,
      /s\.?\s+(\d+[A-Z]?)/gi,
      /§\s*(\d+[A-Z]?)/gi
    ];
    
    const sections = [];
    for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        sections.push(match[1]);
      }
    }
    return [...new Set(sections)];
  }

  /**
   * Extract Act names from text
   */
  extractActNames(text) {
    const patterns = [
      /(?:the\s+)?([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+(?:Act|Rules|Regulations)/gi,
      /(?:the\s+)?([A-Z][A-Z\s]+)\s+(?:Act|Rules)/gi
    ];
    
    const acts = [];
    for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        acts.push(match[1].trim());
      }
    }
    return [...new Set(acts)];
  }

  /**
   * Extract citation patterns (e.g., "DPDP Act, 2023")
   */
  extractCitations(text) {
    const patterns = [
      /([A-Z]+(?:\s+[A-Z]+)*)\s+Act,\s*(\d{4})/gi,
      /([A-Z]+(?:\s+[A-Z]+)*)\s+Rules,\s*(\d{4})/gi,
      /([A-Z]+(?:\s+[A-Z]+)*)\s+Regulations,\s*(\d{4})/gi
    ];
    
    const citations = [];
    for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        citations.push({
          name: match[1],
          year: match[2],
          full: `${match[1]} Act, ${match[2]}`
        });
      }
    }
    return citations;
  }

  /**
   * Generate search suggestions based on partial query
   */
  generateSuggestions(query, documents) {
    const suggestions = [];
    const lowerQuery = query.toLowerCase();

    // Act suggestions
    const actNames = [...new Set(documents.map(d => d.actName).filter(Boolean))];
    for (const act of actNames) {
      if (act.toLowerCase().includes(lowerQuery)) {
        suggestions.push({
          type: 'act',
          text: act,
          description: `Act: ${act}`
        });
      }
    }

    // Section suggestions
    const sections = [...new Set(documents.map(d => d.section).filter(Boolean))];
    for (const section of sections) {
      if (section.toString().includes(query)) {
        suggestions.push({
          type: 'section',
          text: section,
          description: `Section ${section}`
        });
      }
    }

    // Keyword suggestions
    const allKeywords = [];
    for (const doc of documents) {
      if (doc.keywords) {
        allKeywords.push(...doc.keywords);
      }
    }
    const keywordSet = [...new Set(allKeywords)];
    for (const keyword of keywordSet) {
      if (keyword.toLowerCase().includes(lowerQuery)) {
        suggestions.push({
          type: 'keyword',
          text: keyword,
          description: `Keyword: ${keyword}`
        });
      }
    }

    return suggestions.slice(0, 10);
  }

  /**
   * Calculate relevance score for a document
   */
  calculateRelevanceScore(document, query, queryEmbedding) {
    let score = 0;

    // Title match
    if (document.title) {
      const titleWords = document.title.toLowerCase().split(' ');
      const queryWords = query.toLowerCase().split(' ');
      const matches = titleWords.filter(w => queryWords.includes(w));
      score += matches.length * 0.3;
    }

    // Section match
    if (document.section && query.includes(document.section)) {
      score += 0.2;
    }

    // Act match
    if (document.actName) {
      const actWords = document.actName.toLowerCase().split(' ');
      const queryWords = query.toLowerCase().split(' ');
      const matches = actWords.filter(w => queryWords.includes(w));
      score += matches.length * 0.2;
    }

    // Keyword match
    if (document.keywords) {
      const keywordsLower = document.keywords.map(k => k.toLowerCase());
      const queryWords = query.toLowerCase().split(' ');
      const matches = keywordsLower.filter(k => queryWords.some(q => k.includes(q) || q.includes(k)));
      score += matches.length * 0.15;
    }

    // Content match
    if (document.content) {
      const contentLower = document.content.toLowerCase();
      const queryWords = query.toLowerCase().split(' ');
      const matches = queryWords.filter(q => contentLower.includes(q));
      score += matches.length * 0.05;
    }

    return Math.min(score, 1);
  }

  /**
   * Highlight search terms in text
   */
  highlightText(text, query) {
    const words = query.split(' ').filter(w => w.length > 2);
    let highlighted = text;
    for (const word of words) {
      const regex = new RegExp(`(${word})`, 'gi');
      highlighted = highlighted.replace(regex, '<mark>$1</mark>');
    }
    return highlighted;
  }

  /**
   * Get search filters from query
   */
  parseSearchFilters(query) {
    const filters = {
      actName: null,
      section: null,
      documentType: null,
      year: null,
      keyword: null
    };

    // Extract act name
    const actMatch = query.match(/act:\s*([^,\s]+)/i);
    if (actMatch) {
      filters.actName = actMatch[1];
      query = query.replace(actMatch[0], '');
    }

    // Extract section
    const sectionMatch = query.match(/section:\s*([^,\s]+)/i);
    if (sectionMatch) {
      filters.section = sectionMatch[1];
      query = query.replace(sectionMatch[0], '');
    }

    // Extract document type
    const typeMatch = query.match(/type:\s*([^,\s]+)/i);
    if (typeMatch) {
      filters.documentType = typeMatch[1];
      query = query.replace(typeMatch[0], '');
    }

    // Extract year
    const yearMatch = query.match(/year:\s*(\d{4})/i);
    if (yearMatch) {
      filters.year = parseInt(yearMatch[1]);
      query = query.replace(yearMatch[0], '');
    }

    return {
      filters,
      cleanQuery: query.trim()
    };
  }
}

module.exports = new SearchUtils();