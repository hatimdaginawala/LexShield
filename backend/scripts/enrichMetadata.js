// backend/scripts/enrichMetadata.js
const fs = require('fs');
const path = require('path');

/**
 * Load offence categories from dictionary
 */
function loadOffenceCategories() {
    const categoriesPath = path.join(__dirname, '../knowledgebase/dictionary/offenceCategories.json');
    if (fs.existsSync(categoriesPath)) {
        try {
            const data = fs.readFileSync(categoriesPath, 'utf-8');
            return JSON.parse(data);
        } catch (error) {
            console.warn(`[WARN] Failed to load offence categories: ${error.message}`);
            return {};
        }
    }
    return {};
}

/**
 * Metadata mapping for different concepts
 */
const METADATA_MAPPING = {
    // Authority mapping
    authority: {
        'Digital Personal Data Protection Act, 2023': 'Data Protection Board of India',
        'Information Technology Act, 2000': 'CERT-In, Ministry of Electronics and IT',
        'CERT-In Directions': 'CERT-In',
        'IT Rules, 2021': 'Ministry of Electronics and IT',
        'Indian Penal Code': 'State Police, Courts',
        'Bharatiya Nyaya Sanhita': 'State Police, Courts'
    },

    // Common violation patterns
    commonViolations: {
        'identity theft': [
            'Unauthorized use of personal credentials',
            'Creating fake profiles',
            'Misusing Aadhaar or PAN details'
        ],
        'hacking': [
            'Unauthorized system access',
            'Password cracking',
            'Exploiting system vulnerabilities'
        ],
        'data breach': [
            'Failure to secure databases',
            'Misconfigured cloud storage',
            'Lost or stolen devices with data'
        ],
        'privacy violation': [
            'Sharing private images without consent',
            'Unauthorized data collection',
            'Surveillance without consent'
        ],
        'cyber stalking': [
            'Repeated unwanted contact online',
            'Threatening messages',
            'Online harassment'
        ],
        'defamation': [
            'Posting false allegations',
            'Defamatory social media posts',
            'Misinformation campaigns'
        ]
    },

    // Evidence requirements
    evidenceRequirements: {
        'identity theft': [
            'Screenshots of fake profiles',
            'Proof of identity misuse',
            'Digital footprint analysis',
            'Bank statements or transaction records'
        ],
        'hacking': [
            'Server logs and IP addresses',
            'Digital forensic analysis',
            'System audit reports',
            'Malware analysis reports'
        ],
        'data breach': [
            'Data breach notification records',
            'Forensic investigation reports',
            'Security audit findings',
            'Customer complaint records'
        ],
        'privacy violation': [
            'Photographs or videos',
            'Witness statements',
            'Digital communication records',
            'Consent records'
        ]
    },

    // Tags by concept
    tags: {
        'data protection': ['privacy', 'consent', 'breach', 'security', 'compliance'],
        'cybersecurity': ['security', 'network', 'protection', 'threat', 'defense'],
        'hacking': ['unauthorized access', 'system intrusion', 'cyber attack', 'malware'],
        'privacy': ['personal data', 'sensitive data', 'consent', 'rights'],
        'e-commerce': ['online retail', 'consumer', 'payment', 'transaction'],
        'banking': ['financial', 'RBI', 'payment', 'fraud prevention'],
        'healthcare': ['patient data', 'medical records', 'privacy'],
        'education': ['student data', 'online learning', 'child safety'],
        'social media': ['content moderation', 'user-generated', 'platform']
    },

    // Source type mapping
    sourceType: {
        'Act': 'Legislation',
        'Rule': 'Subordinate Legislation',
        'Notification': 'Government Notification',
        'Guideline': 'Guidance Document',
        'case-law': 'Judicial Precedent',
        'advisory': 'Advisory Document',
        'circular': 'Circular',
        'college-note': 'Academic Material'
    }
};

/**
 * Generate tags for a document
 */
function generateTags(document) {
    const tags = new Set();
    const content = (document.content || '').toLowerCase();
    const title = (document.title || '').toLowerCase();
    const keywords = document.keywords || [];

    // Add from keyword mapping
    for (const keyword of keywords) {
        for (const [concept, conceptTags] of Object.entries(METADATA_MAPPING.tags)) {
            if (keyword.toLowerCase().includes(concept) || concept.includes(keyword.toLowerCase())) {
                for (const tag of conceptTags) {
                    tags.add(tag);
                }
            }
        }
    }

    // Add from content analysis
    for (const [concept, conceptTags] of Object.entries(METADATA_MAPPING.tags)) {
        if (content.includes(concept) || title.includes(concept)) {
            for (const tag of conceptTags) {
                tags.add(tag);
            }
        }
    }

    // Add from document type
    if (document.documentType) {
        tags.add(document.documentType.toLowerCase());
    }

    // Add from act name
    if (document.actName) {
        const actWords = document.actName.toLowerCase().split(/\s+/);
        for (const word of actWords) {
            if (word.length > 3) {
                tags.add(word);
            }
        }
    }

    // Add severity tag
    if (document.severity) {
        tags.add(`severity-${document.severity}`);
    }

    // Convert to array and filter
    const tagArray = Array.from(tags)
        .filter(tag => tag && tag.length > 2)
        .sort();

    // Limit to 15 tags
    return tagArray.slice(0, 15);
}

