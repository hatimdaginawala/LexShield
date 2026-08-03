// backend/scripts/enrichIndustries.js
const fs = require('fs');
const path = require('path');

/**
 * Load industry map from dictionary
 */
function loadIndustryMap() {
    const mapPath = path.join(__dirname, '../knowledgebase/dictionary/industryMap.json');
    if (fs.existsSync(mapPath)) {
        try {
            const data = fs.readFileSync(mapPath, 'utf-8');
            return JSON.parse(data);
        } catch (error) {
            console.warn(`[WARN] Failed to load industry map: ${error.message}`);
            return {};
        }
    }
    return {};
}

/**
 * Industry detection keywords
 */
const INDUSTRY_KEYWORDS = {
    'banking': [
        'bank', 'financial', 'rbi', 'reserve bank', 'payment', 'transaction',
        'upi', 'atm', 'credit card', 'debit card', 'loan', 'mortgage',
        'investment', 'securities', 'stock', 'trading', 'banking'
    ],
    'healthcare': [
        'hospital', 'patient', 'medical', 'health', 'telemedicine', 'pharmaceutical',
        'clinical', 'diagnostic', 'treatment', 'prescription', 'medication',
        'doctor', 'nurse', 'healthcare', 'health data'
    ],
    'education': [
        'school', 'college', 'university', 'student', 'online learning',
        'education', 'curriculum', 'degree', 'certificate', 'academic',
        'learning', 'training', 'teacher', 'professor', 'classroom'
    ],
    'government': [
        'government', 'public sector', 'ministry', 'department', 'state',
        'central', 'local body', 'municipal', 'official', 'administration',
        'governance', 'policy', 'regulation', 'regulatory', 'authority'
    ],
    'e-commerce': [
        'online retail', 'marketplace', 'seller', 'consumer', 'e-commerce',
        'ecommerce', 'online store', 'e-tail', 'shopping', 'retail',
        'transaction', 'payment gateway', 'digital commerce'
    ],
    'telecom': [
        'telephone', 'mobile', 'network', 'calling', 'messaging', 'isp',
        'telecom', 'telecommunication', 'carrier', 'broadband', 'cellular',
        'internet service', 'data transmission', 'communication'
    ],
    'critical infrastructure': [
        'power', 'grid', 'water', 'transport', 'energy', 'nuclear',
        'critical infrastructure', 'utility', 'electricity', 'supply chain',
        'infrastructure', 'essential services'
    ],
    'social media': [
        'social media', 'platform', 'user-generated', 'content', 'moderation',
        'facebook', 'twitter', 'instagram', 'youtube', 'linkedin',
        'social network', 'content sharing', 'online community'
    ],
    'cloud providers': [
        'cloud', 'saas', 'iaas', 'paas', 'data center', 'hosting',
        'cloud service', 'aws', 'azure', 'google cloud', 'storage'
    ],
    'insurance': [
        'insurance', 'policy', 'claim', 'underwriting', 'premium',
        'insurer', 'coverage', 'liability', 'actuary', 'risk management'
    ]
};

/**
 * Detect industries for a document
 */
function detectIndustries(document) {
    const detected = new Map();
    const content = (document.content || '').toLowerCase();
    const title = (document.title || '').toLowerCase();
    const actName = (document.actName || '').toLowerCase();
    const keywords = (document.keywords || []).map(k => k.toLowerCase());
    const applicableTo = (document.applicableTo || []).map(a => a.toLowerCase());

    // Load industry map for structured mapping
    const industryMap = loadIndustryMap();

    // Check each industry
    for (const [industry, keywordsList] of Object.entries(INDUSTRY_KEYWORDS)) {
        let score = 0;
        const matches = [];

        // Check content
        for (const keyword of keywordsList) {
            const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
            const count = (content.match(regex) || []).length;
            if (count > 0) {
                score += count * 2;
                if (!matches.includes(keyword)) matches.push(keyword);
            }
        }

        // Check title (higher weight)
        for (const keyword of keywordsList) {
            if (title.includes(keyword)) {
                score += 5;
                if (!matches.includes(keyword)) matches.push(keyword);
            }
        }

        // Check act name
        for (const keyword of keywordsList) {
            if (actName.includes(keyword)) {
                score += 3;
                if (!matches.includes(keyword)) matches.push(keyword);
            }
        }

        // Check keywords
        for (const keyword of keywords) {
            for (const industryKeyword of keywordsList) {
                if (keyword.includes(industryKeyword) || industryKeyword.includes(keyword)) {
                    score += 2;
                    if (!matches.includes(industryKeyword)) matches.push(industryKeyword);
                }
            }
        }

        // Check applicableTo field
        for (const item of applicableTo) {
            for (const industryKeyword of keywordsList) {
                if (item.includes(industryKeyword) || industryKeyword.includes(item)) {
                    score += 4;
                    if (!matches.includes(industryKeyword)) matches.push(industryKeyword);
                }
            }
        }

        // Check against industry map
        if (industryMap[industry]) {
            const mapData = industryMap[industry];
            // Check sections
            if (mapData.sections && Array.isArray(mapData.sections)) {
                for (const section of mapData.sections) {
                    if (document.section === section || 
                        (document.section && document.section.startsWith(section))) {
                        score += 5;
                        if (!matches.includes(`section ${section}`)) matches.push(`section ${section}`);
                    }
                }
            }
            // Check keywords from map
            if (mapData.keywords && Array.isArray(mapData.keywords)) {
                for (const mapKeyword of mapData.keywords) {
                    if (content.includes(mapKeyword.toLowerCase())) {
                        score += 3;
                        if (!matches.includes(mapKeyword)) matches.push(mapKeyword);
                    }
                }
            }
        }

        if (score > 0) {
            detected.set(industry, {
                industry,
                score,
                matches: matches.slice(0, 5),
                confidence: calculateConfidence(score)
            });
        }
    }

    // Sort by score (highest first)
    const sorted = Array.from(detected.values())
        .sort((a, b) => b.score - a.score);

    // Filter by minimum confidence
    const filtered = sorted.filter(item => item.confidence >= 0.3);

    // Limit to top industries
    const result = filtered.slice(0, 5);

    return result;
}

