// backend/scripts/buildKnowledgeBase.js
const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');

// Import enrichment modules - FIXED import
const validateModule = require('./validateKnowledgeBase');
// If validateKnowledgeBase is exported as a method
const validateKnowledgeBase = validateModule.validateKnowledgeBase || validateModule;

const enrichKeywords = require('./enrichKeywords');
const enrichSearchTerms = require('./enrichSearchTerms');
const enrichRelationships = require('./enrichRelationships');
const enrichCompliance = require('./enrichCompliance');
const enrichSecurityControls = require('./enrichSecurityControls');
const enrichIndustries = require('./enrichIndustries');
const enrichSeverity = require('./enrichSeverity');
const enrichExamples = require('./enrichExamples');
const enrichQuestions = require('./enrichQuestions');
const enrichEmbeddingText = require('./enrichEmbeddingText');
const enrichMetadata = require('./enrichMetadata');

// Configuration
const CONFIG = {
  inputPath: path.join(__dirname, '../knowledgebase/raw/cyberLawKnowledgeBase.json'),
  outputPath: path.join(__dirname, '../knowledgebase/build/cyberLawKnowledgeBase.enriched.json'),
  logPath: path.join(__dirname, '../knowledgebase/logs/build.log'),
  backupPath: path.join(__dirname, '../knowledgebase/build/cyberLawKnowledgeBase.enriched.backup.json'),
  tempPath: path.join(__dirname, '../knowledgebase/temp'),
  batchSize: 50
};

// Ensure temp directory exists
if (!fs.existsSync(CONFIG.tempPath)) {
  fs.mkdirSync(CONFIG.tempPath, { recursive: true });
}

// Logger
class Logger {
  constructor() {
    this.logs = [];
    this.startTime = performance.now();
  }

  info(message, data = null) {
    const entry = { type: 'info', message, data, timestamp: new Date().toISOString() };
    this.logs.push(entry);
    console.log(`[INFO] ${message}`);
    if (data) console.log(`       ${JSON.stringify(data, null, 2)}`);
  }

  warn(message, data = null) {
    const entry = { type: 'warn', message, data, timestamp: new Date().toISOString() };
    this.logs.push(entry);
    console.log(`[WARN] ${message}`);
    if (data) console.log(`       ${JSON.stringify(data, null, 2)}`);
  }

  error(message, data = null) {
    const entry = { type: 'error', message, data, timestamp: new Date().toISOString() };
    this.logs.push(entry);
    console.error(`[ERROR] ${message}`);
    if (data) console.error(`        ${JSON.stringify(data, null, 2)}`);
  }

  summary(data) {
    const entry = { type: 'summary', data, timestamp: new Date().toISOString() };
    this.logs.push(entry);
    console.log('\n' + '='.repeat(60));
    console.log('  BUILD SUMMARY');
    console.log('='.repeat(60));
    for (const [key, value] of Object.entries(data)) {
      console.log(`  ${key}: ${value}`);
    }
    console.log('='.repeat(60) + '\n');
  }

  async writeToFile() {
    const elapsed = ((performance.now() - this.startTime) / 1000).toFixed(2);
    const logData = {
      elapsed: `${elapsed}s`,
      logs: this.logs
    };
    try {
      fs.writeFileSync(CONFIG.logPath, JSON.stringify(logData, null, 2));
    } catch (error) {
      console.warn(`[WARN] Failed to write logs: ${error.message}`);
    }
  }
}

/**
 * Save intermediate enrichment results
 */
function saveIntermediate(enrichedDocs, step) {
  try {
    const filePath = path.join(CONFIG.tempPath, `${step}.json`);
    fs.writeFileSync(filePath, JSON.stringify(enrichedDocs, null, 2));
    return true;
  } catch (error) {
    console.warn(`[WARN] Failed to save intermediate ${step}: ${error.message}`);
    return false;
  }
}

/**
 * Main build function
 */