/**
 * Generate aliases for a document
 */
function generateAliases(document) {
    const aliases = new Set();
    const title = document.title || '';
    const actName = document.actName || '';
    const section = document.section || '';

    // Add variations of title
    if (title) {
        aliases.add(title);
        // Add short version (first 3 words)
        const shortTitle = title.split(/\s+/).slice(0, 3).join(' ');
        if (shortTitle.length < title.length) {
            aliases.add(shortTitle);
        }
        // Remove common words
        const cleanTitle = title.replace(/^(the|a|an)\s+/i, '');
        if (cleanTitle !== title) {
            aliases.add(cleanTitle);
        }
    }

    // Add act name variations
    if (actName) {
        aliases.add(actName);
        const shortAct = actName.replace(/\d{4}/g, '').trim();
        if (shortAct && shortAct !== actName) {
            aliases.add(shortAct);
        }
        // Remove 'Act' suffix
        const actWithoutSuffix = actName.replace(/\s+(Act|Rules|Regulations)$/, '');
        if (actWithoutSuffix && actWithoutSuffix !== actName) {
            aliases.add(actWithoutSuffix);
        }
    }

    // Add section variations
    if (section) {
        aliases.add(`Section ${section}`);
        aliases.add(`Sec. ${section}`);
        aliases.add(`S. ${section}`);
    }

    // Add combined variations
    if (actName && section) {
        aliases.add(`${actName} Section ${section}`);
        const shortAct = actName.replace(/\d{4}/g, '').trim();
        if (shortAct) {
            aliases.add(`${shortAct} Section ${section}`);
        }
    }

    // Remove duplicates and sort
    const aliasArray = Array.from(aliases)
        .filter(alias => alias && alias.length > 2)
        .sort();

    return aliasArray.slice(0, 10);
}

/**
 * Determine offence category
 */
function determineOffenceCategory(document) {
    const offenceTypes = document.offenceType || [];
    const keywords = document.keywords || [];
    const content = (document.content || '').toLowerCase();
    const categories = loadOffenceCategories();

    // Check offence types first
    for (const offence of offenceTypes) {
        const offenceLower = offence.toLowerCase();
        for (const [category, data] of Object.entries(categories)) {
            if (data.keywords && Array.isArray(data.keywords)) {
                for (const keyword of data.keywords) {
                    if (offenceLower.includes(keyword) || keyword.includes(offenceLower)) {
                        return category;
                    }
                }
            }
        }
    }

    // Check keywords
    for (const keyword of keywords) {
        const keywordLower = keyword.toLowerCase();
        for (const [category, data] of Object.entries(categories)) {
            if (data.keywords && Array.isArray(data.keywords)) {
                for (const catKeyword of data.keywords) {
                    if (keywordLower.includes(catKeyword) || catKeyword.includes(keywordLower)) {
                        return category;
                    }
                }
            }
        }
    }

    // Check content
    for (const [category, data] of Object.entries(categories)) {
        if (data.keywords && Array.isArray(data.keywords)) {
            for (const keyword of data.keywords) {
                if (content.includes(keyword.toLowerCase())) {
                    return category;
                }
            }
        }
    }

    return 'general';
}

/**
 * Determine authority for a document
 */
function determineAuthority(document) {
    const actName = document.actName || '';

    // Check direct mapping
    for (const [act, authority] of Object.entries(METADATA_MAPPING.authority)) {
        if (actName.includes(act) || act.includes(actName)) {
            return authority;
        }
    }

    // Default based on document type
    if (document.documentType === 'Act') {
        return 'Central Government';
    } else if (document.documentType === 'Rule') {
        return 'Central Government';
    } else if (document.documentType === 'Guideline') {
        return 'CERT-In / MeitY';
    } else if (document.documentType === 'Notification') {
        return 'Central Government';
    }

    return 'Government of India';
}

/**
 * Determine required evidence for a document
 */