/**
 * Calculate confidence score based on detection score
 */
function calculateConfidence(score) {
    if (score >= 20) return 0.9;
    if (score >= 15) return 0.8;
    if (score >= 10) return 0.6;
    if (score >= 5) return 0.4;
    if (score >= 2) return 0.3;
    return 0.2;
}

/**
 * Generate industry recommendations based on document type
 */
function getDefaultIndustries(document) {
    const defaults = [];

    // Defaults based on document type
    if (document.documentType === 'Act') {
        defaults.push('government');
        defaults.push('critical infrastructure');
    } else if (document.documentType === 'Rule') {
        defaults.push('government');
        if (document.actName && document.actName.includes('Data Protection')) {
            defaults.push('cloud providers');
            defaults.push('e-commerce');
        }
    } else if (document.documentType === 'Guideline') {
        defaults.push('government');
        defaults.push('social media');
    }

    return defaults;
}

/**
 * Main enrichment function
 */
async function enrich(document, options = {}) {
    const {
        preserveExisting = true,
        minConfidence = 0.3
    } = options;

    // Start with existing industries if preserving
    let industries = [];
    if (preserveExisting && document.industries && Array.isArray(document.industries)) {
        industries = [...document.industries];
    }

    // Detect industries
    const detected = detectIndustries(document);

    // Add detected industries with confidence above threshold
    for (const item of detected) {
        if (item.confidence >= minConfidence) {
            const existing = industries.find(i => i.industry === item.industry);
            if (existing) {
                // Update existing
                existing.confidence = Math.max(existing.confidence, item.confidence);
                existing.matches = [...new Set([...existing.matches, ...item.matches])];
            } else {
                industries.push({
                    industry: item.industry,
                    confidence: item.confidence,
                    matches: item.matches
                });
            }
        }
    }

    // If no industries detected, add defaults
    if (industries.length === 0) {
        const defaults = getDefaultIndustries(document);
        for (const industry of defaults) {
            industries.push({
                industry,
                confidence: 0.3,
                matches: ['Default based on document type']
            });
        }
    }

    // Sort by confidence
    industries.sort((a, b) => b.confidence - a.confidence);

    // Limit to 5 industries
    if (industries.length > 5) {
        industries = industries.slice(0, 5);
    }

    return {
        ...document,
        industries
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
            console.warn(`[WARN] Failed to enrich industries for ${doc.id || 'unknown'}: ${error.message}`);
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
    console.log('  Industry Enrichment');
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
        const outputPath = inputPath.replace('.json', '.industries.json');
        fs.writeFileSync(outputPath, JSON.stringify(enriched, null, 2));
        
        console.log(`✅ Enriched ${documents.length} documents`);
        console.log(`📁 Output: ${outputPath}`);

        // Show sample
        if (enriched.length > 0) {
            const sample = enriched.find(d => d.industries && d.industries.length > 0);
            if (sample) {
                console.log('\n📋 Sample industry detection:');
                console.log(`   Document: ${sample.id}`);
                for (const industry of sample.industries.slice(0, 3)) {
                    console.log(`   ✓ ${industry.industry} (confidence: ${industry.confidence})`);
                    console.log(`     Matches: ${industry.matches.join(', ')}`);
                }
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
    detectIndustries,
    calculateConfidence,
    INDUSTRY_KEYWORDS,
    loadIndustryMap
};