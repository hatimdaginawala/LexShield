// backend/scripts/seed.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

const logger = require('../config/logger');
const { connectDB } = require('../config/database');
const User = require('../models/userModel');
const Document = require('../models/documentModel');
const ChatHistory = require('../models/chatHistoryModel');
const ComplianceChecklist = require('../models/complianceModel');
const Policy = require('../models/policyModel');
const { USER_ROLES } = require('../utils/constants');

// Sample seed data
const seedData = {
  users: [
    {
      name: 'Admin User',
      email: 'admin@cyberlaw.ai',
      password: 'Admin@123456',
      role: USER_ROLES.ADMIN,
      isActive: true,
      isEmailVerified: true
    },
    {
      name: 'Test User',
      email: 'test@cyberlaw.ai',
      password: 'Test@123456',
      role: USER_ROLES.USER,
      isActive: true,
      isEmailVerified: true
    }
  ],

  documents: [
    {
      documentId: 'DPDP-SECTION-1',
      documentName: 'Digital Personal Data Protection Act, 2023',
      documentType: 'Act',
      actName: 'Digital Personal Data Protection Act, 2023',
      chapter: 'PRELIMINARY',
      chapterNumber: 'I',
      section: '1',
      title: 'Short title and commencement',
      keywords: ['Digital Personal Data Protection Act', 'commencement', 'notification'],
      summary: 'This section provides the short title and commencement date of the Act.',
      content: '(1) This Act may be called the Digital Personal Data Protection Act, 2023.\n\n(2) It shall come into force on such date as the Central Government may, by notification in the Official Gazette, appoint.',
      embeddingText: 'Digital Personal Data Protection Act, 2023 Section 1 Short title and commencement',
      sourcePage: '1',
      effectiveDate: new Date('2023-08-11'),
      isIndexed: true,
      vectorId: 0
    },
    {
      documentId: 'DPDP-SECTION-4',
      documentName: 'Digital Personal Data Protection Act, 2023',
      documentType: 'Act',
      actName: 'Digital Personal Data Protection Act, 2023',
      chapter: 'OBLIGATIONS OF DATA FIDUCIARY',
      chapterNumber: 'II',
      section: '4',
      title: 'Grounds for processing personal data',
      keywords: ['processing', 'personal data', 'consent', 'legitimate uses'],
      summary: 'A person may process personal data only with consent or for legitimate uses.',
      content: '(1) A person may process the personal data of a Data Principal only in accordance with the provisions of this Act and for a lawful purpose,\n(a) for which the Data Principal has given her consent; or\n(b) for certain legitimate uses.',
      embeddingText: 'Digital Personal Data Protection Act, 2023 Section 4 Grounds for processing personal data',
      sourcePage: '4',
      effectiveDate: new Date('2023-08-11'),
      isIndexed: true,
      vectorId: 1
    },
    {
      documentId: 'CERT-IN-DIRECTION-2',
      documentName: 'CERT-In Directions 2022',
      documentType: 'Notification',
      actName: 'Information Technology Act, 2000',
      section: '70B',
      title: 'Mandatory Reporting of Cyber Incidents',
      keywords: ['CERT-In', 'cyber incident', 'reporting', '6 hours'],
      summary: 'All service providers must report cyber incidents to CERT-In within 6 hours.',
      content: 'Any service provider, intermediary, data centre, body corporate and Government organisation shall mandatorily report cyber incidents to CERT-In within 6 hours of noticing such incidents.',
      embeddingText: 'CERT-In Directions 2022 Mandatory Reporting of Cyber Incidents within 6 hours',
      sourcePage: '2',
      effectiveDate: new Date('2022-04-28'),
      isIndexed: true,
      vectorId: 2
    },
    {
      documentId: 'CERT-IN-DIRECTION-4',
      documentName: 'CERT-In Directions 2022',
      documentType: 'Notification',
      actName: 'Information Technology Act, 2000',
      section: '70B',
      title: 'Maintenance of Logs',
      keywords: ['logs', 'ICT systems', '180 days', 'CERT-In'],
      summary: 'All organizations must maintain ICT system logs for 180 days.',
      content: 'All service providers, intermediaries, data centres, body corporate and Government organisations shall mandatorily enable logs of all their ICT systems and maintain them securely for a rolling period of 180 days.',
      embeddingText: 'CERT-In Directions 2022 Maintenance of Logs for 180 days',
      sourcePage: '3',
      effectiveDate: new Date('2022-04-28'),
      isIndexed: true,
      vectorId: 3
    },
    {
      documentId: 'IT-RULES-SECTION-3',
      documentName: 'Information Technology Rules, 2021',
      documentType: 'Rule',
      actName: 'Information Technology Act, 2000',
      section: '3',
      title: 'Due diligence by intermediary',
      keywords: ['intermediary', 'due diligence', 'prohibited content', 'grievance'],
      summary: 'Intermediaries must observe due diligence in discharging their duties.',
      content: 'An intermediary shall prominently publish on its website, mobile based application or both, the rules and regulations, privacy policy and user agreement.',
      embeddingText: 'IT Rules 2021 Due diligence by intermediary',
      sourcePage: '5',
      effectiveDate: new Date('2021-05-26'),
      isIndexed: true,
      vectorId: 4
    },
    {
      documentId: 'DPDP-SECTION-6',
      documentName: 'Digital Personal Data Protection Act, 2023',
      documentType: 'Act',
      actName: 'Digital Personal Data Protection Act, 2023',
      chapter: 'OBLIGATIONS OF DATA FIDUCIARY',
      chapterNumber: 'II',
      section: '6',
      title: 'Consent',
      keywords: ['consent', 'Data Principal', 'Data Fiduciary', 'free consent', 'withdrawal'],
      summary: 'Consent must be free, specific, informed, and unambiguous.',
      content: 'The consent given by the Data Principal shall be free, specific, informed, unconditional and unambiguous with a clear affirmative action.',
      embeddingText: 'Digital Personal Data Protection Act, 2023 Section 6 Consent requirements',
      sourcePage: '5',
      effectiveDate: new Date('2023-08-11'),
      isIndexed: true,
      vectorId: 5
    },
    {
      documentId: 'CERT-GUIDELINES-SEC-14',
      documentName: 'CERT-In Guidelines for Government Entities',
      documentType: 'Guideline',
      actName: 'Information Technology Act, 2000',
      section: '14',
      title: 'Incident Response Framework',
      keywords: ['incident response', 'CERT-In', 'security monitoring', 'incident management'],
      summary: 'Organizations must implement incident response framework with four key phases.',
      content: 'There are four key phases to Incident Response: Preparation, Detection and Analysis, Containment and Eradication, and Recovery & Lessons Learned.',
      embeddingText: 'CERT-In Guidelines Incident Response Framework',
      sourcePage: '34',
      effectiveDate: new Date('2022-01-01'),
      isIndexed: true,
      vectorId: 6
    },
    {
      documentId: 'DPDP-SECTION-8',
      documentName: 'Digital Personal Data Protection Act, 2023',
      documentType: 'Act',
      actName: 'Digital Personal Data Protection Act, 2023',
      chapter: 'OBLIGATIONS OF DATA FIDUCIARY',
      chapterNumber: 'II',
      section: '8',
      title: 'General obligations of Data Fiduciary',
      keywords: ['Data Fiduciary', 'obligations', 'security safeguards', 'data breach'],
      summary: 'Data Fiduciaries must implement security safeguards and report data breaches.',
      content: 'A Data Fiduciary shall protect personal data in its possession or under its control by taking reasonable security safeguards to prevent personal data breach.',
      embeddingText: 'Digital Personal Data Protection Act, 2023 Section 8 General obligations of Data Fiduciary',
      sourcePage: '7',
      effectiveDate: new Date('2023-08-11'),
      isIndexed: true,
      vectorId: 7
    }
  ],

complianceChecklists: [
  {
    title: 'Startup Cybersecurity Compliance Checklist',
    organizationType: 'startup',
    organizationName: 'CyberLaw AI Inc.',
    industry: 'Legal Technology',
    employeeCount: 15,
    complianceAreas: ['data-protection', 'cyber-security', 'incident-response', 'employee-policy'],
    priority: 'high',
    status: 'active',
    items: [
      {
        itemId: 'START-1',
        category: 'data-protection',
        description: 'Implement data protection policy as per DPDP Act, 2023',
        legalReference: {
          actName: 'Digital Personal Data Protection Act, 2023',
          section: '4-8',
          description: 'Obligations of Data Fiduciary'
        },
        priority: 'high',
        status: 'completed',
        evidenceRequired: true,
        completedAt: new Date()
      },
      {
        itemId: 'START-2',
        category: 'cyber-security',
        description: 'Implement security measures to protect personal data',
        legalReference: {
          actName: 'Digital Personal Data Protection Act, 2023',
          section: '8(5)',
          description: 'Reasonable security safeguards'
        },
        priority: 'high',
        status: 'in-progress',
        evidenceRequired: true
      },
      {
        itemId: 'START-3',
        category: 'incident-response',
        description: 'Report cyber incidents to CERT-In within 6 hours',
        legalReference: {
          actName: 'CERT-In Directions 2022',
          section: 'Direction 2',
          description: 'Mandatory Reporting'
        },
        priority: 'high',
        status: 'pending',
        evidenceRequired: true
      },
      {
        itemId: 'START-4',
        category: 'employee-policy',
        description: 'Train employees on cybersecurity basics',
        legalReference: {
          actName: 'CERT-In Guidelines',
          section: '11',
          description: 'User awareness'
        },
        priority: 'medium',
        status: 'pending',
        evidenceRequired: false
      }
    ]
  }
],

  policies: [
    {
      title: 'Cybersecurity Policy',
      type: 'cybersecurity',
      organizationName: 'CyberLaw AI Inc.',
      version: '1.0',
      status: 'approved',
      metadata: {
        effectiveDate: new Date(),
        reviewDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        tags: ['cybersecurity', 'infosec']
      },
      sections: [
        {
          title: 'Purpose and Scope',
          content: 'This Cybersecurity Policy establishes the framework for protecting CyberLaw AI Inc.\'s information assets, systems, and networks from cyber threats.',
          legalReferences: [
            {
              actName: 'Information Technology Act, 2000',
              section: '43A',
              description: 'Compensation for failure to protect data'
            }
          ],
          order: 1
        },
        {
          title: 'Information Security Governance',
          content: 'CyberLaw AI Inc. shall establish an Information Security Management System (ISMS) with clearly defined roles and responsibilities.',
          legalReferences: [
            {
              actName: 'CERT-In Guidelines',
              section: '3.1',
              description: 'Nominate a Chief Information Security Officer'
            }
          ],
          order: 2
        },
        {
          title: 'Access Control',
          content: 'Access to organizational systems and data shall be based on the principle of least privilege.',
          legalReferences: [
            {
              actName: 'CERT-In Guidelines',
              section: '5.1',
              description: 'Need to know access'
            }
          ],
          order: 3
        }
      ]
    },
    {
      title: 'Data Protection Policy',
      type: 'data-protection',
      organizationName: 'CyberLaw AI Inc.',
      version: '1.0',
      status: 'draft',
      metadata: {
        effectiveDate: new Date(),
        reviewDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
        tags: ['data-protection', 'privacy']
      },
      sections: [
        {
          title: 'Purpose and Applicability',
          content: 'This Data Protection Policy establishes the framework for processing personal data in compliance with the Digital Personal Data Protection Act, 2023.',
          legalReferences: [
            {
              actName: 'Digital Personal Data Protection Act, 2023',
              section: '3',
              description: 'Application of Act'
            }
          ],
          order: 1
        },
        {
          title: 'Data Collection and Consent',
          content: 'Personal data shall only be collected for specified, legitimate purposes. Valid consent shall be obtained before processing personal data.',
          legalReferences: [
            {
              actName: 'Digital Personal Data Protection Act, 2023',
              section: '6',
              description: 'Consent requirements'
            }
          ],
          order: 2
        }
      ]
    }
  ],

  chatHistory: [
    {
      title: 'Understanding DPDP Act, 2023',
      messages: [
        {
          role: 'user',
          content: 'What is the Digital Personal Data Protection Act, 2023?',
          timestamp: new Date(Date.now() - 3600000)
        },
        {
          role: 'assistant',
          content: 'The Digital Personal Data Protection Act, 2023 is a comprehensive law that regulates the processing of personal data in India. It establishes the framework for data protection, sets out obligations for Data Fiduciaries, and provides rights to Data Principals. The Act applies to processing of digital personal data within India and outside India when offering goods or services to Data Principals in India.',
          citations: [
            {
              documentName: 'Digital Personal Data Protection Act, 2023',
              actName: 'Digital Personal Data Protection Act, 2023',
              section: '1',
              title: 'Short title and commencement'
            }
          ],
          timestamp: new Date(Date.now() - 3500000)
        },
        {
          role: 'user',
          content: 'What are the key obligations of Data Fiduciaries under the DPDP Act?',
          timestamp: new Date(Date.now() - 3000000)
        },
        {
          role: 'assistant',
          content: 'Data Fiduciaries have several key obligations under the DPDP Act:\n1. Process personal data only with consent or for legitimate uses\n2. Provide notice to Data Principals about processing\n3. Implement reasonable security safeguards\n4. Report personal data breaches to the Board and affected Data Principals\n5. Establish grievance redressal mechanisms\n6. Erase personal data when consent is withdrawn or purpose is served',
          citations: [
            {
              documentName: 'Digital Personal Data Protection Act, 2023',
              actName: 'Digital Personal Data Protection Act, 2023',
              section: '4',
              title: 'Grounds for processing personal data'
            },
            {
              documentName: 'Digital Personal Data Protection Act, 2023',
              actName: 'Digital Personal Data Protection Act, 2023',
              section: '8',
              title: 'General obligations of Data Fiduciary'
            }
          ],
          timestamp: new Date(Date.now() - 2900000)
        }
      ],
      metadata: {
        totalMessages: 4,
        questionCount: 2
      }
    }
  ]
};

