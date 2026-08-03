// backend/scripts/enrichKeywords.js
const fs = require('fs');
const path = require('path');

/**
 * Load synonym dictionary
 */
function loadSynonyms() {
    const synonymPath = path.join(__dirname, '../knowledgebase/dictionary/synonyms.json');
    if (fs.existsSync(synonymPath)) {
        try {
            const data = fs.readFileSync(synonymPath, 'utf-8');
            return JSON.parse(data);
        } catch (error) {
            console.warn(`[WARN] Failed to load synonyms: ${error.message}`);
            return {};
        }
    }
    return {};
}

/**
 * Extract keywords from content
 */
function extractKeywordsFromContent(content) {
    if (!content || typeof content !== 'string') return [];
    
    // Common legal terms to extract
    const commonTerms = [
        'act', 'section', 'rule', 'regulation', 'amendment', 'notification',
        'guideline', 'advisory', 'circular', 'policy', 'procedure', 'standard',
        'compliance', 'governance', 'framework', 'security', 'privacy', 'data',
        'protection', 'cyber', 'digital', 'electronic', 'online', 'internet',
        'network', 'system', 'computer', 'technology', 'information', 'communication',
        'transmission', 'storage', 'processing', 'access', 'control', 'authentication',
        'authorization', 'encryption', 'signature', 'certificate', 'key', 'password',
        'identity', 'fraud', 'theft', 'hacking', 'malware', 'virus', 'phishing',
        'spam', 'harassment', 'stalking', 'defamation', 'obscenity', 'pornography',
        'child', 'minor', 'consent', 'notice', 'breach', 'incident', 'response',
        'recovery', 'audit', 'monitoring', 'logging', 'reporting', 'investigation',
        'penalty', 'punishment', 'fine', 'imprisonment', 'compensation', 'damage'
    ];
    
    const keywords = [];
    const contentLower = content.toLowerCase();
    
    for (const term of commonTerms) {
        if (contentLower.includes(term.toLowerCase())) {
            keywords.push(term);
        }
    }
    
    return keywords;
}

/**
 * Expand keywords using synonym dictionary
 */
function expandKeywords(keywords, synonyms) {
    const expanded = new Set();
    
    // Add original keywords
    for (const keyword of keywords) {
        expanded.add(keyword.toLowerCase());
    }
    
    // Add synonyms
    for (const keyword of keywords) {
        const keywordLower = keyword.toLowerCase();
        for (const [base, synonymsList] of Object.entries(synonyms)) {
            if (synonymsList.includes(keywordLower) || keywordLower === base) {
                expanded.add(base);
                for (const syn of synonymsList) {
                    expanded.add(syn);
                }
            }
        }
    }
    
    return Array.from(expanded);
}

/**
 * Extract terms from title
 */
function extractFromTitle(title) {
    if (!title || typeof title !== 'string') return [];
    
    const stopWords = ['the', 'a', 'an', 'of', 'for', 'and', 'or', 'to', 'in', 'on', 'at', 'by', 'with'];
    const words = title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').split(/\s+/);
    const terms = [];
    
    // Single words
    for (const word of words) {
        if (word.length > 3 && !stopWords.includes(word)) {
            terms.push(word);
        }
    }
    
    // Multi-word phrases (2-3 words)
    for (let i = 0; i < words.length - 1; i++) {
        const phrase = words.slice(i, i + 2).join(' ');
        if (phrase.length > 5 && !stopWords.includes(words[i])) {
            terms.push(phrase);
        }
    }
    
    return terms;
}

/**
 * Extract terms from section/act name
 */
function extractFromSectionInfo(doc) {
    const terms = [];
    
    if (doc.actName && typeof doc.actName === 'string') {
        const actName = doc.actName.toLowerCase().replace(/[^a-z0-9\s-]/g, '');
        const parts = actName.split(/\s+/);
        for (const part of parts) {
            if (part.length > 3) {
                terms.push(part);
            }
        }
        // Add full act name as a single keyword
        if (actName.length > 10) {
            terms.push(actName);
        }
    }
    
    if (doc.section && typeof doc.section === 'string') {
        terms.push(`section ${doc.section}`);
    }
    
    if (doc.title && typeof doc.title === 'string') {
        const titleTerms = extractFromTitle(doc.title);
        terms.push(...titleTerms);
    }
    
    return terms;
}

/**
 * Extract terms from content (more aggressive than common terms)
 */
