// backend/scripts/enrichEmbeddingText.js
const fs = require('fs');
const path = require('path');

/**
 * Weight configuration for different fields
 */
const FIELD_WEIGHTS = {
    title: 1.5,
    actName: 1.2,
    section: 1.3,
    summary: 1.0,
    keywords: 0.8,
    searchTerms: 0.7,
    questions: 0.6,
    examples: 0.5,
    complianceChecklist: 0.4,
    securityControls: 0.4,
    industries: 0.3,
    content: 0.5
};

/**
 * Stop words to remove from embedding text
 */
const STOP_WORDS = new Set([
    'the', 'a', 'an', 'of', 'for', 'and', 'or', 'to', 'in', 'on', 'at', 'by', 'with',
    'from', 'up', 'about', 'into', 'through', 'during', 'including', 'without',
    'against', 'between', 'through', 'during', 'within', 'upon', 'towards',
    'this', 'that', 'these', 'those', 'such', 'some', 'any', 'all', 'each',
    'has', 'have', 'had', 'will', 'shall', 'may', 'can', 'must', 'should',
    'would', 'could', 'might', 'being', 'been', 'were', 'was', 'are', 'is',
    'but', 'so', 'yet', 'nor', 'for', 'as', 'if', 'than', 'then', 'else',
    'when', 'where', 'which', 'who', 'whom', 'whose', 'that'
]);

/**
 * Build embedding text for a document
 */
function buildEmbeddingText(document) {
    const parts = [];

    // 1. Title (highest weight)
    if (document.title) {
        parts.push(document.title);
    }

    // 2. Act Name
    if (document.actName) {
        parts.push(document.actName);
    }

    // 3. Section
    if (document.section) {
        parts.push(`Section ${document.section}`);
    }

    // 4. Document type
    if (document.documentType) {
        parts.push(document.documentType);
    }

    // 5. Summary
    if (document.summary) {
        parts.push(document.summary);
    }

    // 6. Keywords (join with commas)
    if (document.keywords && Array.isArray(document.keywords) && document.keywords.length > 0) {
        parts.push('Keywords: ' + document.keywords.join(', '));
    }

    // 7. Search terms (join with commas)
    if (document.searchTerms && Array.isArray(document.searchTerms) && document.searchTerms.length > 0) {
        const topSearchTerms = document.searchTerms.slice(0, 5);
        parts.push('Search terms: ' + topSearchTerms.join(', '));
    }

    // 8. Questions (first 3)
    if (document.questions && Array.isArray(document.questions) && document.questions.length > 0) {
        const topQuestions = document.questions.slice(0, 3);
        parts.push('Common questions: ' + topQuestions.join('; '));
    }

    // 9. Examples (first 2)
    if (document.examples && Array.isArray(document.examples) && document.examples.length > 0) {
        const exampleDescriptions = document.examples.slice(0, 2).map(e => e.description);
        parts.push('Examples: ' + exampleDescriptions.join('; '));
    }

    // 10. Compliance checklist
    if (document.complianceChecklist && Array.isArray(document.complianceChecklist) && document.complianceChecklist.length > 0) {
        const controls = document.complianceChecklist.slice(0, 5).map(c => c.control);
        parts.push('Compliance: ' + controls.join(', '));
    }

    // 11. Security controls
    if (document.securityControls && Array.isArray(document.securityControls) && document.securityControls.length > 0) {
        const applicableControls = document.securityControls
            .filter(c => c.applicable)
            .slice(0, 5)
            .map(c => c.name);
        if (applicableControls.length > 0) {
            parts.push('Security: ' + applicableControls.join(', '));
        }
    }

    // 12. Industries
    if (document.industries && Array.isArray(document.industries) && document.industries.length > 0) {
        const industryNames = document.industries.slice(0, 3).map(i => i.industry);
        parts.push('Industries: ' + industryNames.join(', '));
    }

    // 13. Offence types
    if (document.offenceType && Array.isArray(document.offenceType) && document.offenceType.length > 0) {
        parts.push('Offence types: ' + document.offenceType.join(', '));
    }

    // 14. Severity
    if (document.severity) {
        parts.push(`Severity: ${document.severity}`);
    }

    // 15. Applicable to
    if (document.applicableTo && Array.isArray(document.applicableTo) && document.applicableTo.length > 0) {
        parts.push('Applicable to: ' + document.applicableTo.join(', '));
    }

    // 16. Content excerpt (first 500 characters)
    if (document.content) {
        const contentExcerpt = document.content
            .replace(/\s+/g, ' ')
            .substring(0, 500)
            .trim();
        if (contentExcerpt) {
            parts.push(contentExcerpt);
        }
    }

    // Join all parts with a separator
    let embeddingText = parts.join('. ');

    // Remove duplicate words
    embeddingText = removeDuplicateWords(embeddingText);

    // Remove stop words from the beginning (keep stop words in context)
    // We'll keep them but reduce repetition

    // Clean up multiple spaces
    embeddingText = embeddingText.replace(/\s+/g, ' ').trim();

    // Limit length to prevent token overflow
    if (embeddingText.length > 8000) {
        embeddingText = embeddingText.substring(0, 8000);
    }

    return embeddingText;
}

