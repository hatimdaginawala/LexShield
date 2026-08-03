// backend/scripts/validateKnowledgeBase.js
const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');

/**
 * Validation result types
 */
const VALIDATION_TYPES = {
  ERROR: 'error',
  WARNING: 'warning',
  INFO: 'info'
};

/**
 * Required fields for each document
 */
const REQUIRED_FIELDS = [
  'id',
  'documentName',
  'documentType',
  'content',
  'embeddingText'
];

/**
 * Valid document types
 */
const VALID_DOCUMENT_TYPES = [
  'Act',
  'Rule',
  'Notification',
  'Guideline',
  'case-law',
  'advisory',
  'circular',
  'college-note',
  'custom'
];

/**
 * Validation result class
 */
class ValidationResult {
  constructor() {
    this.valid = 0;
    this.invalid = 0;
    this.errors = [];
    this.warnings = [];
    this.infos = [];
    this.documentIds = new Set();
    this.duplicateIds = [];
    this.startTime = performance.now();
  }

  addError(documentId, field, message) {
    this.errors.push({ documentId, field, message, type: VALIDATION_TYPES.ERROR });
    this.invalid++;
  }

  addWarning(documentId, field, message) {
    this.warnings.push({ documentId, field, message, type: VALIDATION_TYPES.WARNING });
  }

  addInfo(documentId, field, message) {
    this.infos.push({ documentId, field, message, type: VALIDATION_TYPES.INFO });
  }

  addValid() {
    this.valid++;
  }

  addDocumentId(id) {
    if (this.documentIds.has(id)) {
      this.duplicateIds.push(id);
      return false;
    }
    this.documentIds.add(id);
    return true;
  }

  getSummary() {
    const elapsed = ((performance.now() - this.startTime) / 1000).toFixed(2);
    return {
      totalDocuments: this.valid + this.invalid,
      valid: this.valid,
      invalid: this.invalid,
      errors: this.errors.length,
      warnings: this.warnings.length,
      infos: this.infos.length,
      duplicates: this.duplicateIds.length,
      duplicateIds: this.duplicateIds.slice(0, 10),
      elapsed: `${elapsed}s`
    };
  }

  printSummary() {
    const summary = this.getSummary();
    console.log('\n' + '='.repeat(60));
    console.log('  VALIDATION SUMMARY');
    console.log('='.repeat(60));
    console.log(`  Total Documents:   ${summary.totalDocuments}`);
    console.log(`  Valid:             ${summary.valid} ✅`);
    console.log(`  Invalid:           ${summary.invalid} ❌`);
    console.log(`  Errors:            ${summary.errors}`);
    console.log(`  Warnings:          ${summary.warnings}`);
    console.log(`  Infos:             ${summary.infos}`);
    console.log(`  Duplicates:        ${summary.duplicates}`);
    console.log(`  Time:              ${summary.elapsed}`);
    console.log('='.repeat(60) + '\n');

    if (this.duplicateIds.length > 0) {
      console.log('⚠️ Duplicate IDs found:');
      console.log(`   ${this.duplicateIds.slice(0, 10).join(', ')}`);
      if (this.duplicateIds.length > 10) {
        console.log(`   ... and ${this.duplicateIds.length - 10} more`);
      }
      console.log('');
    }

    if (this.errors.length > 0) {
      console.log('❌ Errors:');
      for (const error of this.errors.slice(0, 5)) {
        console.log(`   [${error.documentId}] ${error.field}: ${error.message}`);
      }
      if (this.errors.length > 5) {
        console.log(`   ... and ${this.errors.length - 5} more errors`);
      }
      console.log('');
    }

    if (this.warnings.length > 0) {
      console.log('⚠️ Warnings:');
      for (const warning of this.warnings.slice(0, 5)) {
        console.log(`   [${warning.documentId}] ${warning.field}: ${warning.message}`);
      }
      if (this.warnings.length > 5) {
        console.log(`   ... and ${this.warnings.length - 5} more warnings`);
      }
      console.log('');
    }

    return summary;
  }

  toJSON() {
    return {
      summary: this.getSummary(),
      errors: this.errors.slice(0, 50),
      warnings: this.warnings.slice(0, 50),
      infos: this.infos.slice(0, 50),
      duplicateIds: this.duplicateIds
    };
  }
}

/**
 * Validate a single document
 */