/**
 * Clear existing seed data
 */
async function clearData() {
  logger.info('Clearing existing seed data...');
  
  await User.deleteMany({});
  await Document.deleteMany({});
  await ChatHistory.deleteMany({});
  await ComplianceChecklist.deleteMany({});
  await Policy.deleteMany({});
  
  logger.info('✅ Existing data cleared');
}

/**
 * Seed users
 */
async function seedUsers() {
  logger.info('Seeding users...');
  
  const users = [];
  for (const userData of seedData.users) {
    const user = new User(userData);
    // Password will be hashed by pre-save middleware
    await user.save();
    users.push(user);
    logger.info(`✅ User created: ${user.email} (${user.role})`);
  }
  
  return users;
}

/**
 * Seed documents
 */
async function seedDocuments() {
  logger.info('Seeding documents...');
  
  const documents = [];
  let vectorId = 0;
  
  for (const docData of seedData.documents) {
    // Check if document already exists
    const existing = await Document.findOne({ documentId: docData.documentId });
    if (existing) {
      logger.info(`⏭️ Document already exists: ${docData.documentId}`);
      continue;
    }
    
    const doc = new Document({
      ...docData,
      vectorId: vectorId++,
      isIndexed: true,
      processedAt: new Date()
    });
    await doc.save();
    documents.push(doc);
    logger.info(`✅ Document created: ${docData.documentId}`);
  }
  
  return documents;
}

