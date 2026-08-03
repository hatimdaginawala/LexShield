// backend/scripts/enrichSearchTerms.js
const fs = require('fs');
const path = require('path');

/**
 * Search term templates for different document types
 */
const SEARCH_TEMPLATES = {
    // General templates
    general: [
        'What is {title}?',
        'Explain {title} in simple terms',
        '{title} explained',
        'What does {title} mean?',
        'Definition of {title}',
        '{title} under {actName}',
        '{title} in Indian law',
        '{title} legal provisions'
    ],
    
    // Section-specific templates
    section: [
        'Section {section} of {actName}',
        'What is Section {section}?',
        'Section {section} explained',
        'Penalty under Section {section}',
        'Punishment under Section {section}',
        'Section {section} of {actName} meaning',
        'Section {section} {title}',
        'What does Section {section} say about {title}?'
    ],
    
    // Offense templates
    offence: [
        'What is {offenceType}?',
        '{offenceType} punishment',
        '{offenceType} under Indian law',
        'Penalty for {offenceType}',
        'Is {offenceType} a crime?',
        'How to report {offenceType}',
        '{offenceType} examples',
        '{offenceType} in India'
    ],
    
    // Compliance templates
    compliance: [
        'How to comply with {actName}?',
        '{actName} compliance checklist',
        'Compliance requirements for {actName}',
        'How to implement {title}',
        'What are the compliance rules for {title}?'
    ],
    
    // Privacy/Data templates
    privacy: [
        'How to protect {dataType}?',
        '{dataType} privacy laws',
        'Data protection under {actName}',
        'What is {dataType}?',
        'How to handle {dataType}'
    ],
    
    // Question templates
    question: [
        'Can I {action}?',
        'Is it legal to {action}?',
        'What happens if I {action}?',
        'What are the consequences of {action}?',
        'Who is responsible for {action}?'
    ]
};

/**
 * Load keyword mappings
 */
function loadKeywordMappings() {
    return {
        // Map of keywords to search variations
        'identity theft': [
            'identity theft',
            'someone stole my identity',
            'how to report identity theft',
            'identity fraud',
            'credit card fraud'
        ],
        'hacking': [
            'hacking',
            'my account was hacked',
            'how to stop hacking',
            'hacking laws India',
            'system intrusion'
        ],
        'phishing': [
            'phishing',
            'phishing email',
            'how to identify phishing',
            'phishing attack',
            'email fraud'
        ],
        'malware': [
            'malware',
            'virus attack',
            'computer virus',
            'ransomware',
        'malware protection'
        ],
        'consent': [
            'consent',
            'how to get consent',
            'what is consent in law',
            'consent requirements',
            'user consent'
        ],
        'data breach': [
            'data breach',
            'data leak',
            'how to report data breach',
            'what to do after data breach',
            'personal data exposed'
        ],
        'privacy': [
            'privacy',
            'privacy rights',
            'how to protect privacy',
            'privacy laws India',
            'personal data privacy'
        ],
        'cyber stalking': [
            'cyber stalking',
            'online stalking',
            'someone is stalking me online',
            'how to stop cyber stalking',
            'stalking laws India'
        ],
        'cyberbullying': [
            'cyberbullying',
            'online bullying',
            'bullying on social media',
            'how to stop cyberbullying',
            'cyberbullying laws'
        ],
        'defamation': [
            'defamation',
            'online defamation',
            'someone defamed me online',
            'defamation laws India',
            'cyber defamation'
        ]
    };
}

/**
 * Generate search terms from document data
 */