function validateDocument(doc, index, result) {
  const docId = doc.id || `document_${index}`;
  const isValid = result.addDocumentId(docId);

  if (!isValid) {
    result.addError(docId, 'id', `Duplicate document ID: ${docId}`);
  }

  // Check required fields
  for (const field of REQUIRED_FIELDS) {
    if (!doc[field] || doc[field].trim === '') {
      result.addError(docId, field, `Missing required field: ${field}`);
    }
  }

  // Validate document type
  if (doc.documentType && !VALID_DOCUMENT_TYPES.includes(doc.documentType)) {
    result.addWarning(docId, 'documentType', 
      `Invalid document type: "${doc.documentType}". Valid types: ${VALID_DOCUMENT_TYPES.join(', ')}`);
  }

  // Validate section format
  if (doc.section && doc.section !== '') {
    const sectionPattern = /^[0-9]+[A-Z]?$/i;
    if (!sectionPattern.test(doc.section)) {
      result.addWarning(docId, 'section', 
        `Unusual section format: "${doc.section}". Expected format: number (e.g., 1, 2, 3A)`);
    }
  }

  // Validate content length
  if (doc.content && doc.content.length < 10) {
    result.addWarning(docId, 'content', `Content is very short (${doc.content.length} characters)`);
  }

  // Validate embedding text length
  if (doc.embeddingText && doc.embeddingText.length < 20) {
    result.addWarning(docId, 'embeddingText', 
      `Embedding text is very short (${doc.embeddingText.length} characters)`);
  }

  // Check content vs embedding text
  if (doc.content && doc.embeddingText && doc.content !== doc.embeddingText) {
    const contentWords = doc.content.split(/\s+/).length;
    const embeddingWords = doc.embeddingText.split(/\s+/).length;
    if (embeddingWords < contentWords * 0.3) {
      result.addWarning(docId, 'embeddingText', 
        `Embedding text is significantly shorter than content (${embeddingWords} vs ${contentWords} words)`);
    }
  }

  // Validate references
  if (doc.references && Array.isArray(doc.references)) {
    if (doc.references.length > 0) {
      for (const ref of doc.references) {
        if (typeof ref !== 'string' || ref.length < 2) {
          result.addWarning(docId, 'references', `Invalid reference format: "${ref}"`);
        }
      }
    }
  }

  // Validate related sections
  if (doc.relatedSections && Array.isArray(doc.relatedSections)) {
    if (doc.relatedSections.length > 0) {
      for (const section of doc.relatedSections) {
        if (typeof section !== 'string' || section.length < 1) {
          result.addWarning(docId, 'relatedSections', `Invalid related section: "${section}"`);
        }
      }
    }
  }

  // Validate keywords
  if (doc.keywords && Array.isArray(doc.keywords)) {
    if (doc.keywords.length > 0) {
      const uniqueKeywords = new Set(doc.keywords);
      if (uniqueKeywords.size !== doc.keywords.length) {
        result.addWarning(docId, 'keywords', 'Duplicate keywords found');
      }
      for (const keyword of doc.keywords) {
        if (typeof keyword !== 'string' || keyword.length < 2) {
          result.addWarning(docId, 'keywords', `Invalid keyword: "${keyword}"`);
        }
      }
    } else {
      result.addInfo(docId, 'keywords', 'No keywords provided (will be auto-generated)');
    }
  }

  // Validate offence type
  if (doc.offenceType && Array.isArray(doc.offenceType)) {
    if (doc.offenceType.length > 0) {
      for (const offence of doc.offenceType) {
        if (typeof offence !== 'string' || offence.length < 2) {
          result.addWarning(docId, 'offenceType', `Invalid offence type: "${offence}"`);
        }
      }
    }
  }

  // Validate source page
  if (doc.sourcePage && doc.sourcePage !== '') {
    if (!/^[0-9]+$/.test(doc.sourcePage) && !/^[0-9]+-[0-9]+$/.test(doc.sourcePage)) {
      result.addInfo(docId, 'sourcePage', 
        `Unusual page format: "${doc.sourcePage}". Expected number or range (e.g., 1, 1-5)`);
    }
  }

  // Validate effective date
  if (doc.effectiveDate && doc.effectiveDate !== '') {
    const date = new Date(doc.effectiveDate);
    if (isNaN(date.getTime())) {
      result.addWarning(docId, 'effectiveDate', 
        `Invalid date format: "${doc.effectiveDate}". Expected ISO date (YYYY-MM-DD)`);
    } else if (date.getFullYear() < 1900 || date.getFullYear() > 2100) {
      result.addWarning(docId, 'effectiveDate', 
        `Unusual date: ${date.getFullYear()}`);
    }
  }

  // Validate applicableTo
  if (doc.applicableTo && Array.isArray(doc.applicableTo)) {
    if (doc.applicableTo.length > 0) {
      for (const entity of doc.applicableTo) {
        if (typeof entity !== 'string' || entity.length < 2) {
          result.addWarning(docId, 'applicableTo', `Invalid entity: "${entity}"`);
        }
      }
    }
  }

  // Check for empty arrays
  const arrayFields = ['keywords', 'references', 'relatedSections', 'offenceType', 'applicableTo'];
  for (const field of arrayFields) {
    if (doc[field] && Array.isArray(doc[field]) && doc[field].length === 0) {
      result.addInfo(docId, field, `Empty array: ${field} (will be auto-generated)`);
    }
  }

  // Cross-reference validation: check if related sections exist in the knowledge base
  // This is done at the global level, not per document

  // Mark as valid if no errors
  if (result.errors.filter(e => e.documentId === docId).length === 0) {
    // Check if we already counted this document as valid
    const errorCount = result.errors.filter(e => e.documentId === docId).length;
    const warningCount = result.warnings.filter(w => w.documentId === docId).length;
    
    // Only add as valid if it wasn't already counted
    // Since we can't easily track, we'll use a different approach
    // We'll let the caller track valid documents
  }
}

