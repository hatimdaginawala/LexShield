// backend/scripts/enrichRelationships.js
const fs = require('fs');
const path = require('path');

/**
 * Relationship types
 */
const RELATIONSHIP_TYPES = {
    SAME_ACT: 'same-act',
    SAME_CHAPTER: 'same-chapter',
    RELATED_OFFENCE: 'related-offence',
    KEYWORD_OVERLAP: 'keyword-overlap',
    REFERENCE: 'reference',
    PARENT_CHILD: 'parent-child',
    CROSS_CITATION: 'cross-citation'
};

/**
 * Relationship confidence levels
 */
const CONFIDENCE = {
    HIGH: 0.8,
    MEDIUM: 0.5,
    LOW: 0.3
};

/**
 * Build relationship index for efficient lookup
 */
function buildRelationshipIndex(documents) {
    const index = {
        byAct: {},
        byChapter: {},
        byKeywords: {},
        byOffence: {},
        byId: {}
    };

    for (const doc of documents) {
        const id = doc.id || doc.documentId;
        if (!id) continue;

        // Index by ID
        index.byId[id] = doc;

        // Index by Act
        if (doc.actName) {
            const actKey = doc.actName.toLowerCase().trim();
            if (!index.byAct[actKey]) index.byAct[actKey] = [];
            index.byAct[actKey].push(id);
        }

        // Index by Chapter
        if (doc.chapter) {
            const chapterKey = doc.chapter.toLowerCase().trim();
            if (!index.byChapter[chapterKey]) index.byChapter[chapterKey] = [];
            index.byChapter[chapterKey].push(id);
        }

        // Index by Keywords
        if (doc.keywords && Array.isArray(doc.keywords)) {
            for (const keyword of doc.keywords) {
                const kwKey = keyword.toLowerCase().trim();
                if (!index.byKeywords[kwKey]) index.byKeywords[kwKey] = [];
                if (!index.byKeywords[kwKey].includes(id)) {
                    index.byKeywords[kwKey].push(id);
                }
            }
        }

        // Index by Offence Type
        if (doc.offenceType && Array.isArray(doc.offenceType)) {
            for (const offence of doc.offenceType) {
                const offenceKey = offence.toLowerCase().trim();
                if (!index.byOffence[offenceKey]) index.byOffence[offenceKey] = [];
                if (!index.byOffence[offenceKey].includes(id)) {
                    index.byOffence[offenceKey].push(id);
                }
            }
        }
    }

    return index;
}

/**
 * Calculate keyword overlap score between two documents
 */
function calculateKeywordOverlap(doc1, doc2) {
    const keywords1 = (doc1.keywords || []).map(k => k.toLowerCase().trim());
    const keywords2 = (doc2.keywords || []).map(k => k.toLowerCase().trim());

    if (keywords1.length === 0 || keywords2.length === 0) return 0;

    const intersection = keywords1.filter(k => keywords2.includes(k));
    const union = new Set([...keywords1, ...keywords2]);

    return intersection.length / union.size;
}

/**
 * Find relationships for a single document
 */
