// backend/scripts/mergeKnowledgeBase.js
const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');

/**
 * Configuration
 */
const CONFIG = {
    rawPath: path.join(__dirname, '../knowledgebase/raw/cyberLawKnowledgeBase.json'),
    buildPath: path.join(__dirname, '../knowledgebase/build/cyberLawKnowledgeBase.enriched.json'),
    tempDir: path.join(__dirname, '../knowledgebase/temp'),
    logsDir: path.join(__dirname, '../knowledgebase/logs'),
    enrichmentFiles: [
        'keywords',
        'searchTerms',
        'relationships',
        'compliance',
        'securityControls',
        'industries',
        'severity',
        'examples',
        'questions',
        'embeddingText',
        'metadata'
    ]
};

/**
 * Ensure directories exist
 */
function ensureDirectories() {
    const dirs = [CONFIG.tempDir, CONFIG.logsDir];
    for (const dir of dirs) {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    }
}

/**
 * Load a JSON file if it exists
 */
function loadJSON(filePath) {
    if (fs.existsSync(filePath)) {
        try {
            const data = fs.readFileSync(filePath, 'utf-8');
            return JSON.parse(data);
        } catch (error) {
            console.warn(`[WARN] Failed to load ${filePath}: ${error.message}`);
            return null;
        }
    }
    return null;
}

/**
 * Save JSON file
 */
function saveJSON(filePath, data) {
    try {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error(`[ERROR] Failed to save ${filePath}: ${error.message}`);
        return false;
    }
}

/**
 * Merge documents from source into base
 */
function mergeDocuments(base, source, fields = null) {
    if (!base || !source || !Array.isArray(base) || !Array.isArray(source)) {
        return base;
    }

    // Create index of base documents by ID
    const baseIndex = {};
    for (const doc of base) {
        const id = doc.id || doc.documentId;
        if (id) {
            baseIndex[id] = doc;
        }
    }

    // Merge source documents into base
    for (const sourceDoc of source) {
        const id = sourceDoc.id || sourceDoc.documentId;
        if (!id) continue;

        if (baseIndex[id]) {
            // Merge fields
            const targetDoc = baseIndex[id];
            const sourceKeys = Object.keys(sourceDoc);
            for (const key of sourceKeys) {
                // Skip if fields list is provided and key not in list
                if (fields && !fields.includes(key)) continue;
                // Skip if value is undefined or null
                if (sourceDoc[key] === undefined || sourceDoc[key] === null) continue;
                // Skip if it's a document ID field (already exists)
                if (key === 'id' || key === 'documentId') continue;

                // If both are objects, merge deeply
                if (typeof targetDoc[key] === 'object' && typeof sourceDoc[key] === 'object' && 
                    !Array.isArray(targetDoc[key]) && !Array.isArray(sourceDoc[key])) {
                    targetDoc[key] = { ...targetDoc[key], ...sourceDoc[key] };
                } else {
                    targetDoc[key] = sourceDoc[key];
                }
            }
        } else {
            // This should not happen - source document not in base
            console.warn(`[WARN] Document ${id} not found in base, adding`);
            base.push({ ...sourceDoc });
        }
    }

    return base;
}

/**
 * Validate merged document
 */
function validateMergedDocument(doc, index) {
    const issues = [];
    const id = doc.id || doc.documentId || `document_${index}`;

    // Check required fields
    const requiredFields = ['id', 'documentName', 'documentType', 'content', 'embeddingText'];
    for (const field of requiredFields) {
        if (!doc[field]) {
            issues.push(`Missing required field: ${field}`);
        }
    }

    // Check that enrichment was applied
    const enrichmentFields = [
        'keywords', 'searchTerms', 'relationships', 'complianceChecklist',
        'securityControls', 'industries', 'severity', 'examples', 'questions',
        'metadata'
    ];
    let enrichmentCount = 0;
    for (const field of enrichmentFields) {
        if (doc[field] && (Array.isArray(doc[field]) ? doc[field].length > 0 : true)) {
            enrichmentCount++;
        }
    }

    if (enrichmentCount < 5) {
        issues.push(`Low enrichment count: ${enrichmentCount}/${enrichmentFields.length}`);
    }

    return { id, issues, enrichmentCount };
}

/**
 * Main merge function
 */
