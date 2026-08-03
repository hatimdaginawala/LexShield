// backend/scripts/enrichCompliance.js
const fs = require('fs');
const path = require('path');

/**
 * Load compliance rules from dictionary
 */
function loadComplianceRules() {
    const rulesPath = path.join(__dirname, '../knowledgebase/dictionary/complianceRules.json');
    if (fs.existsSync(rulesPath)) {
        try {
            const data = fs.readFileSync(rulesPath, 'utf-8');
            return JSON.parse(data);
        } catch (error) {
            console.warn(`[WARN] Failed to load compliance rules: ${error.message}`);
            return {};
        }
    }
    return {};
}

/**
 * Compliance control mapping for common legal concepts
 */
const CONTROL_MAPPING = {
    'data protection': [
        'Data Classification',
        'Consent Management',
        'Access Control',
        'Encryption',
        'Audit Logging',
        'Breach Notification',
        'Data Retention',
        'Data Erasure',
        'Privacy Impact Assessment'
    ],
    'cyber security': [
        'Firewall',
        'Intrusion Detection',
        'Antivirus',
        'Patch Management',
        'Vulnerability Assessment',
        'Access Control',
        'SIEM',
        'Incident Response',
        'Business Continuity',
        'Disaster Recovery'
    ],
    'identity theft': [
        'Multi-Factor Authentication',
        'Identity Verification',
        'Access Control',
        'Monitoring',
        'Fraud Detection',
        'Incident Reporting'
    ],
    'consent': [
        'Consent Management',
        'Notice Requirements',
        'Opt-in Mechanisms',
        'Withdrawal Mechanisms',
        'Consent Records'
    ],
    'privacy': [
        'Privacy Policy',
        'Data Collection Notice',
        'Data Subject Rights',
        'Privacy Impact Assessment',
        'Data Protection Officer',
        'Grievance Redressal'
    ],
    'encryption': [
        'Data Encryption at Rest',
        'Data Encryption in Transit',
        'Key Management',
        'Certificate Management'
    ],
    'access control': [
        'Role-Based Access Control',
        'Least Privilege Principle',
        'User Authentication',
        'Access Review',
        'Access Logging'
    ],
    'audit': [
        'Audit Logging',
        'Regular Audits',
        'Third-Party Audits',
        'Compliance Reporting'
    ],
    'incident response': [
        'Incident Response Plan',
        'Incident Classification',
        'Reporting Procedures',
        'Containment Procedures',
        'Recovery Procedures',
        'Lessons Learned'
    ],
    'breach': [
        'Breach Detection',
        'Breach Notification',
        'Breach Response',
        'Breach Records'
    ],
    'retention': [
        'Retention Policy',
        'Data Archival',
        'Data Disposal',
        'Retention Schedule'
    ]
};

/**
 * Generate compliance checklist for a document
 */
function generateComplianceChecklist(document) {
    const controls = new Set();
    const reasons = {};
    const rules = loadComplianceRules();

    // Check content for compliance keywords
    const content = (document.content || '').toLowerCase();
    const title = (document.title || '').toLowerCase();
    const keywords = (document.keywords || []).map(k => k.toLowerCase());

    // 1. Check based on content keywords
    for (const [concept, controlList] of Object.entries(CONTROL_MAPPING)) {
        const conceptLower = concept.toLowerCase();
        const foundInContent = content.includes(conceptLower);
        const foundInTitle = title.includes(conceptLower);
        const foundInKeywords = keywords.some(k => k.includes(conceptLower) || conceptLower.includes(k));

        if (foundInContent || foundInTitle || foundInKeywords) {
            for (const control of controlList) {
                controls.add(control);
                if (!reasons[control]) reasons[control] = [];
                if (foundInContent && !reasons[control].includes('Found in content')) {
                    reasons[control].push('Found in content');
                }
                if (foundInTitle && !reasons[control].includes('Found in title')) {
                    reasons[control].push('Found in title');
                }
                if (foundInKeywords && !reasons[control].includes('Found in keywords')) {
                    reasons[control].push('Found in keywords');
                }
            }
        }
    }

    // 2. Check based on section references
    if (document.section) {
        for (const [category, rule] of Object.entries(rules)) {
            if (rule.sections && Array.isArray(rule.sections)) {
                for (const section of rule.sections) {
                    if (document.section === section || document.section.startsWith(section)) {
                        for (const control of rule.controls) {
                            controls.add(control);
                            if (!reasons[control]) reasons[control] = [];
                            if (!reasons[control].includes(`Matched section ${section} in ${category}`)) {
                                reasons[control].push(`Matched section ${section} in ${category}`);
                            }
                        }
                    }
                }
            }
        }
    }

    // 3. Check based on act name
    if (document.actName) {
        for (const [category, rule] of Object.entries(rules)) {
            if (rule.acts && Array.isArray(rule.acts)) {
                for (const act of rule.acts) {
                    if (document.actName.toLowerCase().includes(act.toLowerCase())) {
                        for (const control of rule.controls) {
                            controls.add(control);
                            if (!reasons[control]) reasons[control] = [];
                            if (!reasons[control].includes(`Matched Act: ${act} in ${category}`)) {
                                reasons[control].push(`Matched Act: ${act} in ${category}`);
                            }
                        }
                    }
                }
            }
        }
    }

    // 4. Check based on offence types
    if (document.offenceType && Array.isArray(document.offenceType)) {
        for (const offence of document.offenceType) {
            const offenceLower = offence.toLowerCase();
            for (const [concept, controlList] of Object.entries(CONTROL_MAPPING)) {
                if (offenceLower.includes(concept) || concept.includes(offenceLower)) {
                    for (const control of controlList) {
                        controls.add(control);
                        if (!reasons[control]) reasons[control] = [];
                        if (!reasons[control].includes(`Matched offence: ${offence}`)) {
                            reasons[control].push(`Matched offence: ${offence}`);
                        }
                    }
                }
            }
        }
    }

    // 5. Add generic compliance items if none found
    if (controls.size === 0) {
        // Add default compliance items based on document type
        if (document.documentType === 'Act' || document.documentType === 'Rule') {
            controls.add('Compliance Documentation');
            controls.add('Legal Review');
            controls.add('Policy Implementation');
            reasons['Compliance Documentation'] = ['Default for legislation'];
            reasons['Legal Review'] = ['Default for legislation'];
            reasons['Policy Implementation'] = ['Default for legislation'];
        } else if (document.documentType === 'Guideline') {
            controls.add('Guideline Implementation');
            controls.add('Training and Awareness');
            reasons['Guideline Implementation'] = ['Default for guideline'];
            reasons['Training and Awareness'] = ['Default for guideline'];
        }
    }

    // Build compliance checklist
    const checklist = [];
    for (const control of controls) {
        checklist.push({
            control,
            applicable: true,
            evidenceRequired: true,
            priority: determinePriority(control, document),
            reason: reasons[control] || ['Automatically generated']
        });
    }

    // Sort by priority
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    checklist.sort((a, b) => (priorityOrder[a.priority] || 99) - (priorityOrder[b.priority] || 99));

    return checklist;
}