/**
 * Remove duplicate words from text (keeps first occurrence)
 */
function removeDuplicateWords(text) {
    const words = text.split(/\s+/);
    const seen = new Set();
    const uniqueWords = [];

    for (const word of words) {
        const normalized = word.toLowerCase();
        if (!seen.has(normalized)) {
            seen.add(normalized);
            uniqueWords.push(word);
        }
    }

    return uniqueWords.join(' ');
}

/**
 * Calculate embedding quality score
 */
function calculateEmbeddingQuality(document) {
    const embeddingText = document.embeddingText || '';
    const content = document.content || '';
    const title = document.title || '';
    
    let score = 0;
    let feedback = [];

    // Length check
    if (embeddingText.length >= 200) {
        score += 20;
        feedback.push('Good length');
    } else if (embeddingText.length >= 100) {
        score += 10;
        feedback.push('Adequate length');
    } else {
        feedback.push('Too short');
    }

    // Contains title
    if (title && embeddingText.toLowerCase().includes(title.toLowerCase())) {
        score += 15;
        feedback.push('Contains title');
    }

    // Contains keywords
    const keywords = document.keywords || [];
    let keywordMatches = 0;
    for (const keyword of keywords) {
        if (embeddingText.toLowerCase().includes(keyword.toLowerCase())) {
            keywordMatches++;
        }
    }
    if (keywords.length > 0 && keywordMatches / keywords.length > 0.5) {
        score += 15;
        feedback.push('Good keyword coverage');
    } else if (keywordMatches > 0) {
        score += 5;
        feedback.push('Some keyword coverage');
    }

    // Contains search terms
    const searchTerms = document.searchTerms || [];
    let searchTermMatches = 0;
    for (const term of searchTerms.slice(0, 5)) {
        if (embeddingText.toLowerCase().includes(term.toLowerCase())) {
            searchTermMatches++;
        }
    }
    if (searchTermMatches > 0) {
        score += 10;
        feedback.push('Contains search terms');
    }

    // Contains examples
    const examples = document.examples || [];
    if (examples.length > 0 && examples.some(e => embeddingText.includes(e.description.substring(0, 20)))) {
        score += 10;
        feedback.push('Contains examples');
    }

    // Contains questions
    const questions = document.questions || [];
    if (questions.length > 0 && questions.some(q => embeddingText.includes(q.substring(0, 20)))) {
        score += 10;
        feedback.push('Contains questions');
    }

    // Diversity check (different parts)
    const parts = [
        title,
        document.actName || '',
        document.summary || '',
        (document.keywords || []).join(' ')
    ];
    let uniqueParts = 0;
    for (const part of parts) {
        if (part && embeddingText.includes(part.substring(0, 30))) {
            uniqueParts++;
        }
    }
    if (uniqueParts >= 3) {
        score += 20;
        feedback.push('Good diversity');
    } else if (uniqueParts >= 2) {
        score += 10;
        feedback.push('Adequate diversity');
    }

    // Normalize score to 0-100
    score = Math.min(Math.round(score), 100);

    return {
        score,
        feedback: feedback.slice(0, 5)
    };
}

/**
 * Main enrichment function
 */