function extractContentTerms(content, maxTerms = 20) {
    if (!content || typeof content !== 'string') return [];
    
    const stopWords = new Set([
        'the', 'a', 'an', 'of', 'for', 'and', 'or', 'to', 'in', 'on', 'at', 'by', 'with',
        'from', 'up', 'about', 'into', 'through', 'during', 'including', 'without',
        'against', 'between', 'through', 'during', 'within', 'upon', 'towards',
        'this', 'that', 'these', 'those', 'such', 'some', 'any', 'all', 'each',
        'has', 'have', 'had', 'will', 'shall', 'may', 'can', 'must', 'should',
        'would', 'could', 'might', 'being', 'been', 'were', 'was', 'are', 'is'
    ]);
    
    // Extract all words
    const words = content.toLowerCase().replace(/[^a-z0-9\s-]/g, '').split(/\s+/);
    
    // Count word frequency (only words of length > 3)
    const wordCount = {};
    for (const word of words) {
        if (word.length > 3 && !stopWords.has(word)) {
            wordCount[word] = (wordCount[word] || 0) + 1;
        }
    }
    
    // Sort by frequency and take top N
    const sorted = Object.entries(wordCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, maxTerms)
        .map(([word]) => word);
    
    return sorted;
}

/**
 * Main enrichment function
 */
async function enrich(document, options = {}) {
    const {
        preserveExisting = true,
        minKeywords = 3,
        maxKeywords = 15,
        includeSynonyms = true
    } = options;

    // Start with existing keywords if preserving
    let keywords = [];
    if (preserveExisting && document.keywords && Array.isArray(document.keywords)) {
        keywords = document.keywords.map(k => k.toLowerCase());
    }

    // Extract from title
    const titleTerms = extractFromTitle(document.title);
    keywords.push(...titleTerms);

    // Extract from section info
    const sectionTerms = extractFromSectionInfo(document);
    keywords.push(...sectionTerms);

    // Extract from content
    const contentTerms = extractContentTerms(document.content);
    keywords.push(...contentTerms);

    // Extract common legal terms from content
    const commonTerms = extractKeywordsFromContent(document.content);
    keywords.push(...commonTerms);

    // Add synonyms if enabled
    if (includeSynonyms) {
        const synonyms = loadSynonyms();
        const expanded = expandKeywords(keywords, synonyms);
        keywords = expanded;
    }

    // Clean and deduplicate
    const cleanKeywords = keywords
        .map(k => k.toLowerCase().trim())
        .filter(k => k.length > 2)
        .filter((k, index, self) => self.indexOf(k) === index);

    // Sort alphabetically
    cleanKeywords.sort();

    // Ensure minimum keywords
    while (cleanKeywords.length < minKeywords) {
        // Add generic fallback keywords
        const fallbacks = ['cyber law', 'information technology', 'data protection', 'legal compliance'];
        for (const fb of fallbacks) {
            if (!cleanKeywords.includes(fb)) {
                cleanKeywords.push(fb);
                break;
            }
        }
        // Break to prevent infinite loop
        if (cleanKeywords.length < minKeywords) {
            cleanKeywords.push('legal');
            break;
        }
    }

    // Limit maximum keywords
    if (cleanKeywords.length > maxKeywords) {
        // Keep the most relevant ones (prioritize those that appear in multiple sources)
        // For simplicity, just take the first maxKeywords after sorting
        // A more sophisticated approach would weight keywords by source
        const result = [];
        const unique = new Set();
        for (const kw of cleanKeywords) {
            if (!unique.has(kw) && result.length < maxKeywords) {
                unique.add(kw);
                result.push(kw);
            }
        }
        cleanKeywords.splice(0, cleanKeywords.length, ...result);
    }

    return {
        ...document,
        keywords: cleanKeywords
    };
}

/**
 * Process batch of documents
 */
async function enrichBatch(documents, options = {}) {
    const enriched = [];
    for (const doc of documents) {
        try {
            const enrichedDoc = await enrich(doc, options);
            enriched.push(enrichedDoc);
        } catch (error) {
            console.warn(`[WARN] Failed to enrich keywords for ${doc.id || 'unknown'}: ${error.message}`);
            enriched.push(doc); // Keep original on error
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
    console.log('  Keyword Enrichment');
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
        const outputPath = inputPath.replace('.json', '.enriched.json');
        fs.writeFileSync(outputPath, JSON.stringify(enriched, null, 2));
        
        console.log(`✅ Enriched ${documents.length} documents`);
        console.log(`📁 Output: ${outputPath}`);

        // Show sample
        if (enriched.length > 0) {
            console.log('\n📋 Sample enrichment:');
            console.log(`   Document: ${enriched[0].id}`);
            console.log(`   Keywords: ${enriched[0].keywords.slice(0, 10).join(', ')}`);
            if (enriched[0].keywords.length > 10) {
                console.log(`   ... and ${enriched[0].keywords.length - 10} more`);
            }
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
    loadSynonyms,
    expandKeywords,
    extractKeywordsFromContent,
    extractFromTitle,
    extractFromSectionInfo,
    extractContentTerms
};