// backend/templates/complianceTemplates.js

/**
 * Compliance checklist templates for different organization types
 */
const complianceTemplates = {
  company: {
    title: 'Corporate Cyber Law Compliance Checklist',
    areas: [
      'data-protection',
      'cyber-security',
      'incident-response',
      'employee-policy',
      'infrastructure',
      'third-party',
      'audit',
      'training',
      'documentation',
      'reporting'
    ],
    items: [
      {
        itemId: 'DP-1',
        category: 'data-protection',
        description: 'Implement data protection policy as per DPDP Act, 2023',
        legalReference: {
          actName: 'Digital Personal Data Protection Act, 2023',
          section: '4-8',
          description: 'Obligations of Data Fiduciary'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'DP-2',
        category: 'data-protection',
        description: 'Appoint a Data Protection Officer (DPO)',
        legalReference: {
          actName: 'Digital Personal Data Protection Act, 2023',
          section: '10',
          description: 'Data Protection Officer'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'DP-3',
        category: 'data-protection',
        description: 'Implement consent management system for data processing',
        legalReference: {
          actName: 'Digital Personal Data Protection Act, 2023',
          section: '6',
          description: 'Consent requirements'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'CS-1',
        category: 'cyber-security',
        description: 'Implement security measures to protect personal data',
        legalReference: {
          actName: 'Digital Personal Data Protection Act, 2023',
          section: '8(5)',
          description: 'Reasonable security safeguards'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'CS-2',
        category: 'cyber-security',
        description: 'Deploy firewall and intrusion detection systems',
        legalReference: {
          actName: 'CERT-In Guidelines',
          section: '4.1',
          description: 'Network and infrastructure security'
        },
        priority: 'medium',
        evidenceRequired: true
      },
      {
        itemId: 'CS-3',
        category: 'cyber-security',
        description: 'Implement anti-virus and anti-malware protection on all systems',
        legalReference: {
          actName: 'CERT-In Guidelines',
          section: '10.1',
          description: 'Desktop Security'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'IR-1',
        category: 'incident-response',
        description: 'Establish incident response plan for cyber incidents',
        legalReference: {
          actName: 'CERT-In Directions 2022',
          section: '14',
          description: 'Incident Response Framework'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'IR-2',
        category: 'incident-response',
        description: 'Report cyber incidents to CERT-In within 6 hours',
        legalReference: {
          actName: 'CERT-In Directions 2022',
          section: 'Direction 2',
          description: 'Mandatory Reporting of Cyber Incidents'
        },
        priority: 'critical',
        evidenceRequired: true
      },
      {
        itemId: 'IR-3',
        category: 'incident-response',
        description: 'Maintain logs of ICT systems for 180 days',
        legalReference: {
          actName: 'CERT-In Directions 2022',
          section: 'Direction 4',
          description: 'Maintenance of Logs'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'EP-1',
        category: 'employee-policy',
        description: 'Implement Acceptable Usage Policy for employees',
        legalReference: {
          actName: 'IT Intermediary Guidelines, 2021',
          section: '3(1)(b)',
          description: 'Due diligence by intermediary'
        },
        priority: 'medium',
        evidenceRequired: true
      },
      {
        itemId: 'EP-2',
        category: 'employee-policy',
        description: 'Provide cybersecurity awareness training to employees',
        legalReference: {
          actName: 'CERT-In Guidelines',
          section: '11',
          description: 'User awareness and Training'
        },
        priority: 'medium',
        evidenceRequired: true
      },
      {
        itemId: 'TP-1',
        category: 'third-party',
        description: 'Sign NDAs with all third-party vendors',
        legalReference: {
          actName: 'CERT-In Guidelines',
          section: '8',
          description: 'Third party access and Outsourcing'
        },
        priority: 'medium',
        evidenceRequired: true
      },
      {
        itemId: 'AUD-1',
        category: 'audit',
        description: 'Conduct internal security audit every 6 months',
        legalReference: {
          actName: 'CERT-In Guidelines',
          section: '15.3',
          description: 'Periodicity and nature of audits'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'AUD-2',
        category: 'audit',
        description: 'Conduct third-party security audit annually',
        legalReference: {
          actName: 'CERT-In Guidelines',
          section: '15.3',
          description: 'Third-party audits'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'DOC-1',
        category: 'documentation',
        description: 'Maintain inventory of all ICT assets',
        legalReference: {
          actName: 'CERT-In Guidelines',
          section: '3.6',
          description: 'Inventory management'
        },
        priority: 'medium',
        evidenceRequired: true
      }
    ]
  },

  'educational-institution': {
    title: 'Educational Institution Cyber Law Compliance Checklist',
    areas: [
      'data-protection',
      'cyber-security',
      'incident-response',
      'employee-policy',
      'infrastructure',
      'training',
      'documentation'
    ],
    items: [
      {
        itemId: 'EDU-1',
        category: 'data-protection',
        description: 'Implement data protection policy for student data',
        legalReference: {
          actName: 'Digital Personal Data Protection Act, 2023',
          section: '4-8',
          description: 'Obligations of Data Fiduciary'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'EDU-2',
        category: 'data-protection',
        description: 'Obtain consent from parents/guardians for student data processing',
        legalReference: {
          actName: 'Digital Personal Data Protection Act, 2023',
          section: '6',
          description: 'Consent for children'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'EDU-3',
        category: 'cyber-security',
        description: 'Implement firewall and internet filtering for student access',
        legalReference: {
          actName: 'IT Intermediary Guidelines, 2021',
          section: '3(1)(b)',
          description: 'Prohibited content'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'EDU-4',
        category: 'cyber-security',
        description: 'Monitor for child sexual abuse material (CSAM)',
        legalReference: {
          actName: 'IT Intermediary Guidelines, 2021',
          section: '4(4)',
          description: 'Proactive identification'
        },
        priority: 'critical',
        evidenceRequired: true
      },
      {
        itemId: 'EDU-5',
        category: 'incident-response',
        description: 'Report cyber incidents to CERT-In within 6 hours',
        legalReference: {
          actName: 'CERT-In Directions 2022',
          section: 'Direction 2',
          description: 'Mandatory Reporting'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'EDU-6',
        category: 'employee-policy',
        description: 'Implement cyber safety curriculum for students',
        legalReference: {
          actName: 'CERT-In Guidelines',
          section: '11',
          description: 'User awareness and Training'
        },
        priority: 'medium',
        evidenceRequired: true
      }
    ]
  },

  'small-business': {
    title: 'Small Business Cyber Law Compliance Checklist',
    areas: [
      'data-protection',
      'cyber-security',
      'incident-response',
      'employee-policy',
      'third-party'
    ],
    items: [
      {
        itemId: 'SB-1',
        category: 'data-protection',
        description: 'Implement basic data protection measures',
        legalReference: {
          actName: 'Digital Personal Data Protection Act, 2023',
          section: '8(5)',
          description: 'Reasonable security safeguards'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'SB-2',
        category: 'cyber-security',
        description: 'Install anti-virus software on all systems',
        legalReference: {
          actName: 'CERT-In Guidelines',
          section: '10.1',
          description: 'Desktop Security'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'SB-3',
        category: 'cyber-security',
        description: 'Enable 2-factor authentication for business accounts',
        legalReference: {
          actName: 'CERT-In Guidelines',
          section: '5.3',
          description: 'Authentication mechanism'
        },
        priority: 'medium',
        evidenceRequired: true
      },
      {
        itemId: 'SB-4',
        category: 'incident-response',
        description: 'Report cyber incidents to CERT-In within 6 hours',
        legalReference: {
          actName: 'CERT-In Directions 2022',
          section: 'Direction 2',
          description: 'Mandatory Reporting'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'SB-5',
        category: 'employee-policy',
        description: 'Train employees on cybersecurity basics',
        legalReference: {
          actName: 'CERT-In Guidelines',
          section: '11',
          description: 'User awareness'
        },
        priority: 'medium',
        evidenceRequired: true
      }
    ]
  },

  'hospital': {
    title: 'Hospital Cyber Law Compliance Checklist',
    areas: [
      'data-protection',
      'cyber-security',
      'incident-response',
      'employee-policy',
      'infrastructure',
      'third-party'
    ],
    items: [
      {
        itemId: 'HOSP-1',
        category: 'data-protection',
        description: 'Implement medical data protection policy',
        legalReference: {
          actName: 'Digital Personal Data Protection Act, 2023',
          section: '4-8',
          description: 'Obligations of Data Fiduciary'
        },
        priority: 'critical',
        evidenceRequired: true
      },
      {
        itemId: 'HOSP-2',
        category: 'data-protection',
        description: 'Protect patient health information (PHI)',
        legalReference: {
          actName: 'Digital Personal Data Protection Act, 2023',
          section: '8(5)',
          description: 'Security safeguards'
        },
        priority: 'critical',
        evidenceRequired: true
      },
      {
        itemId: 'HOSP-3',
        category: 'cyber-security',
        description: 'Secure medical IoT devices and systems',
        legalReference: {
          actName: 'CERT-In Guidelines',
          section: '4.5',
          description: 'Network security measures'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'HOSP-4',
        category: 'incident-response',
        description: 'Report cyber incidents to CERT-In within 6 hours',
        legalReference: {
          actName: 'CERT-In Directions 2022',
          section: 'Direction 2',
          description: 'Mandatory Reporting'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'HOSP-5',
        category: 'employee-policy',
        description: 'Train staff on medical data privacy',
        legalReference: {
          actName: 'CERT-In Guidelines',
          section: '11',
          description: 'User awareness'
        },
        priority: 'high',
        evidenceRequired: true
      }
    ]
  },

  'startup': {
    title: 'Startup Cyber Law Compliance Checklist',
    areas: [
      'data-protection',
      'cyber-security',
      'incident-response',
      'employee-policy',
      'third-party'
    ],
    items: [
      {
        itemId: 'START-1',
        category: 'data-protection',
        description: 'Implement data protection policy',
        legalReference: {
          actName: 'Digital Personal Data Protection Act, 2023',
          section: '4-8',
          description: 'Obligations of Data Fiduciary'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'START-2',
        category: 'cyber-security',
        description: 'Secure cloud infrastructure and services',
        legalReference: {
          actName: 'CERT-In Guidelines',
          section: '9',
          description: 'Secure Cloud Services'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'START-3',
        category: 'cyber-security',
        description: 'Implement code security practices',
        legalReference: {
          actName: 'CERT-In Guidelines',
          section: '6.1',
          description: 'Application security'
        },
        priority: 'medium',
        evidenceRequired: true
      },
      {
        itemId: 'START-4',
        category: 'incident-response',
        description: 'Report cyber incidents to CERT-In within 6 hours',
        legalReference: {
          actName: 'CERT-In Directions 2022',
          section: 'Direction 2',
          description: 'Mandatory Reporting'
        },
        priority: 'high',
        evidenceRequired: true
      },
      {
        itemId: 'START-5',
        category: 'employee-policy',
        description: 'Educate founders and employees on cybersecurity',
        legalReference: {
          actName: 'CERT-In Guidelines',
          section: '11',
          description: 'User awareness'
        },
        priority: 'medium',
        evidenceRequired: true
      }
    ]
  }
};

module.exports = complianceTemplates;