function findRelationships(document, documents, index) {
    const relationships = [];
    const docId = document.id || document.documentId;
    if (!docId) return relationships;

    // Track processed relationships to avoid duplicates
    const processed = new Set();

    // Helper to add relationship
    function addRelationship(targetId, type, confidence, reason) {
        if (targetId === docId) return;
        if (processed.has(`${type}:${targetId}`)) return;
        processed.add(`${type}:${targetId}`);

        relationships.push({
            targetId,
            type,
            confidence: Math.round(confidence * 100) / 100,
            reason
        });
    }

    // 1. Same Act relationships
    if (document.actName) {
        const actKey = document.actName.toLowerCase().trim();
        const sameActDocs = index.byAct[actKey] || [];
        for (const targetId of sameActDocs) {
            if (targetId !== docId) {
                addRelationship(targetId, RELATIONSHIP_TYPES.SAME_ACT, CONFIDENCE.HIGH, 
                    `Same Act: ${document.actName}`);
            }
        }
    }

    // 2. Same Chapter relationships
    if (document.chapter) {
        const chapterKey = document.chapter.toLowerCase().trim();
        const sameChapterDocs = index.byChapter[chapterKey] || [];
        for (const targetId of sameChapterDocs) {
            if (targetId !== docId) {
                addRelationship(targetId, RELATIONSHIP_TYPES.SAME_CHAPTER, CONFIDENCE.MEDIUM,
                    `Same Chapter: ${document.chapter}`);
            }
        }
    }

    // 3. Keyword overlap relationships
    if (document.keywords && Array.isArray(document.keywords)) {
        const keywordScores = {};
        
        for (const keyword of document.keywords) {
            const kwKey = keyword.toLowerCase().trim();
            const docsWithKeyword = index.byKeywords[kwKey] || [];
            
            for (const targetId of docsWithKeyword) {
                if (targetId === docId) continue;
                if (!keywordScores[targetId]) keywordScores[targetId] = 0;
                keywordScores[targetId] += 1;
            }
        }

        // Sort by overlap count and add relationships
        const sorted = Object.entries(keywordScores)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

        for (const [targetId, count] of sorted) {
            const totalKeywords = document.keywords.length;
            const confidence = Math.min(count / totalKeywords, 1);
            if (confidence > 0.2) {
                addRelationship(targetId, RELATIONSHIP_TYPES.KEYWORD_OVERLAP, confidence,
                    `${count} overlapping keywords`);
            }
        }
    }

    // 4. Offence type relationships
    if (document.offenceType && Array.isArray(document.offenceType)) {
        for (const offence of document.offenceType) {
            const offenceKey = offence.toLowerCase().trim();
            const docsWithOffence = index.byOffence[offenceKey] || [];
            
            for (const targetId of docsWithOffence) {
                if (targetId !== docId) {
                    addRelationship(targetId, RELATIONSHIP_TYPES.RELATED_OFFENCE, CONFIDENCE.HIGH,
                        `Related Offence: ${offence}`);
                }
            }
        }
    }

    // 5. Reference-based relationships (from existing references)
    if (document.references && Array.isArray(document.references)) {
        // Try to match references to document IDs
        for (const ref of document.references) {
            // Search for documents with matching act name and section
            const refLower = ref.toLowerCase();
            for (const targetDoc of documents) {
                const targetId = targetDoc.id || targetDoc.documentId;
                if (!targetId || targetId === docId) continue;

                const targetAct = (targetDoc.actName || '').toLowerCase();
                const targetSection = (targetDoc.section || '').toLowerCase();

                // Check if reference matches act name and section
                if (targetAct && refLower.includes(targetAct)) {
                    if (targetSection && refLower.includes(targetSection)) {
                        addRelationship(targetId, RELATIONSHIP_TYPES.REFERENCE, CONFIDENCE.HIGH,
                            `References: ${ref}`);
                    }
                }
            }
        }
    }

    // 6. Cross-citation relationships (based on relatedSections already present)
    if (document.relatedSections && Array.isArray(document.relatedSections)) {
        for (const relatedId of document.relatedSections) {
            // Check if this document exists in the knowledge base
            if (index.byId[relatedId]) {
                addRelationship(relatedId, RELATIONSHIP_TYPES.CROSS_CITATION, CONFIDENCE.HIGH,
                    'Existing cross-reference');
            }
        }
    }

    // Sort by confidence (highest first)
    relationships.sort((a, b) => b.confidence - a.confidence);

    // Limit to top 10 relationships per type
    const grouped = {};
    for (const rel of relationships) {
        if (!grouped[rel.type]) grouped[rel.type] = [];
        grouped[rel.type].push(rel);
    }

    const limited = [];
    for (const type of Object.keys(grouped)) {
        const typeRelations = grouped[type].slice(0, 10);
        limited.push(...typeRelations);
    }

    return limited;
}

/**
 * Main enrichment function
 */