async function mergeKnowledgeBase(options = {}) {
    const {
        outputPath = CONFIG.buildPath,
        rawPath = CONFIG.rawPath,
        validate = true,
        backup = true
    } = options;

    const startTime = performance.now();
    console.log('\n========================================');
    console.log('  Knowledge Base Merge');
    console.log('========================================\n');

    // Ensure directories exist
    ensureDirectories();

    // Step 1: Load raw knowledge base
    console.log('Step 1: Loading raw knowledge base...');
    const raw = loadJSON(rawPath);
    if (!raw) {
        throw new Error(`Failed to load raw knowledge base: ${rawPath}`);
    }
    console.log(`   ✅ Loaded ${raw.length} documents`);

    // Step 2: Create backup of existing enriched file
    if (backup && fs.existsSync(outputPath)) {
        const backupPath = outputPath.replace('.json', '.backup.json');
        fs.copyFileSync(outputPath, backupPath);
        console.log(`   ✅ Backup created: ${backupPath}`);
    }

    // Step 3: Merge all enrichment files
    console.log('\nStep 2: Merging enrichment files...');
    let merged = raw.map(doc => ({ ...doc }));

    const mergeResults = [];
    for (const enrichmentType of CONFIG.enrichmentFiles) {
        const filePath = path.join(CONFIG.tempDir, `${enrichmentType}.json`);
        if (fs.existsSync(filePath)) {
            console.log(`   Processing: ${enrichmentType}...`);
            const enrichmentData = loadJSON(filePath);
            if (enrichmentData && Array.isArray(enrichmentData)) {
                const fieldMap = {
                    'keywords': ['keywords'],
                    'searchTerms': ['searchTerms'],
                    'relationships': ['relationships'],
                    'compliance': ['complianceChecklist'],
                    'securityControls': ['securityControls'],
                    'industries': ['industries'],
                    'severity': ['severity', 'priority', 'riskLevel', 'severityScore', 'severityFactors'],
                    'examples': ['examples'],
                    'questions': ['questions'],
                    'embeddingText': ['embeddingText', 'embeddingQuality'],
                    'metadata': ['metadata']
                };
                const fields = fieldMap[enrichmentType] || null;
                merged = mergeDocuments(merged, enrichmentData, fields);
                mergeResults.push({
                    type: enrichmentType,
                    documents: enrichmentData.length,
                    fields: fields ? fields.join(', ') : 'all'
                });
                console.log(`      ✅ Merged ${enrichmentData.length} documents`);
            } else {
                console.log(`      ⚠️ No valid data found in ${enrichmentType}`);
            }
        } else {
            console.log(`      ⚠️ File not found: ${enrichmentType}.json`);
        }
    }

    // Step 4: Validate merged documents
    if (validate) {
        console.log('\nStep 3: Validating merged documents...');
        let validCount = 0;
        let issueCount = 0;
        const issues = [];

        for (let i = 0; i < merged.length; i++) {
            const doc = merged[i];
            const result = validateMergedDocument(doc, i);
            if (result.issues.length === 0) {
                validCount++;
            } else {
                issueCount++;
                if (issues.length < 10) {
                    issues.push({
                        id: result.id,
                        issues: result.issues,
                        enrichmentCount: result.enrichmentCount
                    });
                }
            }
        }

        console.log(`   ✅ Valid documents: ${validCount}`);
        console.log(`   ⚠️ Issues found: ${issueCount}`);
        if (issues.length > 0) {
            console.log('   Sample issues:');
            for (const issue of issues.slice(0, 3)) {
                console.log(`     - ${issue.id}: ${issue.issues.join('; ')}`);
            }
            if (issues.length > 3) {
                console.log(`     ... and ${issues.length - 3} more`);
            }
        }
    }

    // Step 5: Save merged output
    console.log('\nStep 4: Saving merged knowledge base...');
    const saved = saveJSON(outputPath, merged);
    if (!saved) {
        throw new Error('Failed to save merged knowledge base');
    }
    console.log(`   ✅ Saved to: ${outputPath}`);

    // Step 6: Generate summary
    const elapsed = ((performance.now() - startTime) / 1000).toFixed(2);
    const summary = {
        'Total Documents': merged.length,
        'Enrichment Files Merged': mergeResults.length,
        'Output File': path.basename(outputPath),
        'Time': `${elapsed}s`
    };

    console.log('\n============================================================');
    console.log('  MERGE SUMMARY');
    console.log('============================================================');
    for (const [key, value] of Object.entries(summary)) {
        console.log(`  ${key}: ${value}`);
    }
    console.log('============================================================');

    // Show enrichment file details
    console.log('\n  Enrichment Files:');
    for (const result of mergeResults) {
        console.log(`    - ${result.type}: ${result.documents} documents (${result.fields})`);
    }

    console.log('\n✅ Merge completed successfully!');

    return {
        success: true,
        totalDocuments: merged.length,
        outputPath: outputPath,
        mergeResults: mergeResults,
        elapsed: elapsed
    };
}

/**
 * CLI execution
 */
async function main() {
    const args = process.argv.slice(2);
    const options = {
        outputPath: args.find(arg => arg.startsWith('--output='))?.split('=')[1] || CONFIG.buildPath,
        rawPath: args.find(arg => arg.startsWith('--raw='))?.split('=')[1] || CONFIG.rawPath,
        validate: !args.includes('--skip-validation'),
        backup: !args.includes('--no-backup')
    };

    try {
        const result = await mergeKnowledgeBase(options);
        process.exit(0);
    } catch (error) {
        console.error(`\n❌ Merge failed: ${error.message}`);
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
    mergeKnowledgeBase,
    mergeDocuments,
    validateMergedDocument,
    CONFIG
};