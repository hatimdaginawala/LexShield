// backend/scripts/enrichSeverity.js
const fs = require('fs');
const path = require('path');

/**
 * Severity scoring configuration
 */
const SEVERITY_CONFIG = {
    // Punishment-based scoring
    punishment: {
        'life imprisonment': { score: 100, severity: 'critical', priority: 'critical' },
        'imprisonment up to 10 years': { score: 85, severity: 'critical', priority: 'critical' },
        'imprisonment up to 7 years': { score: 80, severity: 'high', priority: 'high' },
        'imprisonment up to 5 years': { score: 70, severity: 'high', priority: 'high' },
        'imprisonment up to 3 years': { score: 60, severity: 'high', priority: 'high' },
        'imprisonment up to 2 years': { score: 50, severity: 'medium', priority: 'medium' },
        'imprisonment': { score: 40, severity: 'medium', priority: 'medium' },
        'fine up to 10 lakh': { score: 35, severity: 'medium', priority: 'medium' },
        'fine up to 5 lakh': { score: 30, severity: 'medium', priority: 'medium' },
        'fine up to 2 lakh': { score: 25, severity: 'low', priority: 'low' },
        'fine up to 1 lakh': { score: 20, severity: 'low', priority: 'low' },
        'compensation': { score: 15, severity: 'low', priority: 'low' }
    },

    // Offence type scoring
    offenceTypes: {
        'cyber terrorism': { score: 100, severity: 'critical', priority: 'critical' },
        'national security': { score: 95, severity: 'critical', priority: 'critical' },
        'critical infrastructure': { score: 90, severity: 'critical', priority: 'critical' },
        'hacking': { score: 75, severity: 'high', priority: 'high' },
        'financial fraud': { score: 70, severity: 'high', priority: 'high' },
        'identity theft': { score: 65, severity: 'high', priority: 'high' },
        'data breach': { score: 60, severity: 'high', priority: 'high' },
        'privacy violation': { score: 50, severity: 'medium', priority: 'medium' },
        'cyberstalking': { score: 45, severity: 'medium', priority: 'medium' },
        'obscene content': { score: 40, severity: 'medium', priority: 'medium' },
        'defamation': { score: 35, severity: 'medium', priority: 'medium' },
        'copyright infringement': { score: 30, severity: 'low', priority: 'low' },
        'spamming': { score: 25, severity: 'low', priority: 'low' }
    },

    // Act-based scoring
    acts: {
        'Digital Personal Data Protection Act, 2023': { score: 70, severity: 'high', priority: 'high' },
        'Information Technology Act, 2000': { score: 65, severity: 'high', priority: 'high' },
        'CERT-In Directions': { score: 60, severity: 'high', priority: 'high' }
    },

    // Section-based scoring
    sections: {
        '66F': { score: 100, severity: 'critical', priority: 'critical' },
        '70': { score: 90, severity: 'critical', priority: 'critical' },
        '66': { score: 75, severity: 'high', priority: 'high' },
        '66C': { score: 70, severity: 'high', priority: 'high' },
        '66D': { score: 70, severity: 'high', priority: 'high' },
        '43A': { score: 65, severity: 'high', priority: 'high' },
        '66E': { score: 55, severity: 'medium', priority: 'medium' },
        '67': { score: 50, severity: 'medium', priority: 'medium' },
        '67A': { score: 55, severity: 'medium', priority: 'medium' },
        '72': { score: 45, severity: 'medium', priority: 'medium' },
        '71': { score: 35, severity: 'medium', priority: 'medium' },
        '65': { score: 40, severity: 'medium', priority: 'medium' }
    }
};

/**
 * Keyword mapping to severity factors
 */
const SEVERITY_KEYWORDS = {
    'critical': [
        'life imprisonment', 'death', 'terrorism', 'national security',
        'sovereignty', 'critical infrastructure', 'nuclear', 'cyber terrorism'
    ],
    'high': [
        'imprisonment', 'hacking', 'identity theft', 'financial fraud',
        'data breach', 'ransomware', 'malware', 'phishing', 'cyber attack'
    ],
    'medium': [
        'privacy', 'stalking', 'harassment', 'obscene', 'defamation',
        'copyright', 'trademark', 'infringement', 'digital signature'
    ],
    'low': [
        'spam', 'advertising', 'misrepresentation', 'minor', 'technical violation'
    ]
};