/**
 * Cross-reference validation: check if related sections exist
 */
function validateCrossReferences(documents, result) {
  const allSectionIds = new Set();
  
  // Collect all document IDs
  for (const doc of documents) {
    if (doc.id) {
      allSectionIds.add(doc.id);
    }
  }

  // Check each document's related sections
  for (const doc of documents) {
    const docId = doc.id || 'unknown';
    if (doc.relatedSections && Array.isArray(doc.relatedSections)) {
      for (const relatedId of doc.relatedSections) {
        // Check if related ID exists in the knowledge base
        let found = false;
        
        // Try exact match
        if (allSectionIds.has(relatedId)) {
          found = true;
        }
        
        // Try partial match (some IDs have PART1, PART2 suffixes)
        if (!found) {
          const baseId = relatedId.replace(/-PART[0-9]+$/, '');
          for (const existingId of allSectionIds) {
            if (existingId.startsWith(baseId)) {
              found = true;
              break;
            }
          }
        }
        
        if (!found) {
          result.addWarning(docId, 'relatedSections', 
            `Related section "${relatedId}" not found in knowledge base`);
        }
      }
    }
  }
}

/**
 * Main validation function
 */
async function validateKnowledgeBase(knowledgeBase, options = {}) {
  const {
    inputPath = null,
    outputReport = false,
    reportPath = './validation-report.json',
    strictMode = false
  } = options;

  const result = new ValidationResult();

  // If input is a path, load the file
  let documents = knowledgeBase;
  if (inputPath) {
    try {
      const data = fs.readFileSync(inputPath, 'utf-8');
      documents = JSON.parse(data);
    } catch (error) {
      throw new Error(`Failed to load knowledge base: ${error.message}`);
    }
  }

  if (!Array.isArray(documents)) {
    throw new Error('Knowledge base must be an array of documents');
  }

  console.log(`Validating ${documents.length} documents...`);

  // Validate each document
  for (let i = 0; i < documents.length; i++) {
    const doc = documents[i];
    validateDocument(doc, i, result);
  }

  // Count valid documents (those with no errors)
  const errorDocIds = new Set(result.errors.map(e => e.documentId));
  for (const doc of documents) {
    const docId = doc.id || `document_${documents.indexOf(doc)}`;
    if (!errorDocIds.has(docId)) {
      result.addValid();
    }
  }

  // Cross-reference validation
  console.log('Checking cross-references...');
  validateCrossReferences(documents, result);

  // Save report if requested
  if (outputReport) {
    const report = result.toJSON();
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(`Validation report saved: ${reportPath}`);
  }

  return result;
}

/**
 * CLI execution
 */
async function main() {
  const args = process.argv.slice(2);
  const inputPath = args[0] || path.join(__dirname, '../knowledgebase/raw/cyberLawKnowledgeBase.json');
  const outputReport = args.includes('--report');
  const strictMode = args.includes('--strict');

  console.log('\n========================================');
  console.log('  Knowledge Base Validation');
  console.log('========================================\n');

  try {
    if (!fs.existsSync(inputPath)) {
      console.error(`❌ File not found: ${inputPath}`);
      console.log('\nUsage: node validateKnowledgeBase.js [path-to-json] [--report] [--strict]');
      process.exit(1);
    }

    const result = await validateKnowledgeBase(null, {
      inputPath,
      outputReport,
      reportPath: path.join(__dirname, '../knowledgebase/logs/validation-report.json'),
      strictMode
    });

    const summary = result.printSummary();

    if (strictMode && result.errors.length > 0) {
      console.error('❌ Validation failed in strict mode');
      process.exit(1);
    }

    if (result.errors.length === 0 && result.warnings.length === 0) {
      console.log('✅ Knowledge base is perfectly valid!');
    } else if (result.errors.length === 0) {
      console.log('✅ Knowledge base is valid with warnings');
    } else {
      console.log('⚠️ Knowledge base has errors that need attention');
    }

    process.exit(0);

  } catch (error) {
    console.error(`❌ Validation failed: ${error.message}`);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = {
    validateKnowledgeBase,
    validateDocument,
    validateCrossReferences,
    VALIDATION_TYPES,
    REQUIRED_FIELDS,
    VALID_DOCUMENT_TYPES
};