async function enrich(document, options = {}) {
    const {
        preserveExisting = false,  // We usually want to regenerate embedding text
        minLength = 200,
        maxLength = 8000
    } = options;

    // If preserving and embedding text exists, keep it
    if (preserveExisting && document.embeddingText && document.embeddingText.length >= minLength) {
        // Still calculate quality for logging
        const quality = calculateEmbeddingQuality(document);
        return {
            ...document,
            embeddingQuality: quality
        };
    }

    // Build new embedding text
    let embeddingText = buildEmbeddingText(document);

    // Ensure minimum length
    if (embeddingText.length < minLength) {
        // Add content excerpt to increase length
        if (document.content) {
            const excerpt = document.content.replace(/\s+/g, ' ').substring(0, 500);
            embeddingText += '. ' + excerpt;
        }
    }

    // Ensure maximum length
    if (embeddingText.length > maxLength) {
        embeddingText = embeddingText.substring(0, maxLength);
    }

    // Calculate quality score
    const quality = calculateEmbeddingQuality({
        ...document,
        embeddingText
    });

    return {
        ...document,
        embeddingText,
        embeddingQuality: quality
    };
}

/**
 * Process batch of documents
 */
async function enrichBatch(documents, options = {}) {
    const enriched = [];
    let qualityScores = [];
    
    for (const doc of documents) {
        try {
            const enrichedDoc = await enrich(doc, options);
            enriched.push(enrichedDoc);
            if (enrichedDoc.embeddingQuality) {
                qualityScores.push({
                    id: enrichedDoc.id,
                    score: enrichedDoc.embeddingQuality.score
                });
            }
        } catch (error) {
            console.warn(`[WARN] Failed to enrich embedding text for ${doc.id || 'unknown'}: ${error.message}`);
            enriched.push(doc);
        }
    }

    // Log quality summary
    if (qualityScores.length > 0) {
        const avgScore = qualityScores.reduce((sum, q) => sum + q.score, 0) / qualityScores.length;
        console.log(`📊 Average embedding quality: ${Math.round(avgScore)}/100`);
        const poorQuality = qualityScores.filter(q => q.score < 50);
        if (poorQuality.length > 0) {
            console.log(`⚠️ ${poorQuality.length} documents have low embedding quality`);
        }
    }

    return enriched;
}

/**
 * CLI execution
 */
async function main() {
    const args = process.argv.slice(2);
    const inputPath = args[0] || path.join(__dirname, '../knowledgebase/raw/cyberLawKnowledgeBase.json');
    
    console.log('\n========================================');
    console.log('  Embedding Text Enrichment');
    console.log('========================================\n');

    try {
        if (!fs.existsSync(inputPath)) {
            console.error(`❌ File not found: ${inputPath}`);
            process.exit(1);
        }

        const data = fs.readFileSync(inputPath, 'utf-8');
        const documents = JSON.parse(data);
        
        console.log(`Processing ${documents.length} documents...`);

        const enriched = await enrichBatch(documents);

        // Save enriched file
        const outputPath = inputPath.replace('.json', '.embedding.json');
        fs.writeFileSync(outputPath, JSON.stringify(enriched, null, 2));
        
        console.log(`✅ Enriched ${documents.length} documents`);
        console.log(`📁 Output: ${outputPath}`);

        // Show sample
        if (enriched.length > 0) {
            const sample = enriched[0];
            console.log('\n📋 Sample embedding text:');
            console.log(`   Document: ${sample.id}`);
            console.log(`   Quality Score: ${sample.embeddingQuality?.score || 'N/A'}/100`);
            console.log(`   Feedback: ${sample.embeddingQuality?.feedback?.join(', ') || 'N/A'}`);
            console.log(`   Text length: ${sample.embeddingText?.length || 0} characters`);
            console.log(`   Text preview: ${sample.embeddingText?.substring(0, 200)}...`);
        }

        process.exit(0);

    } catch (error) {
        console.error(`❌ Enrichment failed: ${error.message}`);
        console.error(error.stack);
        process.exit(1);
    }
}

// Run if called directly
if (require.main === module) {
    main();
}

// Export for use in build pipeline
module.exports = {
    enrich,
    enrichBatch,
    buildEmbeddingText,
    calculateEmbeddingQuality,
    removeDuplicateWords,
    FIELD_WEIGHTS,
    STOP_WORDS
};