/**
 * Calculate severity score for a document
 */
function calculateSeverityScore(document) {
    let totalScore = 0;
    const factors = [];

    // 1. Check punishment
    if (document.punishment) {
        const punishmentLower = document.punishment.toLowerCase();
        for (const [key, config] of Object.entries(SEVERITY_CONFIG.punishment)) {
            if (punishmentLower.includes(key.toLowerCase())) {
                totalScore += config.score;
                factors.push({
                    type: 'punishment',
                    description: `Punishment: ${document.punishment}`,
                    score: config.score
                });
                break;
            }
        }
        // If no exact match, check for generic terms
        if (factors.length === 0) {
            if (punishmentLower.includes('imprisonment') || punishmentLower.includes('jail')) {
                totalScore += 50;
                factors.push({
                    type: 'punishment',
                    description: `Punishment: ${document.punishment}`,
                    score: 50
                });
            }
            if (punishmentLower.includes('fine') || punishmentLower.includes('penalty')) {
                totalScore += 25;
                factors.push({
                    type: 'punishment',
                    description: `Punishment: ${document.punishment}`,
                    score: 25
                });
            }
        }
    }

    // 2. Check offence types
    if (document.offenceType && Array.isArray(document.offenceType)) {
        let offenceScore = 0;
        for (const offence of document.offenceType) {
            const offenceLower = offence.toLowerCase();
            for (const [key, config] of Object.entries(SEVERITY_CONFIG.offenceTypes)) {
                if (offenceLower.includes(key.toLowerCase()) || key.includes(offenceLower)) {
                    const individualScore = config.score;
                    if (individualScore > offenceScore) {
                        offenceScore = individualScore;
                    }
                }
            }
        }
        if (offenceScore > 0) {
            totalScore += offenceScore;
            factors.push({
                type: 'offence',
                description: `Offence type: ${document.offenceType.join(', ')}`,
                score: offenceScore
            });
        }
    }

    // 3. Check section
    if (document.section) {
        const sectionStr = document.section.toString();
        // Check exact matches with part suffixes
        const baseSection = sectionStr.replace(/-PART[0-9]+$/, '');
        for (const [key, config] of Object.entries(SEVERITY_CONFIG.sections)) {
            if (baseSection === key || baseSection.startsWith(key)) {
                totalScore += config.score;
                factors.push({
                    type: 'section',
                    description: `Section: ${document.section}`,
                    score: config.score
                });
                break;
            }
        }
    }

    // 4. Check act name
    if (document.actName) {
        for (const [key, config] of Object.entries(SEVERITY_CONFIG.acts)) {
            if (document.actName.includes(key) || key.includes(document.actName)) {
                totalScore += config.score;
                factors.push({
                    type: 'act',
                    description: `Act: ${document.actName}`,
                    score: config.score
                });
                break;
            }
        }
    }

    // 5. Check content for severity keywords
    const content = (document.content || '').toLowerCase();
    for (const [severity, keywords] of Object.entries(SEVERITY_KEYWORDS)) {
        let keywordScore = 0;
        for (const keyword of keywords) {
            const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
            const count = (content.match(regex) || []).length;
            if (count > 0) {
                keywordScore += count * 10;
            }
        }
        if (keywordScore > 0) {
            const normalizedScore = Math.min(keywordScore, 50);
            totalScore += normalizedScore;
            factors.push({
                type: 'content_keyword',
                description: `Found "${severity}" severity keywords in content`,
                score: normalizedScore
            });
            break;
        }
    }

    // 6. Check keywords array
    if (document.keywords && Array.isArray(document.keywords)) {
        for (const keyword of document.keywords) {
            const keywordLower = keyword.toLowerCase();
            for (const [severity, keywords] of Object.entries(SEVERITY_KEYWORDS)) {
                for (const sevKeyword of keywords) {
                    if (keywordLower.includes(sevKeyword) || sevKeyword.includes(keywordLower)) {
                        totalScore += 15;
                        factors.push({
                            type: 'keyword',
                            description: `Keyword: ${keyword}`,
                            score: 15
                        });
                        break;
                    }
                }
            }
        }
    }

    // 7. Check imprisonment mention in content (bonus)
    if (content.includes('imprisonment') || content.includes('jail') || content.includes('prison')) {
        totalScore += 20;
        factors.push({
            type: 'content_imprisonment',
            description: 'Document mentions imprisonment',
            score: 20
        });
    }

    // 8. Check fine mention in content
    if (content.includes('fine') && content.match(/\d+\s*(?:lakh|crore|rupees)/)) {
        totalScore += 10;
        factors.push({
            type: 'content_fine',
            description: 'Document mentions monetary penalties',
            score: 10
        });
    }

    // Normalize score to 0-100
    totalScore = Math.min(totalScore, 100);

    return {
        score: Math.round(totalScore),
        factors: factors.slice(0, 5) // Keep top 5 factors
    };
}