async function enrich(document, options = {}) {
    const {
        allDocuments = [],
        preserveExisting = true,
        maxRelationships = 20
    } = options;

    // Start with existing relationships if preserving
    let relationships = [];
    if (preserveExisting && document.relationships && Array.isArray(document.relationships)) {
        relationships = [...document.relationships];
    }

    // Only generate if we have the full document list
    if (allDocuments.length === 0) {
        return {
            ...document,
            relationships
        };
    }

    // Build index
    const index = buildRelationshipIndex(allDocuments);

    // Find relationships
    const newRelationships = findRelationships(document, allDocuments, index);

    // Merge and deduplicate
    const existingIds = new Set(relationships.map(r => `${r.type}:${r.targetId}`));
    for (const rel of newRelationships) {
        const key = `${rel.type}:${rel.targetId}`;
        if (!existingIds.has(key)) {
            relationships.push(rel);
            existingIds.add(key);
        } else {
            // Update confidence if higher
            const existing = relationships.find(r => `${r.type}:${r.targetId}` === key);
            if (existing && rel.confidence > existing.confidence) {
                existing.confidence = rel.confidence;
                existing.reason = rel.reason;
            }
        }
    }

    // Sort by confidence
    relationships.sort((a, b) => b.confidence - a.confidence);

    // Limit total relationships
    if (relationships.length > maxRelationships) {
        relationships = relationships.slice(0, maxRelationships);
    }

    return {
        ...document,
        relationships
    };
}

/**
 * Process batch of documents
 */
async function enrichBatch(documents, options = {}) {
    // First pass: build full index
    const index = buildRelationshipIndex(documents);

    const enriched = [];
    for (const doc of documents) {
        try {
            const enrichedDoc = await enrich(doc, {
                ...options,
                allDocuments: documents
            });
            enriched.push(enrichedDoc);
        } catch (error) {
            console.warn(`[WARN] Failed to enrich relationships for ${doc.id || 'unknown'}: ${error.message}`);
            enriched.push(doc);
        }
    }
    return enriched;
}

/**
 * Validate relationships (ensure all target IDs exist)
 */
function validateRelationships(documents) {
    const allIds = new Set();
    for (const doc of documents) {
        const id = doc.id || doc.documentId;
        if (id) allIds.add(id);
    }

    const issues = [];
    for (const doc of documents) {
        const docId = doc.id || doc.documentId;
        if (!doc.relationships) continue;

        for (const rel of doc.relationships) {
            if (!allIds.has(rel.targetId)) {
                issues.push({
                    documentId: docId,
                    targetId: rel.targetId,
                    message: `Relationship target "${rel.targetId}" not found in knowledge base`
                });
            }
        }
    }

    return issues;
}

/**
 * CLI execution
 */
async function main() {
    const args = process.argv.slice(2);
    const inputPath = args[0] || path.join(__dirname, '../knowledgebase/raw/cyberLawKnowledgeBase.json');
    
    console.log('\n========================================');
    console.log('  Relationship Enrichment');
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

        // Validate relationships
        console.log('Validating relationships...');
        const issues = validateRelationships(enriched);
        if (issues.length > 0) {
            console.warn(`⚠️ Found ${issues.length} invalid relationship references`);
            for (const issue of issues.slice(0, 5)) {
                console.warn(`   ${issue.documentId} → ${issue.targetId}: ${issue.message}`);
            }
            if (issues.length > 5) {
                console.warn(`   ... and ${issues.length - 5} more`);
            }
        } else {
            console.log('✅ All relationships validated');
        }

        // Save enriched file
        const outputPath = inputPath.replace('.json', '.relationships.json');
        fs.writeFileSync(outputPath, JSON.stringify(enriched, null, 2));
        
        console.log(`✅ Enriched ${documents.length} documents`);
        console.log(`📁 Output: ${outputPath}`);

        // Show sample
        if (enriched.length > 0) {
            const sample = enriched.find(d => d.relationships && d.relationships.length > 0);
            if (sample) {
                console.log('\n📋 Sample relationships:');
                console.log(`   Document: ${sample.id}`);
                for (const rel of sample.relationships.slice(0, 3)) {
                    console.log(`   → ${rel.targetId} (${rel.type}, confidence: ${rel.confidence})`);
                    console.log(`     Reason: ${rel.reason}`);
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
    buildRelationshipIndex,
    findRelationships,
    calculateKeywordOverlap,
    validateRelationships,
    RELATIONSHIP_TYPES,
    CONFIDENCE
};