async function buildKnowledgeBase(options = {}) {
  const { skipValidation = false, fullBuild = false } = options;
  const logger = new Logger();

  try {
    logger.info('========================================');
    logger.info('  Knowledge Base Build Pipeline');
    logger.info('========================================');

    // Step 1: Load raw JSON
    logger.info('Step 1: Loading raw knowledge base...');
    if (!fs.existsSync(CONFIG.inputPath)) {
      throw new Error(`Input file not found: ${CONFIG.inputPath}`);
    }
    const rawData = fs.readFileSync(CONFIG.inputPath, 'utf-8');
    let knowledgeBase = JSON.parse(rawData);
    logger.info(`Loaded ${knowledgeBase.length} documents`);

    // Step 2: Validate (unless skipped)
    if (!skipValidation) {
      logger.info('Step 2: Validating knowledge base...');
      // FIXED: validateKnowledgeBase is now the function
      const validationResult = await validateKnowledgeBase(knowledgeBase);
      logger.info(`Validation complete: ${validationResult.valid} valid, ${validationResult.invalid} issues`);
      if (validationResult.invalid > 0) {
        logger.warn(`Found ${validationResult.invalid} validation issues (see logs)`);
      }
    }

    // Step 3: Process documents in batches
    logger.info('Step 3: Enriching documents...');
    const totalDocs = knowledgeBase.length;
    let processed = 0;
    let enrichedDocs = [];

    // Process each enrichment module sequentially
    const enrichmentModules = [
      { name: 'keywords', fn: enrichKeywords, field: 'keywords' },
      { name: 'searchTerms', fn: enrichSearchTerms, field: 'searchTerms' },
      { name: 'relationships', fn: enrichRelationships, field: 'relationships' },
      { name: 'compliance', fn: enrichCompliance, field: 'complianceChecklist' },
      { name: 'securityControls', fn: enrichSecurityControls, field: 'securityControls' },
      { name: 'industries', fn: enrichIndustries, field: 'industries' },
      { name: 'severity', fn: enrichSeverity, field: 'severity' },
      { name: 'examples', fn: enrichExamples, field: 'examples' },
      { name: 'questions', fn: enrichQuestions, field: 'questions' },
      { name: 'embeddingText', fn: enrichEmbeddingText, field: 'embeddingText' },
      { name: 'metadata', fn: enrichMetadata, field: 'metadata' }
    ];

    let currentDocs = knowledgeBase;

    for (const module of enrichmentModules) {
      logger.info(`  Enriching: ${module.name}...`);
      try {
        // Process in batches
        const batchResults = [];
        for (let i = 0; i < currentDocs.length; i += CONFIG.batchSize) {
          const batch = currentDocs.slice(i, i + CONFIG.batchSize);
          const enrichedBatch = await module.fn.enrichBatch(batch, { preserveExisting: true });
          batchResults.push(...enrichedBatch);
          const progress = Math.min(i + CONFIG.batchSize, currentDocs.length);
          logger.info(`    ${module.name}: ${progress}/${currentDocs.length} (${Math.round(progress/currentDocs.length*100)}%)`);
        }
        currentDocs = batchResults;
        // Save intermediate
        saveIntermediate(currentDocs, module.name);
        logger.info(`  ✅ ${module.name} completed`);
      } catch (error) {
        logger.error(`  ❌ ${module.name} failed: ${error.message}`);
        // Continue with other modules
      }
    }

    enrichedDocs = currentDocs;

    // Step 4: Save enriched JSON
    logger.info('Step 4: Saving enriched knowledge base...');

    // Backup existing enriched file if it exists
    if (fs.existsSync(CONFIG.outputPath)) {
      fs.copyFileSync(CONFIG.outputPath, CONFIG.backupPath);
      logger.info(`Backup created: ${CONFIG.backupPath}`);
    }

    fs.writeFileSync(CONFIG.outputPath, JSON.stringify(enrichedDocs, null, 2));
    logger.info(`Saved enriched knowledge base: ${CONFIG.outputPath}`);

    // Step 5: Final validation
    if (!skipValidation) {
      logger.info('Step 5: Final validation...');
      const finalResult = await validateKnowledgeBase(enrichedDocs);
      logger.info(`Final validation: ${finalResult.valid} valid, ${finalResult.invalid} issues`);
    }

    // Step 6: Summary
    const summary = {
      'Total Documents': enrichedDocs.length,
      'Enriched Fields': 'keywords, searchTerms, relationships, complianceChecklist, securityControls, industries, severity, examples, questions, embeddingText, metadata',
      'Output File': path.basename(CONFIG.outputPath),
      'Backup File': path.basename(CONFIG.backupPath),
      'Build Time': ((performance.now() - logger.startTime) / 1000).toFixed(2) + 's'
    };
    logger.summary(summary);

    // Step 7: Write logs
    await logger.writeToFile();
    logger.info(`Logs saved: ${CONFIG.logPath}`);

    return {
      success: true,
      totalDocs: enrichedDocs.length,
      outputPath: CONFIG.outputPath
    };

  } catch (error) {
    logger.error(`Build failed: ${error.message}`);
    logger.error(error.stack);
    await logger.writeToFile();
    throw error;
  }
}

// Export for use as module
module.exports = { buildKnowledgeBase };

// Run if called directly
if (require.main === module) {
  const args = process.argv.slice(2);
  const options = {
    skipValidation: args.includes('--skip-validation'),
    fullBuild: args.includes('--full')
  };

  buildKnowledgeBase(options)
    .then((result) => {
      console.log(`\n✅ Build completed successfully!`);
      process.exit(0);
    })
    .catch((error) => {
      console.error(`\n❌ Build failed: ${error.message}`);
      process.exit(1);
    });
}