/**
 * Determine severity level from score
 */
function determineSeverity(score) {
    if (score >= 80) return { severity: 'critical', priority: 'critical', risk: 'Extreme' };
    if (score >= 60) return { severity: 'high', priority: 'high', risk: 'High' };
    if (score >= 40) return { severity: 'medium', priority: 'medium', risk: 'Moderate' };
    return { severity: 'low', priority: 'low', risk: 'Low' };
}

/**
 * Main enrichment function
 */
async function enrich(document, options = {}) {
    const {
        preserveExisting = true
    } = options;

    // Start with existing severity if preserving
    let severity = document.severity || null;
    let priority = document.priority || null;
    let riskLevel = document.riskLevel || null;
    let severityScore = document.severityScore || null;
    let severityFactors = document.severityFactors || [];

    if (!preserveExisting || !severity) {
        // Calculate severity
        const result = calculateSeverityScore(document);
        severityScore = result.score;
        severityFactors = result.factors;

        const severityData = determineSeverity(severityScore);
        severity = severityData.severity;
        priority = severityData.priority;
        riskLevel = severityData.risk;
    }

    return {
        ...document,
        severity,
        priority,
        riskLevel,
        severityScore,
        severityFactors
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
            console.warn(`[WARN] Failed to enrich severity for ${doc.id || 'unknown'}: ${error.message}`);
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
    console.log('  Severity Enrichment');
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
        const outputPath = inputPath.replace('.json', '.severity.json');
        fs.writeFileSync(outputPath, JSON.stringify(enriched, null, 2));
        
        console.log(`✅ Enriched ${documents.length} documents`);
        console.log(`📁 Output: ${outputPath}`);

        // Show summary
        const severityCounts = {};
        for (const doc of enriched) {
            if (doc.severity) {
                severityCounts[doc.severity] = (severityCounts[doc.severity] || 0) + 1;
            }
        }

        console.log('\n📊 Severity Distribution:');
        for (const [severity, count] of Object.entries(severityCounts)) {
            const emoji = severity === 'critical' ? '🔴' : severity === 'high' ? '🟠' : severity === 'medium' ? '🟡' : '🟢';
            console.log(`   ${emoji} ${severity}: ${count} documents`);
        }

        // Show sample
        if (enriched.length > 0) {
            const sample = enriched.find(d => d.severityScore > 0);
            if (sample) {
                console.log('\n📋 Sample severity calculation:');
                console.log(`   Document: ${sample.id}`);
                console.log(`   Severity: ${sample.severity} (score: ${sample.severityScore})`);
                console.log(`   Priority: ${sample.priority}`);
                console.log(`   Risk Level: ${sample.riskLevel}`);
                console.log('   Factors:');
                for (const factor of sample.severityFactors || []) {
                    console.log(`     - ${factor.description} (+${factor.score})`);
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
    calculateSeverityScore,
    determineSeverity,
    SEVERITY_CONFIG,
    SEVERITY_KEYWORDS
};