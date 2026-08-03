// backend/scripts/enrichQuestions.js
const fs = require('fs');
const path = require('path');

/**
 * Question templates for different legal concepts
 */
const QUESTION_TEMPLATES = {
    // General legal questions
    'general': [
        'What is {title}?',
        'Explain {title} in simple terms',
        'What does {title} mean?',
        'What is the purpose of {title}?',
        'What are the key provisions of {title}?',
        'What is {actName}?',
        'What is Section {section}?',
        'What does Section {section} say?',
        'What are the rules regarding {title}?',
        'What is the law on {title}?'
    ],

    // Offence-based questions
    'offence': [
        'What is {offenceType}?',
        'Is {offenceType} a crime?',
        'What is the punishment for {offenceType}?',
        'What is the penalty for {offenceType}?',
        'How to report {offenceType}?',
        'What is the law on {offenceType}?',
        'Can I file a case for {offenceType}?',
        'What to do if someone {offenceType}?',
        'Is {offenceType} a bailable offence?',
        'What are the consequences of {offenceType}?'
    ],

    // Compliance questions
    'compliance': [
        'How to comply with {actName}?',
        'What are the compliance requirements for {actName}?',
        'Does {actName} apply to my business?',
        'What is the compliance checklist for {title}?',
        'How to implement {title} in my organization?',
        'What are the key compliance areas for {actName}?',
        'What are the penalties for non-compliance with {actName}?',
        'How to ensure compliance with {title}?',
        'Who is responsible for {title} compliance?',
        'What documents are required for {title} compliance?'
    ],

    // Privacy questions
    'privacy': [
        'How to protect my personal data?',
        'What are my privacy rights?',
        'Can I request my data to be deleted?',
        'How to file a privacy complaint?',
        'What is consent in data protection?',
        'Do I need consent to process data?',
        'What is a data breach?',
        'How to report a data breach?',
        'What is the penalty for privacy violation?',
        'How to ensure data privacy?'
    ],

    // Cybersecurity questions
    'cybersecurity': [
        'What is cybersecurity?',
        'How to protect against cyber attacks?',
        'What are the cybersecurity requirements?',
        'How to implement cybersecurity measures?',
        'What are the best practices for cybersecurity?',
        'What is a cyber attack?',
        'How to respond to a cyber attack?',
        'What are the penalties for cyber crimes?',
        'How to report a cyber crime?',
        'What is the role of CERT-In?'
    ],

    // Digital signature questions
    'digital_signature': [
        'What is a digital signature?',
        'What is the difference between digital and electronic signature?',
        'How to get a digital signature certificate?',
        'Is a digital signature legally valid?',
        'What is a Digital Signature Certificate?',
        'How to use digital signatures for contracts?',
        'What is the validity of digital signatures?',
        'How to apply for DSC?',
        'What is the cost of digital signature certificate?',
        'How to verify a digital signature?'
    ],

    // e-Commerce questions
    'ecommerce': [
        'What are the e-commerce laws in India?',
        'How to start an e-commerce business?',
        'What are the consumer rights in e-commerce?',
        'How to handle returns and refunds in e-commerce?',
        'What are the data protection requirements for e-commerce?',
        'How to comply with e-commerce rules?',
        'What are the legal requirements for online selling?',
        'How to handle customer grievances in e-commerce?',
        'What are the penalties for e-commerce violations?',
        'How to ensure secure online transactions?'
    ],

    // Banking questions
    'banking': [
        'What are the cyber security requirements for banks?',
        'What is the RBI cyber security framework?',
        'How to prevent financial fraud?',
        'What are the banking regulations for online transactions?',
        'How to protect against ATM fraud?',
        'What is the role of RBI in cyber security?',
        'How to report online banking fraud?',
        'What are the penalties for data breach in banking?',
        'How to ensure secure digital payments?',
        'What is the law on digital banking?'
    ],

    // Healthcare questions
    'healthcare': [
        'What are the data protection rules for healthcare?',
        'How to protect patient data?',
        'What is telemedicine law in India?',
        'What are the privacy rights of patients?',
        'How to ensure healthcare data security?',
        'What is the Digital Personal Data Protection Act for healthcare?',
        'How to handle medical data breaches?',
        'What are the legal requirements for telemedicine?',
        'How to comply with healthcare data protection?',
        'What are the penalties for healthcare data breach?'
    ],

    // Education questions
    'education': [
        'What are the cyber laws for educational institutions?',
        'How to protect student data?',
        'What are the online learning regulations?',
        'How to ensure online exam integrity?',
        'What are the data protection rules for schools?',
        'What is the law on online education?',
        'How to handle data breaches in education?',
        'What are the privacy rights of students?',
        'How to implement cyber security in schools?',
        'What are the penalties for student data breach?'
    ],

    // Social Media questions
    'social_media': [
        'What are the laws for social media platforms?',
        'What is the IT Rules 2021?',
        'How to report online harassment on social media?',
        'What is intermediary liability?',
        'What are the obligations of social media platforms?',
        'How to remove illegal content from social media?',
        'What is the grievance redressal mechanism?',
        'What are the penalties for social media violations?',
        'What is the law on fake profiles?',
        'How to handle content moderation on social media?'
    ],

    // Specific sections
    'section': [
        'What does Section {section} of {actName} say?',
        'What is the punishment under Section {section}?',
        'What is the penalty under Section {section}?',
        'What is the meaning of Section {section}?',
        'What are the provisions of Section {section}?'
    ]
};

