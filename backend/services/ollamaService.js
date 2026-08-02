// backend/services/ollamaService.js
const axios = require('axios');
const { config } = require('../config/env');
const logger = require('../config/logger');

class OllamaService {
    constructor() {
        this.ollamaHost = config.ollamaHost;
        this.model = config.ollamaModel;
        this.timeout = config.ollamaTimeout || 120000;
    }

    /**
     * Generate an answer using Ollama
     */
    async generateAnswer({ question, context, chatHistory = [] }) {
        try {
            const prompt = this.buildPrompt(question, context, chatHistory);
            
            const response = await axios.post(
                `${this.ollamaHost}/api/generate`,
                {
                    model: this.model,
                    prompt: prompt,
                    stream: false,
                    options: {
                        temperature: 0.3,
                        top_p: 0.9,
                        max_tokens: 1024,
                        stop: ['\n\n', '###']
                    }
                },
                {
                    timeout: this.timeout
                }
            );

            if (!response.data || !response.data.response) {
                throw new Error('No response from Ollama');
            }

            const answer = response.data.response;
            
            // Parse the answer to extract structured information
            return this.parseAnswer(answer);
        } catch (error) {
            logger.error(`Ollama generation error: ${error.message}`);
            throw new Error(`Failed to generate answer: ${error.message}`);
        }
    }

    /**
     * Build the prompt for Ollama
     */
    buildPrompt(question, context, chatHistory) {
        let prompt = `You are CyberLaw AI, a legal assistant specializing in Indian Cyber Laws.

IMPORTANT: Answer ONLY using the supplied legal context below.
If the answer is unavailable in the context, explicitly say so.
Do not invent legal information, laws, sections, or punishments.

CONTEXT:
${context}

`;
        
        // Add chat history if available
        if (chatHistory && chatHistory.length > 0) {
            prompt += 'PREVIOUS CONVERSATION:\n';
            for (const msg of chatHistory) {
                prompt += `${msg.role}: ${msg.content}\n`;
            }
            prompt += '\n';
        }

        prompt += `QUESTION: ${question}

Please provide your answer in the following format:

Applicable Act: [Act name]
Applicable Section: [Section number]
Explanation: [Clear explanation in simple language]
Legal Excerpt: [Relevant legal text from the context]
Source Document: [Document name]
Confidence Score: [0-1 score based on relevance]

Educational Disclaimer: This is for educational purposes only and does not constitute legal advice.

ANSWER:`;

        return prompt;
    }

    /**
     * Parse the answer from Ollama
     */
    parseAnswer(rawAnswer) {
        const result = {
            answer: rawAnswer,
            actName: '',
            section: '',
            explanation: '',
            legalExcerpt: '',
            sourceDocument: '',
            confidenceScore: 0.85
        };

        // Extract structured fields if present
        const lines = rawAnswer.split('\n');
        for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('Applicable Act:')) {
                result.actName = trimmed.replace('Applicable Act:', '').trim();
            } else if (trimmed.startsWith('Applicable Section:')) {
                result.section = trimmed.replace('Applicable Section:', '').trim();
            } else if (trimmed.startsWith('Explanation:')) {
                result.explanation = trimmed.replace('Explanation:', '').trim();
            } else if (trimmed.startsWith('Legal Excerpt:')) {
                result.legalExcerpt = trimmed.replace('Legal Excerpt:', '').trim();
            } else if (trimmed.startsWith('Source Document:')) {
                result.sourceDocument = trimmed.replace('Source Document:', '').trim();
            } else if (trimmed.startsWith('Confidence Score:')) {
                const score = parseFloat(trimmed.replace('Confidence Score:', '').trim());
                if (!isNaN(score)) {
                    result.confidenceScore = score;
                }
            }
        }

        return result;
    }

    /**
     * Check if Ollama is available
     */
    async checkHealth() {
        try {
            const response = await axios.get(`${this.ollamaHost}/api/tags`, {
                timeout: 5000
            });
            
            const models = response.data.models || [];
            const hasModel = models.some(m => m.name.includes(this.model));
            
            return {
                available: true,
                model: this.model,
                hasModel,
                models: models.map(m => m.name)
            };
        } catch (error) {
            return {
                available: false,
                error: error.message
            };
        }
    }
}

module.exports = new OllamaService();