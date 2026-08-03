// backend/scripts/enrichSecurityControls.js
const fs = require('fs');
const path = require('path');

/**
 * Load security controls from dictionary
 */
function loadSecurityControls() {
    const controlsPath = path.join(__dirname, '../knowledgebase/dictionary/securityControls.json');
    if (fs.existsSync(controlsPath)) {
        try {
            const data = fs.readFileSync(controlsPath, 'utf-8');
            return JSON.parse(data);
        } catch (error) {
            console.warn(`[WARN] Failed to load security controls: ${error.message}`);
            return { controls: {} };
        }
    }
    return { controls: {} };
}

/**
 * Security control keywords mapping
 */
const CONTROL_KEYWORDS = {
    'access_control': [
        'access', 'authorization', 'permission', 'privilege', 'role', 'identity',
        'authentication', 'login', 'password', 'MFA', '2FA', 'biometric',
        'least privilege', 'need to know', 'segregation of duties'
    ],
    'encryption': [
        'encryption', 'encrypt', 'decrypt', 'cipher', 'cryptography', 'AES',
        'RSA', 'public key', 'private key', 'secure storage', 'data in transit',
        'data at rest', 'SSL', 'TLS', 'certificate'
    ],
    'firewall': [
        'firewall', 'network security', 'perimeter', 'gateway', 'proxy',
        'nextgen firewall', 'WAF', 'web application firewall'
    ],
    'intrusion_detection': [
        'intrusion', 'detection', 'prevention', 'IDS', 'IPS', 'NDR', 'XDR',
        'monitoring', 'alert', 'anomaly', 'suspicious activity'
    ],
    'password_policy': [
        'password', 'passphrase', 'credential', 'authentication', 'expiry',
        'complexity', 'rotation', 'password policy', 'password management'
    ],
    'audit_logging': [
        'audit', 'log', 'logging', 'monitor', 'track', 'record', 'SIEM',
        'audit trail', 'compliance', 'forensic', 'investigation'
    ],
    'backup': [
        'backup', 'recovery', 'disaster recovery', 'business continuity',
        'restore', 'archive', 'retention', 'off-site', 'backup policy'
    ],
    'data_classification': [
        'classification', 'data sensitivity', 'confidential', 'restricted',
        'internal use', 'public', 'labeling', 'data inventory'
    ],
    'mfa': [
        'multi-factor', 'MFA', '2FA', 'two-factor', 'authenticator',
        'biometric', 'hardware token', 'OTP', 'one-time password'
    ],
    'patch_management': [
        'patch', 'update', 'vulnerability', 'fix', 'remediation',
        'software update', 'security patch', 'CVE', 'patching policy'
    ],
    'siem': [
        'SIEM', 'security information', 'event management', 'correlation',
        'real-time monitoring', 'threat detection', 'incident alerting'
    ],
    'zero_trust': [
        'zero trust', 'never trust', 'always verify', 'micro-segmentation',
        'continuous verification', 'least privilege', 'ZTA'
    ],
    'incident_response': [
        'incident response', 'IR', 'breach response', 'containment',
        'eradication', 'recovery', 'lessons learned', 'IR plan'
    ],
    'vendor_risk': [
        'vendor', 'third-party', 'supplier', 'outsource', 'contract',
        'risk assessment', 'due diligence', 'vendor management'
    ],
    'awareness_training': [
        'training', 'awareness', 'education', 'employee', 'phishing simulation',
        'security awareness', 'user training', 'security culture'
    ]
};

/**
 * Determine if a control is applicable to a document
 */
function isControlApplicable(controlId, controlData, document) {
    const content = (document.content || '').toLowerCase();
    const title = (document.title || '').toLowerCase();
    const keywords = (document.keywords || []).map(k => k.toLowerCase());
    const actName = (document.actName || '').toLowerCase();

    // Check keywords
    const controlKeywords = CONTROL_KEYWORDS[controlId] || [];
    for (const keyword of controlKeywords) {
        const keywordLower = keyword.toLowerCase();
        // Check in content
        if (content.includes(keywordLower)) return true;
        // Check in title
        if (title.includes(keywordLower)) return true;
        // Check in keywords
        if (keywords.some(k => k.includes(keywordLower) || keywordLower.includes(k))) return true;
        // Check in act name
        if (actName.includes(keywordLower)) return true;
    }

    // Check for explicit control references in content
    if (controlData.examples) {
        for (const example of controlData.examples) {
            const exampleLower = example.toLowerCase();
            if (content.includes(exampleLower)) return true;
        }
    }

    return false;
}

/**
 * Generate security controls for a document
 */