/**
 * Seed compliance checklists
 */
async function seedComplianceChecklists(users) {
  logger.info('Seeding compliance checklists...');
  
  const checklists = [];
  const user = users.find(u => u.role === 'admin') || users[0];
  
  for (const checklistData of seedData.complianceChecklists) {
    // Calculate metadata
    const totalItems = checklistData.items.length;
    const completedItems = checklistData.items.filter(i => i.status === 'completed').length;
    const inProgressItems = checklistData.items.filter(i => i.status === 'in-progress').length;
    const pendingItems = checklistData.items.filter(i => i.status === 'pending').length;
    const notApplicableItems = checklistData.items.filter(i => i.status === 'not-applicable').length;
    
    const checklist = new ComplianceChecklist({
      userId: user._id,
      ...checklistData,
      metadata: {
        totalItems,
        completedItems,
        inProgressItems,
        pendingItems,
        notApplicableItems,
        completionPercentage: totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0
      }
    });
    
    await checklist.save();
    checklists.push(checklist);
    logger.info(`✅ Compliance checklist created: ${checklist.title}`);
  }
  
  return checklists;
}

/**
 * Seed policies
 */
async function seedPolicies(users) {
  logger.info('Seeding policies...');
  
  const policies = [];
  const user = users.find(u => u.role === 'admin') || users[0];
  
  for (const policyData of seedData.policies) {
    const policy = new Policy({
      userId: user._id,
      ...policyData
    });
    
    await policy.save();
    policies.push(policy);
    logger.info(`✅ Policy created: ${policy.title}`);
  }
  
  return policies;
}