/**
 * Determine priority of a compliance control
 */
function determinePriority(control, document) {
    const highPriorityControls = [
        'Consent Management', 'Access Control', 'Encryption', 'Breach Notification',
        'Incident Response', 'Multi-Factor Authentication', 'Privacy Impact Assessment'
    ];
    
    const criticalControls = [
        'Breach Notification', 'Incident Response', 'Data Erasure'
    ];

    // Check if document mentions this control in content
    const content = (document.content || '').toLowerCase();
    const controlLower = control.toLowerCase();

    // High priority if mentioned in content
    if (content.includes(controlLower)) {
        if (criticalControls.includes(control)) {
            return 'critical';
        }
        if (highPriorityControls.includes(control)) {
            return 'high';
        }
        return 'medium';
    }

    // Check offence severity
    if (document.severity === 'critical' || document.severity === 'high') {
        if (criticalControls.includes(control)) {
            return 'critical';
        }
        if (highPriorityControls.includes(control)) {
            return 'high';
        }
    }

    // Default priority
    if (criticalControls.includes(control)) return 'high';
    if (highPriorityControls.includes(control)) return 'medium';
    return 'low';
}

/**
 * Main enrichment function
 */
async function enrich(document, options = {}) {
    const {
        preserveExisting = true
    } = options;

    // Start with existing compliance checklist if preserving
    let complianceChecklist = [];
    if (preserveExisting && document.complianceChecklist && Array.isArray(document.complianceChecklist)) {
        complianceChecklist = [...document.complianceChecklist];
    }

    // Generate new compliance checklist
    const generatedChecklist = generateComplianceChecklist(document);

    // Merge and deduplicate
    const existingControls = new Set(complianceChecklist.map(c => c.control));
    for (const item of generatedChecklist) {
        if (!existingControls.has(item.control)) {
            complianceChecklist.push(item);
            existingControls.add(item.control);
        }
    }

    return {
        ...document,
        complianceChecklist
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
            console.warn(`[WARN] Failed to enrich compliance for ${doc.id || 'unknown'}: ${error.message}`);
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
    console.log('  Compliance Enrichment');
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
        const outputPath = inputPath.replace('.json', '.compliance.json');
        fs.writeFileSync(outputPath, JSON.stringify(enriched, null, 2));
        
        console.log(`✅ Enriched ${documents.length} documents`);
        console.log(`📁 Output: ${outputPath}`);

        // Show sample
        if (enriched.length > 0) {
            const sample = enriched.find(d => d.complianceChecklist && d.complianceChecklist.length > 0);
            if (sample) {
                console.log('\n📋 Sample compliance checklist:');
                console.log(`   Document: ${sample.id}`);
                for (const item of sample.complianceChecklist.slice(0, 5)) {
                    console.log(`   ✓ ${item.control} (${item.priority})`);
                    console.log(`     Reason: ${item.reason.join('; ')}`);
                }
                if (sample.complianceChecklist.length > 5) {
                    console.log(`   ... and ${sample.complianceChecklist.length - 5} more`);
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
    generateComplianceChecklist,
    determinePriority,
    CONTROL_MAPPING,
    loadComplianceRules
};