// backend/scripts/enrichExamples.js
const fs = require('fs');
const path = require('path');

/**
 * Example templates for different legal concepts
 */
const EXAMPLE_TEMPLATES = {
    // Identity Theft
    'identity theft': [
        'Using another person\'s Gmail account without permission to send emails',
        'Stealing someone\'s OTP (One-Time Password) to access their bank account',
        'Creating a fake profile using someone else\'s name and photographs on social media',
        'Using stolen Aadhaar or PAN card details to apply for loans or credit cards',
        'Hacking into someone\'s social media account and impersonating them online'
    ],
    'hacking': [
        'An employee uses a password-cracking tool to gain access to the company\'s financial database',
        'A hacker exploits a vulnerability in a website to steal customer credit card information',
        'Using brute-force techniques to guess the administrative password of a server',
        'Penetrating a hospital\'s electronic health record system to access patient data',
        'A cybercriminal uses phishing to gain access to a company\'s email system and steal trade secrets'
    ],
    'phishing': [
        'Receiving a fake email that appears to be from your bank asking you to verify your account details',
        'A text message claiming you won a lottery and asking you to click a link to claim the prize',
        'A WhatsApp message from a scammer pretending to be a relative in need of money',
        'An email pretending to be from the Income Tax Department asking for your PAN details',
        'A fake job offer email asking for bank account details for salary processing'
    ],
    'data breach': [
        'A company\'s poorly secured database is hacked, exposing customer names, addresses, and phone numbers',
        'An employee loses a laptop containing unencrypted customer data',
        'A hospital\'s patient records are leaked due to inadequate access controls',
        'An e-commerce website\'s payment system is compromised, exposing credit card information',
        'A school\'s student database is exposed online due to misconfigured cloud storage'
    ],
    'privacy violation': [
        'Sharing a private photograph of someone on social media without their consent',
        'A landlord installing a hidden camera in a rented apartment without the tenant\'s knowledge',
        'A former partner sharing intimate images of you online without permission',
        'A company selling customer data to third parties without obtaining proper consent',
        'Publishing someone\'s personal phone number and address online without their consent'
    ],
    'cyber stalking': [
        'Repeatedly sending threatening messages to someone on social media after being blocked',
        'Using fake social media accounts to track someone\'s daily activities online',
        'Posting false and defamatory information about someone online with the intent to harm their reputation',
        'Creating multiple fake profiles to harass someone across different platforms',
        'Using location-tracking features to monitor someone\'s movements without their knowledge'
    ],
    'defamation': [
        'Posting false allegations about a colleague on LinkedIn that damages their professional reputation',
        'Publishing a negative review about a business with false information',
        'Sharing a fake screenshot of a private conversation to defame someone online',
        'Creating a website with false information about a public figure to damage their credibility',
        'Posting on social media that a competitor engaged in illegal activities without evidence'
    ],
    'consent': [
        'A mobile app collects user data without displaying a proper privacy policy or obtaining consent',
        'A company uses customer data for marketing purposes without explicit permission',
        'A website tracks user behavior using cookies without providing a clear opt-out option',
        'An employer collects employee biometric data without informing them how it will be used',
        'A hospital shares patient data with insurance companies without obtaining patient consent'
    ],
    'encryption': [
        'A company fails to encrypt customer data, leading to a massive data breach',
        'A lawyer sends confidential client documents without encryption, exposing them to interception',
        'A hospital stores patient records on an unencrypted server, violating data protection standards',
        'An employee\'s laptop with sensitive corporate data is stolen, but the data is encrypted and protected',
        'A company implements end-to-end encryption for customer communications, ensuring privacy'
    ],
    'access control': [
        'An employee has access to sensitive financial data that they do not need for their job duties',
        'A former employee\'s account remains active after leaving the company, leading to unauthorized access',
        'A system allows anyone to access administrative functions without proper authentication',
        'An organization fails to implement role-based access, allowing employees to view confidential information',
        'A contractor has access to company data without proper supervision or logging'
    ],
    'cyberbullying': [
        'A student creates a fake social media account to spread rumors about a classmate',
        'Sending hateful and abusive messages to someone on Instagram',
        'Creating a poll on social media to mock a classmate\'s appearance',
        'A group of people team up to harass someone online using multiple accounts',
        'Posting edited photographs of someone to embarrass them publicly on social media'
    ],
    'copyright infringement': [
        'Downloading and distributing copyrighted movies illegally online',
        'Using copyrighted music in a YouTube video without obtaining proper license',
        'Copying code from an open-source project without complying with the license terms',
        'Uploading pirated software to a file-sharing website',
        'A website hosting copyrighted articles without permission from the publisher'
    ],
    'spamming': [
        'Sending bulk promotional emails to users who have not opted in to receive them',
        'A telemarketing company sends unsolicited SMS messages to a large number of phone numbers',
        'An online seller sends promotional WhatsApp messages to contacts without their consent',
        'A company uses harvested email addresses to send unsolicited marketing campaigns',
        'Fake reviews and promotional messages posted on online forums and social media platforms'
    ],
    'digital signature': [
        'A person forges a digital signature to fraudulently transfer property ownership',
        'A company uses digital signatures to authenticate legally binding contracts electronically',
        'An employee uses another person\'s digital signature certificate without permission',
        'A business implements digital signatures for secure document verification and authentication',
        'A government agency uses digital signatures to authenticate official electronic documents'
    ],
    'data fiduciary': [
        'A social media company collects user data without proper consent or transparency',
        'A bank shares customer financial data with third parties without obtaining permission',
        'A healthcare provider mishandles patient data, leading to a privacy breach',
        'An e-commerce company uses customer data for purposes beyond what was originally stated',
        'A company fails to implement adequate security measures to protect user data'
    ]
};

