// backend/services/questionService.js
const embeddingService = require('./embeddingService');
const retrievalService = require('./retrievalService'); // REPLACED vectorService
const documentService = require('./documentService');
const ollamaService = require('./ollamaService');
const logger = require('../config/logger');

class QuestionService {
  /**
   * Process a legal question using RAG
   */
  async processQuestion({ question, chatId, documentIds, userId }) {
    try {
      // Step 1: Generate embedding for the question
      logger.info(`Processing question: ${question.substring(0, 100)}...`);
      const embedding = await embeddingService.generateEmbedding(question);
      
      // Step 2: Search for relevant documents in ChromaDB
      const searchResults = await retrievalService.search(embedding, 5);
      
      if (!searchResults.results || searchResults.results.length === 0) {
        return {
          answer: "I could not find this information in the indexed legal documents.",
          citations: [],
          confidenceScore: 0
        };
      }

      // Step 3: Get full document details from ChromaDB results
      const documents = [];
      for (const result of searchResults.results) {
        // Try to get full document from MongoDB
        const doc = await documentService.getDocumentByDocumentId(result.documentId);
        if (doc) {
          documents.push(doc);
        } else {
          // Fallback to ChromaDB metadata
          documents.push({
            documentId: result.documentId,
            documentName: result.metadata.documentName || '',
            documentType: result.metadata.documentType || '',
            actName: result.metadata.actName || '',
            section: result.metadata.section || '',
            title: result.metadata.title || '',
            content: result.document || '',
            sourcePage: result.metadata.sourcePage || ''
          });
        }
      }
      
      // Step 4: Prepare context for LLM
      const context = this.prepareContext(documents, searchResults.results);
      
      // Step 5: Generate answer using Ollama
      const answer = await ollamaService.generateAnswer({
        question,
        context,
        chatHistory: []
      });

      // Step 6: Format citations
      const citations = this.formatCitations(documents, searchResults.results);

      return {
        answer: answer.answer,
        citations,
        confidenceScore: answer.confidenceScore || 0.85,
        disclaimer: "This is for educational purposes only and does not constitute legal advice. Please consult a qualified legal professional for legal advice."
      };
    } catch (error) {
      logger.error(`Process question error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Prepare context from retrieved documents
   */
  prepareContext(documents, results) {
    const contextMap = {};
    for (const doc of documents) {
      contextMap[doc.documentId] = doc;
    }

    let context = '';
    for (const result of results) {
      const doc = contextMap[result.documentId];
      if (doc) {
        context += `\n---\n`;
        context += `Document: ${doc.documentName || result.metadata.documentName || 'Unknown'}\n`;
        context += `Act: ${doc.actName || result.metadata.actName || 'N/A'}\n`;
        context += `Section: ${doc.section || result.metadata.section || 'N/A'}\n`;
        context += `Title: ${doc.title || result.metadata.title || ''}\n`;
        context += `Relevance: ${(result.similarity * 100).toFixed(1)}%\n`;
        context += `Content: ${doc.content || result.document || ''}\n`;
      }
    }

    return context;
  }

  /**
   * Format citations for response
   */
  formatCitations(documents, results) {
    const contextMap = {};
    for (const doc of documents) {
      contextMap[doc.documentId] = doc;
    }

    const citations = [];
    for (const result of results) {
      const doc = contextMap[result.documentId];
      if (doc) {
        citations.push({
          actName: doc.actName || result.metadata.actName || doc.documentName,
          section: doc.section || result.metadata.section || 'N/A',
          title: doc.title || result.metadata.title || '',
          content: doc.content || result.document || '',
          sourceDocument: doc.documentName || result.metadata.documentName || 'Unknown',
          sourcePage: doc.sourcePage || result.metadata.sourcePage || 'N/A',
          confidenceScore: result.similarity,
          citation: `${doc.actName || doc.documentName}${doc.section ? `, Section ${doc.section}` : ''}`
        });
      }
    }

    return citations;
  }

  /**
   * Get related documents for a question
   */
  async getRelatedDocuments({ question, limit = 5 }) {
    try {
      const embedding = await embeddingService.generateEmbedding(question);
      const searchResults = await retrievalService.search(embedding, limit);
      
      const documents = [];
      for (const result of searchResults.results) {
        const doc = await documentService.getDocumentByDocumentId(result.documentId);
        if (doc) {
          documents.push({
            ...doc.toSearchResult(),
            relevanceScore: result.similarity
          });
        }
      }

      return documents;
    } catch (error) {
      logger.error(`Get related documents error: ${error.message}`);
      return [];
    }
  }

  /**
   * Get follow-up question suggestions
   */
  async getSuggestions({ question, chatHistory = [] }) {
    const suggestions = [
      `What are the key provisions of the ${question.substring(0, 50)}?`,
      `What are the penalties for violating ${question.substring(0, 30)}?`,
      `How does ${question.substring(0, 30)} apply to businesses?`,
      `What are the compliance requirements for ${question.substring(0, 30)}?`
    ];

    return suggestions.slice(0, 3);
  }
}

module.exports = new QuestionService();