function generateSecurityControls(document) {
    const controls = [];
    const controlsData = loadSecurityControls();

    // If no controls data, use default mapping
    if (Object.keys(controlsData.controls || {}).length === 0) {
        // Use embedded control definitions
        const defaultControls = {
            'access_control': {
                name: 'Access Control',
                description: 'Implement role-based access control (RBAC) and least privilege principle',
                examples: ['RBAC', 'MFA', 'SSO', 'IAM']
            },
            'encryption': {
                name: 'Encryption',
                description: 'Encrypt data at rest and in transit using strong encryption algorithms',
                examples: ['AES-256', 'TLS 1.3', 'End-to-end encryption']
            },
            'firewall': {
                name: 'Firewall',
                description: 'Deploy firewalls to protect network perimeters and internal networks',
                examples: ['NextGen Firewall', 'WAF', 'Network Firewall']
            }
        };
        controlsData.controls = defaultControls;
    }

    const controlEntries = Object.entries(controlsData.controls || {});

    for (const [controlId, controlData] of controlEntries) {
        const applicable = isControlApplicable(controlId, controlData, document);

        const control = {
            id: controlId,
            name: controlData.name || controlId.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
            description: controlData.description || '',
            applicable,
            examples: controlData.examples || [],
            priority: determineControlPriority(controlId, document),
            status: 'recommended',
            implementation: controlData.implementation || 'To be implemented'
        };

        controls.push(control);
    }

    // If no controls are applicable, add default security controls
    if (controls.filter(c => c.applicable).length === 0) {
        // Add basic security controls based on document type
        if (document.documentType === 'Act' || document.documentType === 'Rule') {
            const defaultControls = ['access_control', 'encryption', 'audit_logging', 'incident_response'];
            for (const id of defaultControls) {
                const controlData = controlsData.controls[id] || {};
                controls.push({
                    id,
                    name: controlData.name || id.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                    description: controlData.description || 'Default security control',
                    applicable: true,
                    examples: controlData.examples || [],
                    priority: 'medium',
                    status: 'recommended',
                    implementation: controlData.implementation || 'To be implemented'
                });
            }
        }
    }

    // Sort by priority
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    controls.sort((a, b) => (priorityOrder[a.priority] || 99) - (priorityOrder[b.priority] || 99));

    return controls;
}

/**
 * Determine priority of a security control
 */
function determineControlPriority(controlId, document) {
    const content = (document.content || '').toLowerCase();
    const severity = document.severity || 'medium';

    // Critical controls
    const criticalControls = ['incident_response', 'breach_response', 'backup', 'encryption'];
    if (criticalControls.includes(controlId)) {
        return 'critical';
    }

    // High priority controls
    const highControls = ['access_control', 'authentication', 'mfa', 'firewall', 'intrusion_detection'];
    if (highControls.includes(controlId)) {
        return 'high';
    }

    // Check if mentioned in content
    const controlKeywords = CONTROL_KEYWORDS[controlId] || [];
    for (const keyword of controlKeywords) {
        if (content.includes(keyword.toLowerCase())) {
            return 'medium';
        }
    }

    // Default
    return 'low';
}

/**
 * Main enrichment function
 */
async function enrich(document, options = {}) {
    const {
        preserveExisting = true
    } = options;

    // Start with existing security controls if preserving
    let securityControls = [];
    if (preserveExisting && document.securityControls && Array.isArray(document.securityControls)) {
        securityControls = [...document.securityControls];
    }

    // Generate new security controls
    const generatedControls = generateSecurityControls(document);

    // Merge and deduplicate
    const existingIds = new Set(securityControls.map(c => c.id));
    for (const control of generatedControls) {
        if (!existingIds.has(control.id)) {
            securityControls.push(control);
            existingIds.add(control.id);
        } else {
            // Update existing if newer has higher priority
            const existing = securityControls.find(c => c.id === control.id);
            if (existing && priorityOrder(control.priority) < priorityOrder(existing.priority)) {
                existing.priority = control.priority;
                existing.status = control.status;
            }
        }
    }

    return {
        ...document,
        securityControls
    };
}

/**
 * Helper function for priority order
 */
function priorityOrder(priority) {
    const order = { critical: 0, high: 1, medium: 2, low: 3 };
    return order[priority] || 99;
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
            console.warn(`[WARN] Failed to enrich security controls for ${doc.id || 'unknown'}: ${error.message}`);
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
    console.log('  Security Controls Enrichment');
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
        const outputPath = inputPath.replace('.json', '.security.json');
        fs.writeFileSync(outputPath, JSON.stringify(enriched, null, 2));
        
        console.log(`✅ Enriched ${documents.length} documents`);
        console.log(`📁 Output: ${outputPath}`);

        // Show sample
        if (enriched.length > 0) {
            const sample = enriched.find(d => d.securityControls && d.securityControls.length > 0);
            if (sample) {
                console.log('\n📋 Sample security controls:');
                console.log(`   Document: ${sample.id}`);
                const applicableControls = sample.securityControls.filter(c => c.applicable);
                for (const control of applicableControls.slice(0, 5)) {
                    console.log(`   ✓ ${control.name} (${control.priority})`);
                    console.log(`     ${control.description}`);
                }
                if (applicableControls.length > 5) {
                    console.log(`   ... and ${applicableControls.length - 5} more`);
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
    generateSecurityControls,
    isControlApplicable,
    determineControlPriority,
    CONTROL_KEYWORDS,
    loadSecurityControls
};