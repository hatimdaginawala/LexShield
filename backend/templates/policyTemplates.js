// backend/templates/policyTemplates.js

/**
 * Policy templates with legal citations
 */
const policyTemplates = {
  cybersecurity: {
    title: 'Cybersecurity Policy',
    description: 'Comprehensive cybersecurity policy for protecting organizational assets',
    sections: [
      {
        title: 'Purpose and Scope',
        content: `This Cybersecurity Policy establishes the framework for protecting [Organization Name]'s information assets, systems, and networks from cyber threats. This policy applies to all employees, contractors, vendors, and third parties who access or use organizational information systems.`,
        legalReferences: [
          {
            actName: 'Information Technology Act, 2000',
            section: '43A',
            description: 'Compensation for failure to protect data'
          },
          {
            actName: 'CERT-In Guidelines',
            section: '3',
            description: 'Policy Measures'
          }
        ]
      },
      {
        title: 'Information Security Governance',
        content: `[Organization Name] shall establish an Information Security Management System (ISMS) with clearly defined roles and responsibilities. The Chief Information Security Officer (CISO) shall be responsible for implementing and overseeing cybersecurity measures.`,
        legalReferences: [
          {
            actName: 'CERT-In Guidelines',
            section: '3.1',
            description: 'Nominate a Chief Information Security Officer'
          }
        ]
      },
      {
        title: 'Network Security',
        content: `All organizational networks shall be protected by firewalls, intrusion detection systems, and access controls. Network segmentation shall be implemented to isolate sensitive systems. All remote access shall be through secure VPN connections with multi-factor authentication.`,
        legalReferences: [
          {
            actName: 'CERT-In Guidelines',
            section: '4.1',
            description: 'Network and infrastructure security'
          },
          {
            actName: 'CERT-In Guidelines',
            section: '4.5',
            description: 'Network security measures'
          }
        ]
      },
      {
        title: 'Access Control',
        content: `Access to organizational systems and data shall be based on the principle of least privilege. User accounts shall be managed through role-based access control (RBAC). All access shall be logged and reviewed regularly.`,
        legalReferences: [
          {
            actName: 'CERT-In Guidelines',
            section: '5.1',
            description: 'Need to know access'
          },
          {
            actName: 'CERT-In Guidelines',
            section: '5.2',
            description: 'Review of user privileges'
          }
        ]
      },
      {
        title: 'Data Protection',
        content: `All sensitive and personal data shall be classified and protected according to its sensitivity. Data at rest and in transit shall be encrypted using industry-standard encryption. Data backup and recovery procedures shall be implemented and tested regularly.`,
        legalReferences: [
          {
            actName: 'Digital Personal Data Protection Act, 2023',
            section: '8(5)',
            description: 'Reasonable security safeguards'
          },
          {
            actName: 'CERT-In Guidelines',
            section: '7',
            description: 'Data security'
          }
        ]
      },
      {
        title: 'Incident Response',
        content: `A formal incident response plan shall be maintained and tested annually. All cyber incidents shall be reported to the CISO immediately. Mandatory reporting to CERT-In shall be completed within 6 hours of incident detection.`,
        legalReferences: [
          {
            actName: 'CERT-In Directions 2022',
            section: 'Direction 2',
            description: 'Mandatory Reporting of Cyber Incidents'
          },
          {
            actName: 'CERT-In Guidelines',
            section: '14',
            description: 'Incident Response Framework'
          }
        ]
      },
      {
        title: 'Compliance and Audit',
        content: `Regular security audits shall be conducted to ensure compliance with this policy and applicable laws. Internal audits shall be conducted every 6 months, and external audits annually.`,
        legalReferences: [
          {
            actName: 'CERT-In Guidelines',
            section: '15.3',
            description: 'Periodicity and nature of audits'
          }
        ]
      }
    ]
  },

  password: {
    title: 'Password Policy',
    description: 'Password management and authentication policy',
    sections: [
      {
        title: 'Password Requirements',
        content: `All user accounts shall be protected by strong passwords meeting the following requirements:\n- Minimum length: 8 characters\n- Must contain uppercase and lowercase letters\n- Must contain at least one number\n- Must contain at least one special character\n- Common passwords shall be prohibited\n- Password expiration: 90 days`,
        legalReferences: [
          {
            actName: 'CERT-In Guidelines',
            section: '6.2',
            description: 'System Access Control'
          },
          {
            actName: 'CERT-In Guidelines',
            section: '10.1.10',
            description: 'Password complexity and expiry'
          }
        ]
      },
      {
        title: 'Multi-Factor Authentication',
        content: `Multi-factor authentication (MFA) shall be implemented for all privileged accounts, remote access, and critical systems. MFA methods shall include authenticator apps, hardware tokens, or biometric verification.`,
        legalReferences: [
          {
            actName: 'CERT-In Guidelines',
            section: '5.3',
            description: 'Multi-factor authentication'
          },
          {
            actName: 'CERT-In Guidelines',
            section: '4.5.8',
            description: 'VPN with MFA'
          }
        ]
      },
      {
        title: 'Password Storage and Transmission',
        content: `Passwords shall be stored using strong, industry-standard encryption (bcrypt, Argon2). Passwords shall never be transmitted in plaintext. All password resets shall require identity verification.`,
        legalReferences: [
          {
            actName: 'IT (Reasonable Security Practices) Rules, 2011',
            section: '4',
            description: 'Security practices and procedures'
          }
        ]
      }
    ]
  },

  'data-protection': {
    title: 'Data Protection Policy',
    description: 'Policy for protecting personal and sensitive data',
    sections: [
      {
        title: 'Purpose and Applicability',
        content: `This Data Protection Policy establishes the framework for processing personal data in compliance with the Digital Personal Data Protection Act, 2023. It applies to all processing of personal data by [Organization Name] and its data processors.`,
        legalReferences: [
          {
            actName: 'Digital Personal Data Protection Act, 2023',
            section: '3',
            description: 'Application of Act'
          },
          {
            actName: 'Digital Personal Data Protection Act, 2023',
            section: '4',
            description: 'Grounds for processing personal data'
          }
        ]
      },
      {
        title: 'Data Collection and Consent',
        content: `Personal data shall only be collected for specified, legitimate purposes. Valid consent shall be obtained before processing personal data. Consent shall be free, specific, informed, and unambiguous. Data Principals shall have the right to withdraw consent at any time.`,
        legalReferences: [
          {
            actName: 'Digital Personal Data Protection Act, 2023',
            section: '5',
            description: 'Notice requirements'
          },
          {
            actName: 'Digital Personal Data Protection Act, 2023',
            section: '6',
            description: 'Consent requirements'
          }
        ]
      },
      {
        title: 'Data Rights of Individuals',
        content: `Data Principals shall have the following rights:\n- Right to access personal data\n- Right to correction/updating of data\n- Right to erasure (right to be forgotten)\n- Right to data portability\n- Right to withdraw consent\n- Right to grievance redressal`,
        legalReferences: [
          {
            actName: 'Digital Personal Data Protection Act, 2023',
            section: '13',
            description: 'Rights of Data Principal'
          },
          {
            actName: 'Digital Personal Data Protection Act, 2023',
            section: '8(10)',
            description: 'Grievance redressal mechanism'
          }
        ]
      },
      {
        title: 'Data Breach Management',
        content: `In the event of a personal data breach, the Data Fiduciary shall:\n1. Notify the Data Protection Board of India immediately\n2. Notify affected Data Principals\n3. Implement containment measures\n4. Conduct investigation and remediation\n5. Maintain records of all breaches`,
        legalReferences: [
          {
            actName: 'Digital Personal Data Protection Act, 2023',
            section: '8(6)',
            description: 'Personal data breach notification'
          }
        ]
      }
    ]
  },

  'incident-response': {
    title: 'Incident Response Policy',
    description: 'Policy for responding to cybersecurity incidents',
    sections: [
      {
        title: 'Incident Response Team',
        content: `[Organization Name] shall establish a dedicated Incident Response Team (IRT) led by the CISO. The IRT shall be responsible for preparing for, detecting, responding to, and recovering from cybersecurity incidents.`,
        legalReferences: [
          {
            actName: 'CERT-In Guidelines',
            section: '14.1',
            description: 'Incident Response Framework'
          }
        ]
      },
      {
        title: 'Incident Classification',
        content: `Incidents shall be classified based on severity:\n- Critical: Major breach affecting critical systems\n- High: Significant data breach\n- Medium: Minor data breach or system compromise\n- Low: Suspicious activity or policy violation`,
        legalReferences: [
          {
            actName: 'CERT-In Guidelines',
            section: '14.4',
            description: 'Incident analysis'
          }
        ]
      },
      {
        title: 'Incident Response Phases',
        content: `The incident response process shall follow the following phases:\n1. Preparation\n2. Detection and Analysis\n3. Containment and Eradication\n4. Recovery\n5. Lessons Learned`,
        legalReferences: [
          {
            actName: 'CERT-In Guidelines',
            section: '14',
            description: 'Security monitoring and incident management'
          }
        ]
      },
      {
        title: 'Mandatory Reporting',
        content: `All cyber incidents shall be reported to CERT-In within 6 hours of detection. The report shall include incident type, affected systems, impact assessment, and containment actions taken.`,
        legalReferences: [
          {
            actName: 'CERT-In Directions 2022',
            section: 'Direction 2',
            description: 'Mandatory Reporting of Cyber Incidents'
          }
        ]
      }
    ]
  },

  'acceptable-use': {
    title: 'Acceptable Use Policy',
    description: 'Policy for acceptable use of organizational resources',
    sections: [
      {
        title: 'Purpose and Scope',
        content: `This Acceptable Use Policy (AUP) defines the acceptable use of [Organization Name]'s information technology resources, including computers, networks, internet access, and email systems.`,
        legalReferences: [
          {
            actName: 'IT Intermediary Guidelines, 2021',
            section: '3(1)(b)',
            description: 'Due diligence by intermediary'
          }
        ]
      },
      {
        title: 'Prohibited Activities',
        content: `Users shall not:\n- Access, store, or distribute inappropriate content\n- Engage in harassment or cyberbullying\n- Violate intellectual property rights\n- Attempt to bypass security controls\n- Install unauthorized software\n- Share passwords or credentials\n- Use organizational resources for personal profit`,
        legalReferences: [
          {
            actName: 'Information Technology Act, 2000',
            section: '66',
            description: 'Computer-related offences'
          },
          {
            actName: 'IT Intermediary Guidelines, 2021',
            section: '3(1)(b)',
            description: 'Prohibited content'
          }
        ]
      },
      {
        title: 'Clear Desk Policy',
        content: `All employees shall maintain a clear desk by:\n- Storing sensitive documents in locked cabinets\n- Shredding unnecessary documents\n- Locking computer screens when leaving workstations\n- Not leaving portable media unattended`,
        legalReferences: [
          {
            actName: 'CERT-In Guidelines',
            section: '5.5',
            description: 'Acceptable usage of Information assets'
          }
        ]
      }
    ]
  },

  'remote-work': {
    title: 'Remote Work Policy',
    description: 'Policy for secure remote work',
    sections: [
      {
        title: 'Purpose and Eligibility',
        content: `This policy establishes guidelines for secure remote work arrangements. Remote work is permitted for roles that can be performed effectively outside the office, subject to manager approval.`,
        legalReferences: [
          {
            actName: 'CERT-In Guidelines',
            section: '9',
            description: 'Secure Cloud Services'
          }
        ]
      },
      {
        title: 'Technical Requirements',
        content: `Remote workers shall ensure:\n- Use of company-approved devices or secure personal devices\n- Up-to-date antivirus and security patches\n- Strong passwords and MFA enabled\n- Secure VPN connection for accessing internal systems\n- Regular backups of work data`,
        legalReferences: [
          {
            actName: 'CERT-In Guidelines',
            section: '4.5.8',
            description: 'VPN with MFA'
          },
          {
            actName: 'CERT-In Guidelines',
            section: '10.1',
            description: 'Desktop Security'
          }
        ]
      },
      {
        title: 'Data Security',
        content: `Remote workers shall:\n- Not store sensitive data on unapproved devices\n- Use encrypted storage for sensitive documents\n- Securely dispose of confidential information\n- Report any security incidents immediately`,
        legalReferences: [
          {
            actName: 'Digital Personal Data Protection Act, 2023',
            section: '8(5)',
            description: 'Security safeguards'
          }
        ]
      }
    ]
  },

  'bring-your-own-device': {
    title: 'Bring Your Own Device (BYOD) Policy',
    description: 'Policy for personal device usage',
    sections: [
      {
        title: 'Purpose and Scope',
        content: `This BYOD Policy outlines the requirements for employees using personal devices (smartphones, tablets, laptops) for work purposes.`,
        legalReferences: [
          {
            actName: 'CERT-In Guidelines',
            section: '10.1',
            description: 'Desktop Security'
          }
        ]
      },
      {
        title: 'Device Requirements',
        content: `Personal devices used for work must meet the following requirements:\n- Up-to-date operating system\n- Current antivirus/security software\n- Disk encryption enabled\n- Screen lock with strong PIN/password\n- Remote wipe capability`,
        legalReferences: [
          {
            actName: 'CERT-In Guidelines',
            section: '10.1.2',
            description: 'Antivirus/EDR software'
          },
          {
            actName: 'CERT-In Guidelines',
            section: '10.1.3',
            description: 'Disk encryption'
          }
        ]
      },
      {
        title: 'Security Responsibilities',
        content: `Employees using personal devices shall:\n- Not store sensitive data on personal devices\n- Report lost or stolen devices immediately\n- Allow remote wipe if required\n- Not jailbreak/root devices\n- Keep all apps and software updated`,
        legalReferences: [
          {
            actName: 'CERT-In Guidelines',
            section: '7.9',
            description: 'Personal external storage'
          }
        ]
      }
    ]
  }
};

module.exports = policyTemplates;