/**
 * Generate questions for a document
 */
function generateQuestions(document) {
    const questions = new Set();

    // Prepare replacements
    const title = document.title || '';
    const actName = document.actName || document.documentName || '';
    const section = document.section || '';
    const offenceTypes = document.offenceType || [];

    // 1. General questions
    if (title) {
        const generalTemplates = QUESTION_TEMPLATES.general;
        for (const template of generalTemplates) {
            const question = template
                .replace(/{title}/g, title)
                .replace(/{actName}/g, actName)
                .replace(/{section}/g, section)
                .trim();
            if (question.length > 5) questions.add(question);
        }
    }

    // 2. Section-specific questions
    if (section && actName) {
        const sectionTemplates = QUESTION_TEMPLATES.section;
        for (const template of sectionTemplates) {
            const question = template
                .replace(/{section}/g, section)
                .replace(/{actName}/g, actName)
                .trim();
            if (question.length > 5) questions.add(question);
        }
        // Add simple section questions
        questions.add(`What is Section ${section}?`);
        questions.add(`What does Section ${section} mean?`);
        questions.add(`What is the penalty for Section ${section}?`);
    }

    // 3. Offence-based questions
    for (const offence of offenceTypes) {
        const offenceTemplates = QUESTION_TEMPLATES.offence;
        for (const template of offenceTemplates) {
            const question = template
                .replace(/{offenceType}/g, offence)
                .trim();
            if (question.length > 5) questions.add(question);
        }
        // Add variations
        questions.add(`What is the law on ${offence}?`);
        questions.add(`Is ${offence} illegal?`);
        questions.add(`What is the punishment for ${offence}?`);
    }

    // 4. Compliance-based questions (if actName exists)
    if (actName) {
        const complianceTemplates = QUESTION_TEMPLATES.compliance;
        for (const template of complianceTemplates) {
            const question = template
                .replace(/{actName}/g, actName)
                .replace(/{title}/g, title)
                .trim();
            if (question.length > 5) questions.add(question);
        }
    }

    // 5. Context-based questions from content
    const content = (document.content || '').toLowerCase();
    const contextKeywords = {
        'privacy': QUESTION_TEMPLATES.privacy,
        'data': QUESTION_TEMPLATES.privacy,
        'cyber': QUESTION_TEMPLATES.cybersecurity,
        'security': QUESTION_TEMPLATES.cybersecurity,
        'digital signature': QUESTION_TEMPLATES.digital_signature,
        'signature': QUESTION_TEMPLATES.digital_signature,
        'e-commerce': QUESTION_TEMPLATES.ecommerce,
        'ecommerce': QUESTION_TEMPLATES.ecommerce,
        'banking': QUESTION_TEMPLATES.banking,
        'financial': QUESTION_TEMPLATES.banking,
        'health': QUESTION_TEMPLATES.healthcare,
        'medical': QUESTION_TEMPLATES.healthcare,
        'patient': QUESTION_TEMPLATES.healthcare,
        'education': QUESTION_TEMPLATES.education,
        'school': QUESTION_TEMPLATES.education,
        'college': QUESTION_TEMPLATES.education,
        'social media': QUESTION_TEMPLATES.social_media,
        'platform': QUESTION_TEMPLATES.social_media
    };

    for (const [keyword, templates] of Object.entries(contextKeywords)) {
        if (content.includes(keyword)) {
            for (const template of templates) {
                const question = template
                    .replace(/{actName}/g, actName)
                    .replace(/{title}/g, title)
                    .replace(/{section}/g, section)
                    .trim();
                if (question.length > 5) questions.add(question);
            }
            // Only take first matching context to avoid over-generation
            break;
        }
    }

    // 6. Check keywords for additional question generation
    const documentKeywords = document.keywords || [];
    const questionTopics = ['privacy', 'data', 'security', 'cyber', 'hacking', 'fraud', 'identity', 'consent'];
    for (const keyword of documentKeywords) {
        for (const topic of questionTopics) {
            if (keyword.toLowerCase().includes(topic)) {
                questions.add(`What is ${keyword}?`);
                questions.add(`What are the rules on ${keyword}?`);
                questions.add(`Is ${keyword} legal?`);
                break;
            }
        }
    }

    // 7. Add act-specific questions
    if (actName) {
        questions.add(`What is ${actName}?`);
        questions.add(`What are the provisions of ${actName}?`);
        questions.add(`What is the purpose of ${actName}?`);
    }

    // Convert to array, clean, and filter
    const cleanQuestions = Array.from(questions)
        .filter(q => q && q.length > 3)
        .filter(q => !q.includes('undefined'))
        .filter(q => !q.includes('null'))
        .map(q => q.trim());

    // Remove duplicates
    const uniqueQuestions = [];
    const seen = new Set();
    for (const q of cleanQuestions) {
        const normalized = q.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!seen.has(normalized)) {
            seen.add(normalized);
            uniqueQuestions.push(q);
        }
    }

    // Sort and limit
    uniqueQuestions.sort();
    return uniqueQuestions.slice(0, 15);
}

