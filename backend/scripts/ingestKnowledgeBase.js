// backend/scripts/ingestKnowledgeBase.js
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

const logger = require('../config/logger');
const { connectDB } = require('../config/database');
const embeddingService = require('../services/embeddingService');
const vectorService = require('../services/vectorService');
const ingestionService = require('../services/ingestionService');

/**
 * Main ingestion script
 */
async function main() {
  try {
    console.log('\n========================================');
    console.log('  CyberLaw AI - Knowledge Base Ingestion');
    console.log('========================================\n');

    // Step 1: Connect to MongoDB
    console.log('1. Connecting to MongoDB...');
    await connectDB();
    console.log('   ✅ Connected\n');

    // Step 2: Check Ollama
    console.log('2. Checking Ollama embedding service...');
    const health = await embeddingService.checkHealth();
    if (!health.available) {
      console.error('   ❌ Ollama is not available. Please start Ollama first.');
      process.exit(1);
    }
    console.log(`   ✅ Ollama available (Model: ${health.embeddingModel})\n`);

    // Step 3: Initialize FAISS
    console.log('3. Initializing FAISS vector store...');
    await vectorService.initialize();
    const status = vectorService.getStatus();
    console.log(`   ✅ FAISS ready (${status.totalVectors} existing vectors)\n`);

    // Step 4: Load knowledge base
    console.log('4. Loading knowledge base...');
    const knowledgeBasePath = path.join(__dirname, '../cyberLawKnowledgeBase.json');
    
    if (!fs.existsSync(knowledgeBasePath)) {
      console.error(`   ❌ Knowledge base not found at: ${knowledgeBasePath}`);
      console.log('\n   Please place cyberLawKnowledgeBase.json in the backend directory.');
      process.exit(1);
    }

    const rawData = fs.readFileSync(knowledgeBasePath, 'utf-8');
    let knowledgeBase;
    try {
      knowledgeBase = JSON.parse(rawData);
    } catch (error) {
      console.error(`   ❌ Failed to parse JSON: ${error.message}`);
      process.exit(1);
    }

    console.log(`   ✅ Loaded ${knowledgeBase.length} documents\n`);

    // Step 5: Validate
    console.log('5. Validating knowledge base...');
    try {
      ingestionService.validateKnowledgeBase(knowledgeBase);
      console.log('   ✅ Validation passed\n');
    } catch (error) {
      console.error(`   ❌ ${error.message}`);
      process.exit(1);
    }

    // Step 6: Prepare documents
    console.log('6. Preparing documents for ingestion...');
    const preparedDocs = knowledgeBase.map(entry => 
      ingestionService.prepareDocument(entry)
    );
    console.log(`   ✅ Prepared ${preparedDocs.length} documents\n`);

    // Step 7: Ingest    console.log('7. Running ingestion pipeline...');
    console.log('   This may take a few minutes...\n');

    const result = await ingestionService.ingestKnowledgeBase(preparedDocs);

    console.log('\n========================================');
    console.log('  Ingestion Complete!');
    console.log('========================================');
    console.log(`   Documents indexed: ${result.indexed}`);
    console.log(`   Total documents:   ${result.total}`);
    console.log(`   Skipped:           ${result.skipped}`);
    console.log('========================================\n');

    // Step 8: Show stats
    const finalStatus = await ingestionService.getStatus();
    console.log('Current System Status:');
    console.log(`   Total Documents:    ${finalStatus.documents.total}`);
    console.log(`   Indexed:            ${finalStatus.documents.indexed}`);
    console.log(`   Unindexed:          ${finalStatus.documents.unindexed}`);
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

// Run the script
main();