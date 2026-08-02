// backend/controllers/questionController.js
const ApiResponse = require('../utils/apiResponse');
const logger = require('../config/logger');
const questionService = require('../services/questionService');

class QuestionController {
    /**
     * Ask a legal question
     * POST /api/v1/questions/ask
     */
    async askQuestion(req, res, next) {
        try {
            const { question, chatId, documentIds } = req.body;
            
            if (!question || question.trim().length === 0) {
                return ApiResponse.badRequest(res, 'Question is required');
            }

            // Process the question
            const result = await questionService.processQuestion({
                question: question.trim(),
                chatId,
                documentIds,
                userId: req.user?.id
            });

            return ApiResponse.success(res, result, 'Question answered successfully');
        } catch (error) {
            logger.error(`Ask question error: ${error.message}`);
            next(error);
        }
    }

    /**
     * Get related documents for a question
     * POST /api/v1/questions/related
     */
    async getRelatedDocuments(req, res, next) {
        try {
            const { question, limit = 5 } = req.body;
            
            if (!question || question.trim().length === 0) {
                return ApiResponse.badRequest(res, 'Question is required');
            }

            const documents = await questionService.getRelatedDocuments({
                question: question.trim(),
                limit: parseInt(limit)
            });

            return ApiResponse.success(res, documents, 'Related documents retrieved');
        } catch (error) {
            logger.error(`Get related documents error: ${error.message}`);
            next(error);
        }
    }

    /**
     * Get follow-up suggestions
     * POST /api/v1/questions/suggestions
     */
    async getSuggestions(req, res, next) {
        try {
            const { question, chatHistory } = req.body;
            
            if (!question || question.trim().length === 0) {
                return ApiResponse.badRequest(res, 'Question is required');
            }

            const suggestions = await questionService.getSuggestions({
                question: question.trim(),
                chatHistory: chatHistory || []
            });

            return ApiResponse.success(res, suggestions, 'Suggestions retrieved');
        } catch (error) {
            logger.error(`Get suggestions error: ${error.message}`);
            next(error);
        }
    }
}

module.exports = new QuestionController();