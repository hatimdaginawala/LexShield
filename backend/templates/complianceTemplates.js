// backend/templates/complianceTemplates.js

const complianceTemplates = {
  // Financial Institution / Bank
  bank: {
    title: 'Financial Institution Compliance Checklist',
    areas: ['data-protection', 'cyber-security', 'incident-response', 'audit', 'reporting'],
    items: [
      {
        category: 'data-protection',
        description: 'Implement data classification policy for customer financial data',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'high'
      },
      {
        category: 'cyber-security',
        description: 'Implement multi-factor authentication for all banking systems',
        legalReference: { actName: 'RBI Cyber Security Framework' },
        priority: 'critical'
      },
      {
        category: 'incident-response',
        description: 'Establish incident response plan for financial data breaches',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'high'
      },
      {
        category: 'audit',
        description: 'Conduct annual security audit and penetration testing',
        legalReference: { actName: 'RBI Guidelines' },
        priority: 'high'
      },
      {
        category: 'data-protection',
        description: 'Implement data encryption for customer financial transactions',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'critical'
      },
      {
        category: 'employee-policy',
        description: 'Train employees on financial data protection and fraud prevention',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'medium'
      },
      {
        category: 'reporting',
        description: 'Establish breach reporting mechanism to RBI and CERT-In',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'high'
      }
    ]
  },

  // Healthcare Provider / Hospital
  hospital: {
    title: 'Healthcare Provider Compliance Checklist',
    areas: ['data-protection', 'cyber-security', 'incident-response', 'training'],
    items: [
      {
        category: 'data-protection',
        description: 'Implement patient health information protection policy',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'critical'
      },
      {
        category: 'cyber-security',
        description: 'Secure all medical devices and IoT systems connected to the network',
        legalReference: { actName: 'IT Act', section: '66D' },
        priority: 'high'
      },
      {
        category: 'data-protection',
        description: 'Implement access controls for electronic health records',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'high'
      },
      {
        category: 'incident-response',
        description: 'Create incident response plan for healthcare data breaches',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'high'
      },
      {
        category: 'employee-policy',
        description: 'Train healthcare staff on data privacy and security',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'medium'
      },
      {
        category: 'documentation',
        description: 'Maintain audit logs of all access to patient data',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'medium'
      }
    ]
  },

  // IT / Software Company
  'it': {
    title: 'IT/Software Company Compliance Checklist',
    areas: ['data-protection', 'cyber-security', 'infrastructure', 'employee-policy'],
    items: [
      {
        category: 'data-protection',
        description: 'Implement data protection policy for customer and user data',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'high'
      },
      {
        category: 'cyber-security',
        description: 'Implement secure software development lifecycle (SDLC)',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'high'
      },
      {
        category: 'infrastructure',
        description: 'Implement network security measures including firewalls and intrusion detection',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'high'
      },
      {
        category: 'data-protection',
        description: 'Ensure compliance with DPDP Act for data localization and cross-border transfer',
        legalReference: { actName: 'DPDP Act', section: '16' },
        priority: 'critical'
      },
      {
        category: 'employee-policy',
        description: 'Implement employee cybersecurity training and awareness program',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'medium'
      },
      {
        category: 'incident-response',
        description: 'Establish data breach notification procedure',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'high'
      }
    ]
  },

  // E-commerce Platform
  'ecommerce': {
    title: 'E-commerce Platform Compliance Checklist',
    areas: ['data-protection', 'cyber-security', 'employee-policy', 'third-party'],
    items: [
      {
        category: 'data-protection',
        description: 'Implement customer data protection policy',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'high'
      },
      {
        category: 'cyber-security',
        description: 'Secure payment processing systems with PCI-DSS compliance',
        legalReference: { actName: 'IT Act', section: '66D' },
        priority: 'critical'
      },
      {
        category: 'data-protection',
        description: 'Implement data retention and deletion policy for customer data',
        legalReference: { actName: 'DPDP Act', section: '8' },
        priority: 'high'
      },
      {
        category: 'third-party',
        description: 'Vendor security assessment for payment processors',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'high'
      },
      {
        category: 'incident-response',
        description: 'Implement security incident response plan for data breaches',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'high'
      }
    ]
  },

  // Telecom Operator
  telecom: {
    title: 'Telecom Operator Compliance Checklist',
    areas: ['data-protection', 'cyber-security', 'infrastructure', 'reporting'],
    items: [
      {
        category: 'data-protection',
        description: 'Protect customer communication data and metadata',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'high'
      },
      {
        category: 'cyber-security',
        description: 'Implement security measures for telecom infrastructure',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'critical'
      },
      {
        category: 'infrastructure',
        description: 'Monitor and secure signaling networks (SS7, Diameter)',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'high'
      },
      {
        category: 'reporting',
        description: 'Comply with lawful interception and monitoring requirements',
        legalReference: { actName: 'IT Act', section: '69' },
        priority: 'high'
      },
      {
        category: 'incident-response',
        description: 'Establish security incident reporting to DoT and CERT-In',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'high'
      }
    ]
  },

  // Government Agency
  government: {
    title: 'Government Agency Compliance Checklist',
    areas: ['data-protection', 'cyber-security', 'audit', 'documentation'],
    items: [
      {
        category: 'data-protection',
        description: 'Implement citizen data protection and privacy policy',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'critical'
      },
      {
        category: 'cyber-security',
        description: 'Secure government networks and information systems',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'critical'
      },
      {
        category: 'documentation',
        description: 'Maintain security audit logs for all government information systems',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'high'
      },
      {
        category: 'employee-policy',
        description: 'Implement security clearance and background checks for employees',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'medium'
      },
      {
        category: 'audit',
        description: 'Conduct regular information security audits',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'high'
      }
    ]
  },

  // Educational Institution
  educational: {
    title: 'Educational Institution Compliance Checklist',
    areas: ['data-protection', 'cyber-security', 'employee-policy', 'infrastructure'],
    items: [
      {
        category: 'data-protection',
        description: 'Protect student and staff personal information',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'high'
      },
      {
        category: 'cyber-security',
        description: 'Secure educational platforms and learning management systems',
        legalReference: { actName: 'IT Act', section: '66D' },
        priority: 'high'
      },
      {
        category: 'employee-policy',
        description: 'Implement cyber hygiene training for students and staff',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'medium'
      },
      {
        category: 'infrastructure',
        description: 'Implement network security for campus IT infrastructure',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'medium'
      }
    ]
  },

  // Manufacturing
  manufacturing: {
    title: 'Manufacturing Compliance Checklist',
    areas: ['cyber-security', 'infrastructure', 'employee-policy'],
    items: [
      {
        category: 'cyber-security',
        description: 'Secure industrial control systems (ICS/SCADA) from cyber threats',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'critical'
      },
      {
        category: 'infrastructure',
        description: 'Implement network segmentation for operational technology (OT)',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'high'
      },
      {
        category: 'data-protection',
        description: 'Protect intellectual property and trade secrets',
        legalReference: { actName: 'IT Act', section: '66' },
        priority: 'high'
      },
      {
        category: 'employee-policy',
        description: 'Train employees on industrial cyber security risks',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'medium'
      }
    ]
  },

  // Retail
  retail: {
    title: 'Retail Compliance Checklist',
    areas: ['data-protection', 'cyber-security', 'employee-policy'],
    items: [
      {
        category: 'data-protection',
        description: 'Protect customer payment card data (PCI-DSS)',
        legalReference: { actName: 'IT Act', section: '66D' },
        priority: 'critical'
      },
      {
        category: 'cyber-security',
        description: 'Secure point-of-sale (POS) systems against malware',
        legalReference: { actName: 'IT Act', section: '66D' },
        priority: 'high'
      },
      {
        category: 'data-protection',
        description: 'Implement data breach notification procedures',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'high'
      },
      {
        category: 'employee-policy',
        description: 'Train employees on payment card security practices',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'medium'
      }
    ]
  },

  // Startup
  startup: {
    title: 'Startup Compliance Checklist',
    areas: ['data-protection', 'cyber-security', 'employee-policy'],
    items: [
      {
        category: 'data-protection',
        description: 'Protect user data and comply with DPDP Act',
        legalReference: { actName: 'DPDP Act', section: '4' },
        priority: 'high'
      },
      {
        category: 'cyber-security',
        description: 'Implement basic security measures for web applications and APIs',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'high'
      },
      {
        category: 'employee-policy',
        description: 'Create employee data protection and confidentiality policy',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'medium'
      },
      {
        category: 'incident-response',
        description: 'Establish data breach notification process',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'high'
      },
      {
        category: 'documentation',
        description: 'Maintain privacy policy and terms of service',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'medium'
      }
    ]
  },

  // General Business
  general: {
    title: 'General Business Compliance Checklist',
    areas: ['data-protection', 'cyber-security', 'employee-policy'],
    items: [
      {
        category: 'data-protection',
        description: 'Protect employee and customer personal data',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'high'
      },
      {
        category: 'cyber-security',
        description: 'Implement network security measures and firewalls',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'high'
      },
      {
        category: 'employee-policy',
        description: 'Implement information security policy for employees',
        legalReference: { actName: 'IT Act', section: '43A' },
        priority: 'medium'
      },
      {
        category: 'incident-response',
        description: 'Create incident response plan for data breaches',
        legalReference: { actName: 'IT Act', section: '70B' },
        priority: 'medium'
      }
    ]
  }
};

module.exports = complianceTemplates;