/**
 * Generate examples for a document
 */
function generateExamples(document) {
    const examples = [];
    const content = (document.content || '').toLowerCase();
    const title = (document.title || '').toLowerCase();
    const keywords = (document.keywords || []).map(k => k.toLowerCase());
    const offenceTypes = (document.offenceType || []).map(o => o.toLowerCase());

    // Collection of concepts to check
    const conceptsToCheck = new Set();

    // Add from keywords
    for (const keyword of keywords) {
        conceptsToCheck.add(keyword);
        // Check if keyword matches any template key
        for (const [concept, _] of Object.entries(EXAMPLE_TEMPLATES)) {
            if (keyword.includes(concept) || concept.includes(keyword)) {
                conceptsToCheck.add(concept);
            }
        }
    }

    // Add from offence types
    for (const offence of offenceTypes) {
        conceptsToCheck.add(offence);
        for (const [concept, _] of Object.entries(EXAMPLE_TEMPLATES)) {
            if (offence.includes(concept) || concept.includes(offence)) {
                conceptsToCheck.add(concept);
            }
        }
    }

    // Add from content analysis
    for (const [concept, _] of Object.entries(EXAMPLE_TEMPLATES)) {
        if (content.includes(concept)) {
            conceptsToCheck.add(concept);
        }
    }

    // Add from title
    for (const [concept, _] of Object.entries(EXAMPLE_TEMPLATES)) {
        if (title.includes(concept)) {
            conceptsToCheck.add(concept);
        }
    }

    // Generate examples from matched concepts
    const conceptsUsed = new Set();
    for (const concept of conceptsToCheck) {
        const matchingKey = Object.keys(EXAMPLE_TEMPLATES).find(
            key => concept.includes(key) || key.includes(concept)
        );
        if (matchingKey && !conceptsUsed.has(matchingKey)) {
            const templateExamples = EXAMPLE_TEMPLATES[matchingKey];
            // Take first 2 examples from matched concept
            for (const example of templateExamples.slice(0, 2)) {
                examples.push({
                    concept: matchingKey,
                    description: example,
                    type: 'real_world'
                });
                conceptsUsed.add(matchingKey);
            }
        }
    }

    // If no specific examples found, add generic legal examples
    if (examples.length === 0) {
        const genericExamples = [
            'A company fails to comply with legal requirements, leading to regulatory penalties',
            'An individual violates a law and faces legal consequences',
            'An organization implements proper legal compliance measures to avoid liability',
            'A legal provision is applied to a real-world scenario to protect rights'
        ];
        for (const example of genericExamples) {
            examples.push({
                concept: 'general_legal',
                description: example,
                type: 'generic'
            });
        }
    }

    // Remove duplicates
    const uniqueExamples = [];
    const seenDescriptions = new Set();
    for (const example of examples) {
        if (!seenDescriptions.has(example.description)) {
            seenDescriptions.add(example.description);
            uniqueExamples.push(example);
        }
    }

    // Limit to 5 examples
    return uniqueExamples.slice(0, 5);
}

/**
 * Main enrichment function
 */
async function enrich(document, options = {}) {
    const {
        preserveExisting = true
    } = options;

    // Start with existing examples if preserving
    let examples = [];
    if (preserveExisting && document.examples && Array.isArray(document.examples)) {
        examples = [...document.examples];
    }

    // Generate new examples
    const generatedExamples = generateExamples(document);

    // Merge and deduplicate
    const existingDescriptions = new Set(examples.map(e => e.description));
    for (const example of generatedExamples) {
        if (!existingDescriptions.has(example.description)) {
            examples.push(example);
            existingDescriptions.add(example.description);
        }
    }

    // Sort by type (real_world first)
    examples.sort((a, b) => {
        if (a.type === 'real_world' && b.type !== 'real_world') return -1;
        if (b.type === 'real_world' && a.type !== 'real_world') return 1;
        return 0;
    });

    // Limit to 5 examples
    if (examples.length > 5) {
        examples = examples.slice(0, 5);
    }

    return {
        ...document,
        examples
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
            console.warn(`[WARN] Failed to enrich examples for ${doc.id || 'unknown'}: ${error.message}`);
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
    console.log('  Examples Enrichment');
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
        const outputPath = inputPath.replace('.json', '.examples.json');
        fs.writeFileSync(outputPath, JSON.stringify(enriched, null, 2));
        
        console.log(`✅ Enriched ${documents.length} documents`);
        console.log(`📁 Output: ${outputPath}`);

        // Show sample
        if (enriched.length > 0) {
            const sample = enriched.find(d => d.examples && d.examples.length > 0);
            if (sample) {
                console.log('\n📋 Sample examples:');
                console.log(`   Document: ${sample.id}`);
                for (const example of sample.examples.slice(0, 3)) {
                    const typeLabel = example.type === 'real_world' ? '🔵 Real-world' : '📘 Generic';
                    console.log(`   ${typeLabel}: ${example.description}`);
                }
                if (sample.examples.length > 3) {
                    console.log(`   ... and ${sample.examples.length - 3} more`);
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
    generateExamples,
    EXAMPLE_TEMPLATES
};