/**
 * Seed chat history
 */
async function seedChatHistory(users) {
  logger.info('Seeding chat history...');
  
  const chats = [];
  const user = users.find(u => u.role === 'user') || users[0];
  
  for (const chatData of seedData.chatHistory) {
    const chat = new ChatHistory({
      userId: user._id,
      ...chatData
    });
    
    await chat.save();
    chats.push(chat);
    logger.info(`✅ Chat created: ${chat.title}`);
  }
  
  return chats;
}

/**
 * Generate summary report
 */
async function generateSummary(users, documents, checklists, policies, chats) {
  logger.info('\n' + '='.repeat(60));
  logger.info('  SEED DATA SUMMARY');
  logger.info('='.repeat(60));
  logger.info(`  Users:                    ${users.length}`);
  logger.info(`  Documents:                ${documents.length}`);
  logger.info(`  Compliance Checklists:    ${checklists.length}`);
  logger.info(`  Policies:                 ${policies.length}`);
  logger.info(`  Chat History:             ${chats.length}`);
  logger.info('='.repeat(60));
  logger.info('\n  Admin Login:');
  logger.info(`    Email:    admin@cyberlaw.ai`);
  logger.info(`    Password: Admin@123456`);
  logger.info('\n  Test User Login:');
  logger.info(`    Email:    test@cyberlaw.ai`);
  logger.info(`    Password: Test@123456`);
  logger.info('='.repeat(60));
}