function determineRequiredEvidence(document) {
    const offenceTypes = document.offenceType || [];
    const evidence = new Set();

    // Check offence types
    for (const offence of offenceTypes) {
        const offenceLower = offence.toLowerCase();
        for (const [key, evidenceList] of Object.entries(METADATA_MAPPING.evidenceRequirements)) {
            if (offenceLower.includes(key) || key.includes(offenceLower)) {
                for (const item of evidenceList) {
                    evidence.add(item);
                }
            }
        }
    }

    // Add general evidence based on document type
    if (document.documentType === 'Act') {
        evidence.add('Statutory compliance records');
        evidence.add('Policy documents');
    } else if (document.documentType === 'Guideline') {
        evidence.add('Implementation documentation');
        evidence.add('Compliance audit reports');
    }

    // Add fallback evidence
    if (evidence.size === 0) {
        evidence.add('Documentation and records');
        evidence.add('Digital evidence (logs, screenshots, emails)');
        evidence.add('Witness statements (if applicable)');
    }

    return Array.from(evidence).sort();
}

/**
 * Determine common violations for a document
 */
function determineCommonViolations(document) {
    const offenceTypes = document.offenceType || [];
    const violations = new Set();

    for (const offence of offenceTypes) {
        const offenceLower = offence.toLowerCase();
        for (const [key, violationList] of Object.entries(METADATA_MAPPING.commonViolations)) {
            if (offenceLower.includes(key) || key.includes(offenceLower)) {
                for (const violation of violationList) {
                    violations.add(violation);
                }
            }
        }
    }

    return Array.from(violations).sort();
}

/**
 * Determine document version
 */
function determineVersion(document) {
    if (document.effectiveDate) {
        const year = new Date(document.effectiveDate).getFullYear();
        if (year && year > 2000) {
            return `v${year}`;
        }
    }
    return 'v1.0';
}

/**
 * Determine knowledge source
 */
function determineKnowledgeSource(document) {
    if (document.documentType === 'Act' || document.documentType === 'Rule') {
        return 'Official Gazette of India';
    } else if (document.documentType === 'Notification') {
        return 'Government Notification';
    } else if (document.documentType === 'Guideline') {
        return 'CERT-In / MeitY Publication';
    } else if (document.documentType === 'case-law') {
        return 'Supreme Court / High Court Judgment';
    }
    return 'Official Legal Document';
}

/**
 * Main enrichment function
 */
async function enrich(document, options = {}) {
    const {
        preserveExisting = true
    } = options;

    // Start with existing metadata if preserving
    let metadata = {};
    if (preserveExisting && document.metadata && typeof document.metadata === 'object') {
        metadata = { ...document.metadata };
    }

    // Generate metadata fields
    const tags = generateTags(document);
    const aliases = generateAliases(document);
    const offenceCategory = determineOffenceCategory(document);
    const authority = determineAuthority(document);
    const requiredEvidence = determineRequiredEvidence(document);
    const commonViolations = determineCommonViolations(document);
    const documentVersion = determineVersion(document);
    const knowledgeSource = determineKnowledgeSource(document);

    // Determine source type
    const sourceType = METADATA_MAPPING.sourceType[document.documentType] || 'Document';

    // Build metadata object
    const newMetadata = {
        tags: tags.length > 0 ? tags : ['legal', 'document'],
        aliases: aliases.length > 0 ? aliases : [document.id || document.documentId],
        offenceCategory: offenceCategory || 'general',
        authority: authority || 'Government of India',
        requiredEvidence: requiredEvidence,
        commonViolations: commonViolations,
        documentVersion: documentVersion || 'v1.0',
        knowledgeSource: knowledgeSource || 'Official Document',
        sourceType: sourceType || 'Document',
        ...metadata // Preserve existing metadata fields
    };

    return {
        ...document,
        metadata: newMetadata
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
            console.warn(`[WARN] Failed to enrich metadata for ${doc.id || 'unknown'}: ${error.message}`);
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
    console.log('  Metadata Enrichment');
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
        const outputPath = inputPath.replace('.json', '.metadata.json');
        fs.writeFileSync(outputPath, JSON.stringify(enriched, null, 2));
        
        console.log(`✅ Enriched ${documents.length} documents`);
        console.log(`📁 Output: ${outputPath}`);

        // Show sample
        if (enriched.length > 0) {
            const sample = enriched[0];
            console.log('\n📋 Sample metadata:');
            console.log(`   Document: ${sample.id}`);
            console.log(`   Tags: ${(sample.metadata?.tags || []).slice(0, 5).join(', ')}`);
            console.log(`   Aliases: ${(sample.metadata?.aliases || []).slice(0, 3).join(', ')}`);
            console.log(`   Offence Category: ${sample.metadata?.offenceCategory || 'N/A'}`);
            console.log(`   Authority: ${sample.metadata?.authority || 'N/A'}`);
            console.log(`   Source Type: ${sample.metadata?.sourceType || 'N/A'}`);
            console.log(`   Version: ${sample.metadata?.documentVersion || 'N/A'}`);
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
    generateTags,
    generateAliases,
    determineOffenceCategory,
    determineAuthority,
    determineRequiredEvidence,
    determineCommonViolations,
    METADATA_MAPPING
};