function generateSearchTerms(document) {
    const terms = new Set();
    
    // Add document ID and title
    if (document.id) terms.add(document.id);
    if (document.title) terms.add(document.title);
    if (document.actName) terms.add(document.actName);
    
    // Section-specific terms
    if (document.section) {
        const sectionNum = document.section;
        const actName = document.actName || document.documentName || '';
        const title = document.title || '';
        
        const sectionTemplates = SEARCH_TEMPLATES.section;
        for (const template of sectionTemplates) {
            const term = template
                .replace(/{section}/g, sectionNum)
                .replace(/{actName}/g, actName)
                .replace(/{title}/g, title)
                .trim();
            if (term.length > 5) terms.add(term);
        }
        
        // Common section queries
        terms.add(`Section ${sectionNum}`);
        terms.add(`Section ${sectionNum} ${title}`);
        terms.add(`Section ${sectionNum} of ${actName}`);
        if (actName) {
            terms.add(`what is section ${sectionNum} of ${actName}`);
            terms.add(`section ${sectionNum} ${actName}`);
        }
    }
    
    // Offence-specific terms
    if (document.offenceType && Array.isArray(document.offenceType)) {
        for (const offence of document.offenceType) {
            const offenceTemplates = SEARCH_TEMPLATES.offence;
            for (const template of offenceTemplates) {
                const term = template.replace(/{offenceType}/g, offence).trim();
                if (term.length > 5) terms.add(term);
            }
            terms.add(offence);
            terms.add(`penalty for ${offence}`);
            terms.add(`punishment for ${offence}`);
        }
    }
    
    // Keyword-based terms
    if (document.keywords && Array.isArray(document.keywords)) {
        const keywordMap = loadKeywordMappings();
        for (const keyword of document.keywords) {
            // Add the keyword itself
            terms.add(keyword);
            
            // Add variations from mapping
            if (keywordMap[keyword.toLowerCase()]) {
                for (const variation of keywordMap[keyword.toLowerCase()]) {
                    terms.add(variation);
                }
            }
            
            // Generate question-style terms
            const questionTemplates = SEARCH_TEMPLATES.question;
            for (const template of questionTemplates) {
                const term = template.replace(/{action}/g, keyword).trim();
                if (term.length > 5) terms.add(term);
            }
        }
    }
    
    // Document type terms
    if (document.documentType) {
        terms.add(`${document.documentType} law`);
        terms.add(`${document.documentType} in India`);
    }
    
    // Compliance terms
    if (document.complianceChecklist) {
        const complianceTemplates = SEARCH_TEMPLATES.compliance;
        for (const template of complianceTemplates) {
            const term = template
                .replace(/{actName}/g, document.actName || '')
                .replace(/{title}/g, document.title || '')
                .trim();
            if (term.length > 5) terms.add(term);
        }
    }
    
    // Act-specific terms
    if (document.actName) {
        terms.add(`${document.actName} summary`);
        terms.add(`${document.actName} explained`);
        terms.add(`${document.actName} provisions`);
        if (document.section) {
            terms.add(`${document.actName} section ${document.section}`);
        }
    }
    
    // Content-based terms (from content)
    if (document.content && typeof document.content === 'string') {
        const contentLower = document.content.toLowerCase();
        
        // Extract key phrases from content
        const commonPhrases = [
            'shall', 'must', 'may', 'penalty', 'punishment', 'imprisonment', 'fine',
            'compensation', 'damage', 'liability', 'obligation', 'right', 'duty',
            'consent', 'notice', 'record', 'report', 'comply', 'enforce',
            'provision', 'section', 'act', 'rule', 'regulation', 'guideline'
        ];
        
        for (const phrase of commonPhrases) {
            if (contentLower.includes(phrase)) {
                terms.add(`${phrase} under law`);
                terms.add(`${phrase} in India`);
            }
        }
    }
    
    // General templates
    if (document.title) {
        const generalTemplates = SEARCH_TEMPLATES.general;
        for (const template of generalTemplates) {
            const term = template
                .replace(/{title}/g, document.title)
                .replace(/{actName}/g, document.actName || '')
                .trim();
            if (term.length > 5) terms.add(term);
        }
    }
    
    // Clean and deduplicate
    const cleanTerms = Array.from(terms)
        .filter(term => term && term.length > 3)
        .filter((term, index, self) => self.indexOf(term) === index)
        .sort();
    
    return cleanTerms;
}

/**
 * Main enrichment function
 */
async function enrich(document, options = {}) {
    const {
        preserveExisting = true,
        maxTerms = 30,
        minTerms = 3
    } = options;

    // Start with existing search terms if preserving
    let searchTerms = [];
    if (preserveExisting && document.searchTerms && Array.isArray(document.searchTerms)) {
        searchTerms = document.searchTerms.map(t => t.toLowerCase());
    }

    // Generate new search terms
    const generatedTerms = generateSearchTerms(document);
    searchTerms.push(...generatedTerms);

    // Clean and deduplicate
    const cleanTerms = searchTerms
        .map(t => t.trim())
        .filter(t => t.length > 3)
        .filter((t, index, self) => self.indexOf(t) === index)
        .sort();

    // Ensure minimum terms
    while (cleanTerms.length < minTerms) {
        const fallbacks = [
            `What is ${document.title || 'this law'}?`,
            `Explain ${document.title || 'this provision'}`,
            `${document.actName || 'Law'} explained`
        ];
        for (const fb of fallbacks) {
            if (!cleanTerms.includes(fb)) {
                cleanTerms.push(fb);
                break;
            }
        }
        if (cleanTerms.length < minTerms) {
            cleanTerms.push('legal information');
            break;
        }
    }

    // Limit maximum terms
    if (cleanTerms.length > maxTerms) {
        // Prioritize shorter, more natural phrases
        const prioritized = cleanTerms.sort((a, b) => a.length - b.length);
        cleanTerms.splice(0, cleanTerms.length, ...prioritized.slice(0, maxTerms));
        // Sort alphabetically
        cleanTerms.sort();
    }

    return {
        ...document,
        searchTerms: cleanTerms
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
            console.warn(`[WARN] Failed to enrich search terms for ${doc.id || 'unknown'}: ${error.message}`);
            enriched.push(doc);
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
    console.log('  Search Terms Enrichment');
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
        const outputPath = inputPath.replace('.json', '.search-terms.json');
        fs.writeFileSync(outputPath, JSON.stringify(enriched, null, 2));
        
        console.log(`✅ Enriched ${documents.length} documents`);
        console.log(`📁 Output: ${outputPath}`);

        // Show sample
        if (enriched.length > 0) {
            console.log('\n📋 Sample enrichment:');
            console.log(`   Document: ${enriched[0].id}`);
            console.log(`   Search Terms: ${enriched[0].searchTerms.slice(0, 5).join('\n                  ')}`);
            if (enriched[0].searchTerms.length > 5) {
                console.log(`   ... and ${enriched[0].searchTerms.length - 5} more`);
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
    generateSearchTerms,
    SEARCH_TEMPLATES
};