/**
 * Main seed function
 */
async function seed() {
  try {
    console.log('\n========================================');
    console.log('  CyberLaw AI - Seed Data');
    console.log('========================================\n');

    // Connect to MongoDB
    console.log('1. Connecting to MongoDB...');
    await connectDB();
    console.log('   ✅ Connected\n');

    // Clear existing data
    console.log('2. Clearing existing data...');
    await clearData();
    console.log('   ✅ Cleared\n');

    // Seed users
    console.log('3. Creating users...');
    const users = await seedUsers();
    console.log(`   ✅ ${users.length} users created\n`);

    // Seed documents
    console.log('4. Creating documents...');
    const documents = await seedDocuments();
    console.log(`   ✅ ${documents.length} documents created\n`);

    // Seed compliance checklists
    console.log('5. Creating compliance checklists...');
    const checklists = await seedComplianceChecklists(users);
    console.log(`   ✅ ${checklists.length} checklists created\n`);

    // Seed policies
    console.log('6. Creating policies...');
    const policies = await seedPolicies(users);
    console.log(`   ✅ ${policies.length} policies created\n`);

    // Seed chat history
    console.log('7. Creating chat history...');
    const chats = await seedChatHistory(users);
    console.log(`   ✅ ${chats.length} chats created\n`);

    // Generate summary
    await generateSummary(users, documents, checklists, policies, chats);

    console.log('\n========================================');
    console.log('  Seed Completed Successfully!');
    console.log('========================================\n');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Seed failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run seed
seed();