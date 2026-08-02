// backend/scripts/ingestJson.js
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const logger = require('../config/logger');
const { connectDB } = require('../config/database');
const embeddingService = require('../services/embeddingService');
const vectorService = require('../services/retrievalService');
const ingestionService = require('../services/ingestionService');

/**
 * Ingest a JSON file from the command line
 * Usage: node scripts/ingestJson.js <path-to-json-file>
 */
async function main() {
  const jsonPath = process.argv[2];
  
  if (!jsonPath) {
    console.error('❌ Please provide a path to the JSON file');
    console.log('Usage: node scripts/ingestJson.js <path-to-json-file>');
    console.log('Example: node scripts/ingestJson.js ./uploads/json/new_documents.json');
    process.exit(1);
  }

  const fullPath = path.resolve(jsonPath);
  
  if (!fs.existsSync(fullPath)) {
    console.error(`❌ File not found: ${fullPath}`);
    process.exit(1);
  }

  console.log('\n========================================');
  console.log('  CyberLaw AI - JSON Ingestion');
  console.log('========================================\n');

  try {
    // Connect to MongoDB
    console.log('1. Connecting to MongoDB...');
    await connectDB();
    console.log('   ✅ Connected\n');

    // Check Ollama
    console.log('2. Checking Ollama...');
    const health = await embeddingService.checkHealth();
    if (!health.available) {
      console.error('   ❌ Ollama is not available');
      process.exit(1);
    }
    console.log(`   ✅ Ollama available (Model: ${health.embeddingModel})\n`);

    // Initialize FAISS
    console.log('3. Initializing FAISS...');
    await vectorService.initialize();
    console.log(`   ✅ FAISS ready (${vectorService.getCount()} existing vectors)\n`);

    // Load JSON
    console.log(`4. Loading JSON file: ${path.basename(fullPath)}`);
    const rawData = fs.readFileSync(fullPath, 'utf-8');
    let documents;
    try {
      documents = JSON.parse(rawData);
    } catch (error) {
      console.error(`   ❌ Invalid JSON: ${error.message}`);
      process.exit(1);
    }
    console.log(`   ✅ Loaded ${documents.length} documents\n`);

    // Validate
    console.log('5. Validating documents...');
    try {
      ingestionService.validateKnowledgeBase(documents);
      console.log('   ✅ Validation passed\n');
    } catch (error) {
      console.error(`   ❌ ${error.message}`);
      process.exit(1);
    }

    // Prepare documents
    console.log('6. Preparing documents...');
    const preparedDocs = documents.map(entry => 
      ingestionService.prepareDocument(entry)
    );
    console.log(`   ✅ Prepared ${preparedDocs.length} documents\n`);

    // Ingest
    console.log('7. Running ingestion... (this may take a few minutes)');
    const result = await ingestionService.ingestKnowledgeBase(preparedDocs);

    console.log('\n========================================');
    console.log('  Ingestion Complete!');
    console.log('========================================');
    console.log(`   Documents indexed: ${result.indexed || 0}`);
    console.log(`   Total documents:   ${result.total || 0}`);
    console.log(`   Skipped:           ${result.skipped || 0}`);
    console.log('========================================\n');

    // Show stats
    const finalStatus = await ingestionService.getStatus();
    console.log('Current System Status:');
    console.log(`   Total Documents:    ${finalStatus.documents.total}`);
    console.log(`   Indexed:            ${finalStatus.documents.indexed}`);
    console.log(`   FAISS Vectors:      ${finalStatus.vectors.totalVectors}`);
    console.log(`   System Ready:       ${finalStatus.isReady ? '✅ Yes' : '❌ No'}`);
    console.log('========================================\n');

    process.exit(0);

  } catch (error) {
    console.error('\n❌ Ingestion failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

main();