/**
 * Main enrichment function
 */
async function enrich(document, options = {}) {
    const {
        preserveExisting = true,
        maxQuestions = 15
    } = options;

    // Start with existing questions if preserving
    let questions = [];
    if (preserveExisting && document.questions && Array.isArray(document.questions)) {
        questions = [...document.questions];
    }

    // Generate new questions
    const generatedQuestions = generateQuestions(document);

    // Merge and deduplicate
    const existingSet = new Set(questions.map(q => q.toLowerCase().replace(/[^a-z0-9]/g, '')));
    for (const question of generatedQuestions) {
        const normalized = question.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!existingSet.has(normalized)) {
            questions.push(question);
            existingSet.add(normalized);
        }
    }

    // Limit to maxQuestions
    if (questions.length > maxQuestions) {
        // Prioritize more specific questions (longer ones tend to be more specific)
        questions.sort((a, b) => b.length - a.length);
        questions = questions.slice(0, maxQuestions);
        // Sort alphabetically
        questions.sort();
    }

    return {
        ...document,
        questions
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
            console.warn(`[WARN] Failed to enrich questions for ${doc.id || 'unknown'}: ${error.message}`);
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
    console.log('  Questions Enrichment');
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
        const outputPath = inputPath.replace('.json', '.questions.json');
        fs.writeFileSync(outputPath, JSON.stringify(enriched, null, 2));
        
        console.log(`✅ Enriched ${documents.length} documents`);
        console.log(`📁 Output: ${outputPath}`);

        // Show sample
        if (enriched.length > 0) {
            const sample = enriched.find(d => d.questions && d.questions.length > 0);
            if (sample) {
                console.log('\n📋 Sample questions:');
                console.log(`   Document: ${sample.id}`);
                for (const question of sample.questions.slice(0, 5)) {
                    console.log(`   ❓ ${question}`);
                }
                if (sample.questions.length > 5) {
                    console.log(`   ... and ${sample.questions.length - 5} more`);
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
    generateQuestions,
    QUESTION_TEMPLATES
};