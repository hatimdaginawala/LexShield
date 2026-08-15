// backend/services/legalAnalysisService.js
const LegalAnalysis = require('../models/legalAnalysisModel');
const IncidentCase = require('../models/incidentCaseModel');
const Evidence = require('../models/evidenceModel');
const CaseLaw = require('../models/caseLawModel');
const logger = require('../config/logger');
const embeddingService = require('./embeddingService');
const retrievalService = require('./retrievalService');
const ollamaService = require('./ollamaService');
const caseLawService = require('./caseLawService');

class LegalAnalysisService {
  /**
   * Run legal analysis for an incident using existing RAG pipeline
   */
// backend/services/legalAnalysisService.js

/**
 * Run legal analysis for an incident using existing RAG pipeline
 */
async runLegalAnalysis(incidentId, userId, options = {}) {
  try {
    const { focusAreas = [], maxResults = 10 } = options;

    // 1. Get incident details
    const incident = await IncidentCase.findById(incidentId);
    if (!incident) {
      throw new Error('Incident not found');
    }

    // 2. Build legal query from incident data
    const legalQuery = this.buildLegalQuery(incident, focusAreas);

    // 3. Get evidence descriptions for context
    const evidence = await Evidence.find({ 
      incidentId: incident._id, 
      isDeleted: false 
    }).select('name description evidenceType');

    // 4. Step 1: Retrieve relevant legal documents using existing RAG
    let retrievedDocs = [];
    try {
      retrievedDocs = await this.retrieveLegalDocuments(legalQuery, maxResults);
      logger.info(`Retrieved ${retrievedDocs.length} legal documents for incident ${incident.caseId}`);
    } catch (retrievalError) {
      logger.warn(`Document retrieval failed: ${retrievalError.message}`);
      // Continue with empty documents - will still generate analysis based on available context
    }

    // 5. Step 2: Retrieve relevant case law
    let retrievedCases = [];
    try {
      retrievedCases = await this.retrieveRelevantCases(legalQuery, incident, 5);
      logger.info(`Retrieved ${retrievedCases.length} relevant cases for incident ${incident.caseId}`);
    } catch (caseError) {
      logger.warn(`Case law retrieval failed: ${caseError.message}`);
      // Continue with empty cases
    }

    // 6. Step 3: Build comprehensive context for LLM
    const context = this.buildAnalysisContext(incident, evidence, retrievedDocs, retrievedCases);

    // Check if we have any context to work with
    if (!context || context.trim().length < 50) {
      logger.warn(`Insufficient context for legal analysis of incident ${incident.caseId}`);
      // Create a minimal analysis based on incident data
      return this.createFallbackAnalysis(incident, userId);
    }

    // 7. Step 4: Generate legal analysis using existing Ollama service
    let analysis = '';
    try {
      analysis = await this.generateLegalAnalysis(legalQuery, context);
      logger.info(`Legal analysis generated for incident ${incident.caseId}`);
    } catch (llmError) {
      logger.error(`LLM generation failed: ${llmError.message}`);
      // Fallback to a basic analysis without LLM
      return this.createFallbackAnalysis(incident, userId);
    }

    // 8. Step 5: Structure and validate the analysis
    const structuredAnalysis = this.structureAnalysis(analysis, retrievedDocs, retrievedCases);

    // 9. Generate analysis ID
    const analysisId = `ANALYSIS-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    // 10. Save to database
    const analysisRecord = new LegalAnalysis({
      analysisId,
      incidentId: incident._id,
      userId,
      query: legalQuery,
      focusAreas: focusAreas || [],
      summary: structuredAnalysis.sections.summary || this.generateSummary(incident),
      applicableLaws: structuredAnalysis.applicableLaws || [],
      legalObligations: structuredAnalysis.legalObligations || [],
      potentialLiability: structuredAnalysis.potentialLiability || '',
      recommendedActions: structuredAnalysis.recommendedActions || [],
      sources: structuredAnalysis.sources || [],
      citations: structuredAnalysis.citations || [],
      retrievedDocuments: retrievedDocs.map(d => ({
        documentId: d.documentId,
        documentName: d.documentName,
        actName: d.actName,
        section: d.section,
        similarityScore: d.similarityScore,
        content: d.content
      })),
      retrievedCases: retrievedCases.map(c => ({
        caseId: c.caseId,
        title: c.title,
        citation: c.citation,
        court: c.court,
        relevanceScore: c.relevanceScore || 0.5,
        summary: c.summary
      })),
      confidence: structuredAnalysis.confidence || 'LOW',
      confidenceScore: this.calculateConfidenceScore(retrievedDocs, retrievedCases),
      hasSufficientSources: structuredAnalysis.hasSufficientSources || false,
      sourceCount: retrievedDocs.length + retrievedCases.length,
      rawAnalysis: analysis || 'Analysis generated with limited context.',
      status: 'draft',
      createdBy: userId,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    await analysisRecord.save();

    // Update incident with analysis reference
    incident.legalAnalysisId = analysisRecord._id;
    if (!incident.legalAnalysisHistory) {
      incident.legalAnalysisHistory = [];
    }
    incident.legalAnalysisHistory.push({
      analysisId: analysisRecord._id,
      createdAt: new Date(),
      version: analysisRecord.version
    });
    await incident.save();

    logger.info(`Legal analysis saved: ${analysisId} for incident ${incident.caseId}`);

    return analysisRecord;
  } catch (error) {
    logger.error(`Run legal analysis error: ${error.message}`);
    logger.error(error.stack);
    throw error;
  }
}

/**
 * Create a fallback analysis when LLM/RAG is unavailable
 */
createFallbackAnalysis(incident, userId) {
  const analysisId = `ANALYSIS-FALLBACK-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
  
  const analysis = {
    analysisId,
    incidentId: incident._id,
    userId,
    query: `Legal analysis for ${incident.incidentType} incident`,
    focusAreas: [],
    summary: `Incident: ${incident.title}\nType: ${incident.incidentType}\nSeverity: ${incident.severity}\nStatus: ${incident.status}`,
    applicableLaws: [],
    legalObligations: [],
    potentialLiability: 'Unable to determine - RAG service unavailable. Please try again later.',
    recommendedActions: [
      'Review incident details and gather all available evidence',
      'Document the incident timeline and affected systems',
      'Consult with legal team for specific legal advice',
      'Check compliance requirements based on incident type'
    ],
    sources: [],
    citations: [],
    retrievedDocuments: [],
    retrievedCases: [],
    confidence: 'LOW',
    confidenceScore: 0.1,
    hasSufficientSources: false,
    sourceCount: 0,
    rawAnalysis: 'Analysis generated with limited context due to RAG service unavailability.',
    status: 'draft',
    createdBy: userId,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  return analysis;
}

/**
 * Generate a summary from incident data
 */
generateSummary(incident) {
  const parts = [];
  parts.push(`Incident: ${incident.title}`);
  parts.push(`Type: ${incident.incidentType}`);
  parts.push(`Severity: ${incident.severity}`);
  parts.push(`Status: ${incident.status}`);
  if (incident.description) {
    parts.push(`Description: ${incident.description}`);
  }
  return parts.join(' | ');
}
  /**
   * Build legal query from incident data
   */
  buildLegalQuery(incident, focusAreas) {
    const parts = [];

    // Incident type and description
    parts.push(`Incident Type: ${incident.incidentType.replace('_', ' ')}`);
    parts.push(`Description: ${incident.description}`);

    // Focus areas
    if (focusAreas && focusAreas.length > 0) {
      parts.push(`Focus Areas: ${focusAreas.join(', ')}`);
    }

    // Affected systems
    if (incident.affectedSystems && incident.affectedSystems.length > 0) {
      const systems = incident.affectedSystems.map(s => s.name).join(', ');
      parts.push(`Affected Systems: ${systems}`);
    }

    // Organization info
    if (incident.organization) {
      parts.push(`Organization: ${incident.organization.name || ''}`);
      if (incident.organization.industry) {
        parts.push(`Industry: ${incident.organization.industry}`);
      }
    }

    // Build query
    let query = `Legal analysis needed for cyber incident: ${parts.join('. ')}`;
    
    // Add legal focus
    query += ' Please provide applicable laws, sections, legal obligations, and compliance requirements for this incident.';

    return query;
  }

  /**
   * Retrieve relevant legal documents using existing RAG pipeline
   */
// In legalAnalysisService.js, update the retrieveLegalDocuments method:

async retrieveLegalDocuments(query, maxResults) {
  try {
    if (!retrievalService.isInitialized) {
      logger.warn('Retrieval service not initialized, returning empty results');
      return [];
    }

    const count = await retrievalService.count();
    if (count === 0) {
      logger.warn('No documents in ChromaDB, returning empty results');
      return [];
    }

    // The retrieval service handles embedding internally
    const results = await retrievalService.search(query, {
      limit: maxResults,
      threshold: 0.2
    });

    if (!results || results.length === 0) {
      logger.info('No relevant documents found for query');
      return [];
    }

    return results.map((r, index) => ({
      documentId: r.metadata?.documentId || r.documentId || `doc-${index}`,
      documentName: r.metadata?.documentName || r.metadata?.title || 'Legal Document',
      actName: r.metadata?.actName || 'Unknown Act',
      section: r.metadata?.section || '',
      title: r.metadata?.title || '',
      content: r.document || r.content || '',
      similarityScore: r.similarityScore || r.score || 0,
      sourcePage: r.metadata?.sourcePage || '',
      confidenceScore: r.confidenceScore || r.metadata?.confidenceScore || 0.5
    }));
  } catch (error) {
    logger.warn(`Retrieve legal documents error: ${error.message}`);
    return [];
  }
}


  /**
   * Retrieve relevant case law
   */
  async retrieveRelevantCases(query, incident, maxResults) {
    try {
      let caseQuery = query;
      
      const incidentTypeMap = {
        data_breach: 'data breach',
        unauthorized_access: 'unauthorized access',
        identity_theft: 'identity theft',
        cyber_fraud: 'cyber fraud',
        phishing: 'phishing',
        malware: 'malware',
        ransomware: 'ransomware'
      };
      
      const searchTerm = incidentTypeMap[incident.incidentType] || incident.incidentType;
      caseQuery = `${caseQuery} ${searchTerm}`;

      const result = await caseLawService.searchCases(caseQuery, {
        limit: maxResults,
        page: 1
      });

      return result.cases.map(c => ({
        ...c.toObject ? c.toObject() : c,
        relevanceScore: 0.7
      }));
    } catch (error) {
      logger.warn(`Retrieve relevant cases error: ${error.message}`);
      return [];
    }
  }

  /**
   * Build comprehensive context for LLM
   */
  buildAnalysisContext(incident, evidence, documents, cases) {
    let context = '';

    context += `## INCIDENT SUMMARY\n`;
    context += `Case ID: ${incident.caseId}\n`;
    context += `Type: ${incident.incidentType}\n`;
    context += `Severity: ${incident.severity}\n`;
    context += `Status: ${incident.status}\n`;
    context += `Description: ${incident.description}\n`;
    if (incident.organization) {
      context += `Organization: ${incident.organization.name || 'N/A'}\n`;
      context += `Industry: ${incident.organization.industry || 'N/A'}\n`;
    }
    context += `Incident Date: ${incident.incidentDate ? incident.incidentDate.toISOString().split('T')[0] : 'N/A'}\n`;
    context += `Discovery Date: ${incident.discoveredDate ? incident.discoveredDate.toISOString().split('T')[0] : 'N/A'}\n\n`;

    if (evidence && evidence.length > 0) {
      context += `## EVIDENCE\n`;
      evidence.forEach((e, i) => {
        context += `${i + 1}. ${e.name} (${e.evidenceType})${e.description ? `: ${e.description}` : ''}\n`;
      });
      context += '\n';
    }

    if (documents && documents.length > 0) {
      context += `## RELEVANT LEGAL DOCUMENTS\n`;
      documents.forEach((doc, i) => {
        context += `\n[${i + 1}] ${doc.actName}`;
        if (doc.section) context += `, Section ${doc.section}`;
        if (doc.title) context += ` - ${doc.title}`;
        context += ` (Similarity: ${Math.round((doc.similarityScore || 0) * 100)}%)\n`;
        context += `${doc.content ? doc.content.substring(0, 500) + '...' : 'No content available'}\n`;
      });
      context += '\n';
    }

    if (cases && cases.length > 0) {
      context += `## RELEVANT CASE LAW\n`;
      cases.forEach((c, i) => {
        context += `\n[${i + 1}] ${c.title || c.citation || 'Case'}`;
        if (c.citation) context += ` (${c.citation})`;
        if (c.court) context += ` - ${c.court}`;
        context += `\n${c.summary ? c.summary.substring(0, 300) + '...' : 'No summary available'}\n`;
      });
      context += '\n';
    }

    return context;
  }

  /**
   * Generate legal analysis using Ollama
   */
async generateLegalAnalysis(query, context) {
  try {
    // Use the correct method name: generateAnswer
    const response = await ollamaService.generateAnswer({
      question: query,
      context: context,
      chatHistory: []
    });

    // The response already contains the parsed answer
    return response.answer || response;
  } catch (error) {
    logger.error(`Generate legal analysis error: ${error.message}`);
    throw error;
  }
}
  /**
   * Structure and validate the analysis
   */
  structureAnalysis(analysis, documents, cases) {
    const sections = this.parseAnalysisSections(analysis);

    // Parse laws into structured format
    const applicableLaws = this.parseLaws(sections.applicableLaws);
    const legalObligations = this.parseObligations(sections.legalObligations);
    const recommendedActions = this.parseActions(sections.recommendedActions);
    const sources = this.parseSources(sections.sources);

    // Extract citations
    const citations = this.extractCitations(analysis, documents, cases);

    // Determine confidence
    const confidence = this.calculateConfidence(documents, cases);
    const confidenceScore = this.calculateConfidenceScore(documents, cases);
    const hasSufficientSources = documents.length >= 2 || cases.length >= 1;

    return {
      sections: {
        summary: sections.summary || 'Analysis completed',
        applicableLaws: sections.applicableLaws,
        legalObligations: sections.legalObligations,
        potentialLiability: sections.potentialLiability || '',
        recommendedActions: sections.recommendedActions,
        sources: sections.sources,
        disclaimer: sections.disclaimer || 'Educational information only'
      },
      applicableLaws,
      legalObligations,
      recommendedActions,
      sources,
      citations,
      confidence,
      confidenceScore,
      hasSufficientSources,
      sourceCount: documents.length + cases.length,
      rawAnalysis: analysis
    };
  }

  /**
   * Parse analysis into sections
   */
parseAnalysisSections(analysis) {
  const sections = {
    summary: '',
    applicableLaws: [],
    legalObligations: [],
    potentialLiability: '',
    recommendedActions: [],
    sources: [],
    disclaimer: ''
  };

  if (!analysis) return sections;

  const lines = analysis.split('\n');
  let currentSection = '';
  let currentContent = [];

  for (const line of lines) {
    const trimmed = line.trim();
    
    // Match with or without bold formatting
    if (trimmed.match(/^1\.?\s*INCIDENT SUMMARY/i) || trimmed.match(/\*\*?Applicable Act:?\*\*?/i) || trimmed.match(/^Applicable Act:/i)) {
      if (currentSection) {
        this.saveSectionContent(sections, currentSection, currentContent);
        currentContent = [];
      }
      currentSection = 'laws';
      // Extract the law text if it's on the same line
      const lawMatch = trimmed.match(/(?:Applicable Act:?\s*)(.*)/i);
      if (lawMatch && lawMatch[1]) {
        currentContent.push(lawMatch[1]);
      }
    } else if (trimmed.match(/^2\.?\s*APPLICABLE LAWS/i) || trimmed.match(/\*\*?Applicable Section:?\*\*?/i) || trimmed.match(/^Applicable Section:/i)) {
      if (currentSection) {
        this.saveSectionContent(sections, currentSection, currentContent);
        currentContent = [];
      }
      currentSection = 'laws';
      const sectionMatch = trimmed.match(/(?:Applicable Section:?\s*)(.*)/i);
      if (sectionMatch && sectionMatch[1]) {
        currentContent.push(sectionMatch[1]);
      }
    } else if (trimmed.match(/^3\.?\s*LEGAL OBLIGATIONS/i) || trimmed.match(/\*\*?Explanation:?\*\*?/i) || trimmed.match(/^Explanation:/i)) {
      if (currentSection) {
        this.saveSectionContent(sections, currentSection, currentContent);
        currentContent = [];
      }
      currentSection = 'obligations';
      const expMatch = trimmed.match(/(?:Explanation:?\s*)(.*)/i);
      if (expMatch && expMatch[1]) {
        currentContent.push(expMatch[1]);
      }
    } else if (trimmed.match(/^4\.?\s*POTENTIAL LIABILITY/i) || trimmed.match(/\*\*?Legal Excerpt:?\*\*?/i) || trimmed.match(/^Legal Excerpt:/i)) {
      if (currentSection) {
        this.saveSectionContent(sections, currentSection, currentContent);
        currentContent = [];
      }
      currentSection = 'liability';
      const excerptMatch = trimmed.match(/(?:Legal Excerpt:?\s*)(.*)/i);
      if (excerptMatch && excerptMatch[1]) {
        currentContent.push(excerptMatch[1]);
      }
    } else if (trimmed.match(/^5\.?\s*RECOMMENDED ACTIONS/i) || trimmed.match(/\*\*?Source Document:?\*\*?/i) || trimmed.match(/^Source Document:/i)) {
      if (currentSection) {
        this.saveSectionContent(sections, currentSection, currentContent);
        currentContent = [];
      }
      currentSection = 'sources';
      const sourceMatch = trimmed.match(/(?:Source Document:?\s*)(.*)/i);
      if (sourceMatch && sourceMatch[1]) {
        currentContent.push(sourceMatch[1]);
      }
    } else if (trimmed.match(/^6\.?\s*SOURCES/i) || trimmed.match(/\*\*?Confidence Score:?\*\*?/i) || trimmed.match(/^Confidence Score:/i)) {
      if (currentSection) {
        this.saveSectionContent(sections, currentSection, currentContent);
        currentContent = [];
      }
      currentSection = 'confidence';
    } else if (trimmed.match(/^7\.?\s*CONFIDENCE/i) || trimmed.match(/\*\*?Disclaimer:?\*\*?/i) || trimmed.match(/^Disclaimer:/i)) {
      if (currentSection) {
        this.saveSectionContent(sections, currentSection, currentContent);
        currentContent = [];
      }
      currentSection = 'disclaimer';
    } else if (trimmed && currentSection) {
      // Skip lines that are just dashes or separators
      if (!trimmed.match(/^[-_=*]{3,}$/)) {
        currentContent.push(trimmed);
      }
    }
  }

  if (currentSection) {
    this.saveSectionContent(sections, currentSection, currentContent);
  }

  // If no sections were parsed, try to extract from raw text
  if (!sections.summary && !sections.applicableLaws.length && !sections.legalObligations.length) {
    // Try to parse the raw analysis
    const lines = analysis.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.match(/^Applicable Act:/i)) {
        sections.applicableLaws.push(trimmed.replace(/^Applicable Act:\s*/i, ''));
      } else if (trimmed.match(/^Applicable Section:/i)) {
        sections.applicableLaws.push(trimmed.replace(/^Applicable Section:\s*/i, ''));
      } else if (trimmed.match(/^Explanation:/i)) {
        sections.legalObligations.push(trimmed.replace(/^Explanation:\s*/i, ''));
      } else if (trimmed.match(/^Legal Excerpt:/i)) {
        sections.potentialLiability = trimmed.replace(/^Legal Excerpt:\s*/i, '');
      } else if (trimmed.match(/^Source Document:/i)) {
        sections.sources.push(trimmed.replace(/^Source Document:\s*/i, ''));
      } else if (trimmed.match(/^Confidence Score:/i)) {
        // Extract confidence
      } else if (trimmed && trimmed.length > 10 && !trimmed.match(/^[-\s]*$/)) {
        // If it's a meaningful line, add to summary
        if (sections.summary) {
          sections.summary += ' ' + trimmed;
        } else {
          sections.summary = trimmed;
        }
      }
    }
  }

  return sections;
}

  /**
   * Save section content
   */
saveSectionContent(sections, section, content) {
  const text = content.join(' ').trim();
  if (!text) return;

  switch (section) {
    case 'summary':
      sections.summary = text;
      break;
    case 'laws':
      // Parse the law text
      const lawEntries = this.extractLaws(text);
      sections.applicableLaws = lawEntries.length > 0 ? lawEntries : [text];
      break;
    case 'obligations':
      const obligationEntries = this.extractObligations(text);
      sections.legalObligations = obligationEntries.length > 0 ? obligationEntries : [text];
      break;
    case 'liability':
      sections.potentialLiability = text;
      break;
    case 'actions':
      const actionEntries = this.extractActions(text);
      sections.recommendedActions = actionEntries.length > 0 ? actionEntries : [text];
      break;
    case 'sources':
      const sourceEntries = this.extractSources(text);
      sections.sources = sourceEntries.length > 0 ? sourceEntries : [text];
      break;
    case 'confidence':
      // Extract confidence level
      const confidenceMatch = text.match(/(high|medium|low)/i);
      if (confidenceMatch) {
        sections.confidence = confidenceMatch[1].toUpperCase();
      }
      break;
    case 'disclaimer':
      sections.disclaimer = text;
      break;
  }
}

  /**
   * Extract laws from text
   */
  extractLaws(text) {
    const laws = [];
    const lines = text.split(/[.,;]/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && (trimmed.includes('Act') || trimmed.includes('Section'))) {
        laws.push(trimmed);
      }
    }
    return laws.length > 0 ? laws : [text];
  }

  /**
   * Extract obligations from text
   */
  extractObligations(text) {
    const obligations = [];
    const lines = text.split(/[.,;]/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && trimmed.length > 10) {
        obligations.push(trimmed);
      }
    }
    return obligations.length > 0 ? obligations : [text];
  }

  /**
   * Extract actions from text
   */
  extractActions(text) {
    const actions = [];
    const lines = text.split(/\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && (trimmed.startsWith('-') || trimmed.startsWith('•') || trimmed.startsWith('*'))) {
        actions.push(trimmed.replace(/^[-•*]\s*/, ''));
      } else if (trimmed && trimmed.length > 10 && !trimmed.includes('not found')) {
        actions.push(trimmed);
      }
    }
    return actions.length > 0 ? actions : [text];
  }

  /**
   * Extract sources from text
   */
  extractSources(text) {
    const sources = [];
    const lines = text.split(/\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && (trimmed.includes('[') || trimmed.includes('Source') || trimmed.includes('Reference'))) {
        sources.push(trimmed);
      }
    }
    return sources.length > 0 ? sources : ['Sources not specified'];
  }

  /**
   * Parse laws into structured format
   */
  parseLaws(lawTexts) {
    if (!lawTexts || lawTexts.length === 0) return [];
    
    return lawTexts.map(text => {
      const law = {
        actName: '',
        section: '',
        rule: '',
        description: text,
        relevance: 'direct'
      };

      // Try to extract Act name
      const actMatch = text.match(/([A-Za-z\s]+Act)/);
      if (actMatch) law.actName = actMatch[1].trim();

      // Try to extract Section
      const sectionMatch = text.match(/Section\s*([0-9]+[A-Z]?)/i);
      if (sectionMatch) law.section = sectionMatch[1];

      // Try to extract Rule
      const ruleMatch = text.match(/Rule\s*([0-9]+[A-Z]?)/i);
      if (ruleMatch) law.rule = ruleMatch[1];

      return law;
    });
  }

  /**
   * Parse obligations into structured format
   */
  parseObligations(obligationTexts) {
    if (!obligationTexts || obligationTexts.length === 0) return [];
    
    return obligationTexts.map(text => ({
      description: text,
      source: '',
      deadline: '',
      priority: 'medium'
    }));
  }

  /**
   * Parse actions into structured format
   */
  parseActions(actionTexts) {
    if (!actionTexts || actionTexts.length === 0) return [];
    
    return actionTexts.map(text => ({
      action: text,
      priority: 'medium',
      timeline: '',
      responsible: '',
      status: 'pending'
    }));
  }

  /**
   * Parse sources into structured format
   */
  parseSources(sourceTexts) {
    if (!sourceTexts || sourceTexts.length === 0) return [];
    
    return sourceTexts.map(text => ({
      title: text,
      actName: '',
      section: '',
      reference: '',
      type: 'document'
    }));
  }

  /**
   * Extract citations from analysis
   */
  extractCitations(analysis, documents, cases) {
    const citations = [];
    const citationPattern = /\[(\d+)\]/g;
    let match;

    while ((match = citationPattern.exec(analysis)) !== null) {
      const index = parseInt(match[1]) - 1;
      if (index < documents.length) {
        citations.push({
          reference: match[0],
          type: 'document',
          actName: documents[index].actName,
          section: documents[index].section,
          title: documents[index].title,
          content: documents[index].content?.substring(0, 200),
          confidenceScore: documents[index].confidenceScore || 0.5,
          sourceId: documents[index].documentId
        });
      } else if (index - documents.length < cases.length) {
        const caseIndex = index - documents.length;
        citations.push({
          reference: match[0],
          type: 'case_law',
          title: cases[caseIndex].title,
          citation: cases[caseIndex].citation,
          court: cases[caseIndex].court,
          confidenceScore: cases[caseIndex].relevanceScore || 0.5,
          sourceId: cases[caseIndex].caseId
        });
      }
    }

    return citations;
  }

  /**
   * Calculate confidence based on retrieval quality   */
  calculateConfidence(documents, cases) {
    if (!documents || documents.length === 0) {
      return 'LOW';
    }

    const avgSimilarity = documents.reduce((sum, d) => 
      sum + (d.similarityScore || 0), 0) / documents.length;

    if (avgSimilarity > 0.8 && documents.length >= 3) {
      return 'HIGH';
    } else if (avgSimilarity > 0.5 && documents.length >= 2) {
      return 'MEDIUM';
    } else {
      return 'LOW';
    }
  }

  /**
   * Calculate confidence score (0-1)
   */
  calculateConfidenceScore(documents, cases) {
    if (!documents || documents.length === 0) {
      return 0.2;
    }

    const avgSimilarity = documents.reduce((sum, d) => 
      sum + (d.similarityScore || 0), 0) / documents.length;

    const caseBoost = cases && cases.length > 0 ? 0.1 : 0;
    const docCountBoost = Math.min(documents.length / 5, 0.2);

    return Math.min(avgSimilarity + caseBoost + docCountBoost, 1.0);
  }

  // ============================================
  // Database CRUD Operations
  // ============================================

  /**
   * Get legal analysis by incident ID
   */
  async getAnalysis(incidentId) {
    try {
      const analysis = await LegalAnalysis.findLatestByIncident(incidentId);
      return analysis;
    } catch (error) {
      logger.error(`Get analysis error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get legal analysis by ID
   */
  async getAnalysisById(id) {
    try {
      const analysis = await LegalAnalysis.findById(id)
        .populate('userId', 'name email')
        .populate('reviewedBy', 'name email')
        .populate('approvedBy', 'name email');
      
      return analysis;
    } catch (error) {
      logger.error(`Get analysis by ID error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get citations from analysis
   */
  async getCitations(id) {
    try {
      const analysis = await LegalAnalysis.findById(id);
      if (!analysis) {
        return null;
      }
      return analysis.citations || [];
    } catch (error) {
      logger.error(`Get citations error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Export legal analysis
   */
  async exportAnalysis(id, format = 'json') {
    try {
      const analysis = await LegalAnalysis.findById(id)
        .populate('userId', 'name email')
        .populate('incidentId', 'caseId title incidentType');

      if (!analysis) {
        return null;
      }

      if (format === 'json') {
        return {
          filename: `legal_analysis_${analysis.analysisId}.json`,
          content: JSON.stringify(analysis, null, 2)
        };
      }

      // Generate markdown report
      let markdown = `# Legal Analysis Report\n\n`;
      markdown += `## Incident Information\n\n`;
      markdown += `| Field | Value |\n`;
      markdown += `|-------|-------|\n`;
      markdown += `| Analysis ID | ${analysis.analysisId} |\n`;
      markdown += `| Case ID | ${analysis.incidentId?.caseId || 'N/A'} |\n`;
      markdown += `| Incident | ${analysis.incidentId?.title || 'N/A'} |\n`;
      markdown += `| Type | ${analysis.incidentId?.incidentType || 'N/A'} |\n`;
      markdown += `| Date | ${analysis.createdAt ? analysis.createdAt.toLocaleString() : 'N/A'} |\n`;
      markdown += `| Confidence | ${analysis.confidence || 'MEDIUM'} |\n\n`;

      if (analysis.summary) {
        markdown += `## Incident Summary\n\n${analysis.summary}\n\n`;
      }

      if (analysis.applicableLaws && analysis.applicableLaws.length > 0) {
        markdown += `## Applicable Laws\n\n`;
        analysis.applicableLaws.forEach(law => {
          let text = `- ${law.actName}`;
          if (law.section) text += `, Section ${law.section}`;
          if (law.description) text += `: ${law.description}`;
          markdown += `${text}\n`;
        });
        markdown += '\n';
      }

      if (analysis.legalObligations && analysis.legalObligations.length > 0) {
        markdown += `## Legal Obligations\n\n`;
        analysis.legalObligations.forEach(obligation => {
          markdown += `- ${obligation.description}`;
          if (obligation.priority) markdown += ` [${obligation.priority}]`;
          markdown += `\n`;
        });
        markdown += '\n';
      }

      if (analysis.potentialLiability) {
        markdown += `## Potential Liability\n\n${analysis.potentialLiability}\n\n`;
      }

      if (analysis.recommendedActions && analysis.recommendedActions.length > 0) {
        markdown += `## Recommended Actions\n\n`;
        analysis.recommendedActions.forEach(action => {
          markdown += `- [${action.priority || 'medium'}] ${action.action}`;
          if (action.timeline) markdown += ` (${action.timeline})`;
          if (action.status) markdown += ` - ${action.status}`;
          markdown += `\n`;
        });
        markdown += '\n';
      }

      if (analysis.citations && analysis.citations.length > 0) {
        markdown += `## Citations\n\n`;
        analysis.citations.forEach(citation => {
          markdown += `- ${citation.reference}: `;
          if (citation.type === 'document') {
            markdown += `${citation.actName}`;
            if (citation.section) markdown += `, Sec. ${citation.section}`;
          } else {
            markdown += `${citation.title || citation.citation}`;
          }
          markdown += ` (Confidence: ${Math.round((citation.confidenceScore || 0.5) * 100)}%)\n`;
        });
        markdown += '\n';
      }

      if (analysis.retrievedDocuments && analysis.retrievedDocuments.length > 0) {
        markdown += `## Source Documents\n\n`;
        analysis.retrievedDocuments.forEach(doc => {
          markdown += `- ${doc.actName}`;
          if (doc.section) markdown += `, Sec. ${doc.section}`;
          markdown += ` (${Math.round((doc.similarityScore || 0) * 100)}% match)\n`;
        });
        markdown += '\n';
      }

      if (analysis.retrievedCases && analysis.retrievedCases.length > 0) {
        markdown += `## Related Case Law\n\n`;
        analysis.retrievedCases.forEach(c => {
          markdown += `- ${c.title || c.citation}`;
          if (c.court) markdown += ` (${c.court})`;
          markdown += `\n`;
        });
        markdown += '\n';
      }

      markdown += `## Disclaimer\n\n`;
      markdown += `*Educational information only — not a substitute for legal advice. Consult a qualified professional for your specific situation.*\n\n`;
      markdown += `---\n`;
      markdown += `*Report generated on: ${new Date().toLocaleString()}*\n`;

      return {
        filename: `legal_analysis_${analysis.analysisId}.md`,
        content: markdown
      };
    } catch (error) {
      logger.error(`Export analysis error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Search legal analysis
   */
  async searchAnalysis(query, options = {}) {
    try {
      const { limit = 20, page = 1, status, incidentId } = options;

      const results = await LegalAnalysis.searchByText(query, {
        limit: parseInt(limit),
        page: parseInt(page),
        status,
        incidentId
      });

      const total = await LegalAnalysis.countDocuments({
        $text: { $search: query },
        ...(status ? { status } : {}),
        ...(incidentId ? { incidentId } : {})
      });

      return {
        results,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error(`Search analysis error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Compare two legal analyses
   */
  async compareAnalyses(id1, id2) {
    try {
      const analysis1 = await LegalAnalysis.findById(id1);
      const analysis2 = await LegalAnalysis.findById(id2);

      if (!analysis1 || !analysis2) {
        throw new Error('One or both analyses not found');
      }

      return {
        analysis1: {
          id: analysis1.analysisId,
          confidence: analysis1.confidence,
          laws: analysis1.applicableLaws || [],
          obligations: analysis1.legalObligations || [],
          actions: analysis1.recommendedActions || [],
          createdAt: analysis1.createdAt
        },
        analysis2: {
          id: analysis2.analysisId,
          confidence: analysis2.confidence,
          laws: analysis2.applicableLaws || [],
          obligations: analysis2.legalObligations || [],
          actions: analysis2.recommendedActions || [],
          createdAt: analysis2.createdAt
        },
        differences: {
          laws: this.findDifferences(
            analysis1.applicableLaws?.map(l => l.description || l.actName) || [],
            analysis2.applicableLaws?.map(l => l.description || l.actName) || []
          ),
          obligations: this.findDifferences(
            analysis1.legalObligations?.map(o => o.description) || [],
            analysis2.legalObligations?.map(o => o.description) || []
          ),
          actions: this.findDifferences(
            analysis1.recommendedActions?.map(a => a.action) || [],
            analysis2.recommendedActions?.map(a => a.action) || []
          )
        }
      };
    } catch (error) {
      logger.error(`Compare analyses error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Find differences between two arrays
   */
  findDifferences(arr1, arr2) {
    const set1 = new Set(arr1);
    const set2 = new Set(arr2);
    
    const only1 = [...set1].filter(x => !set2.has(x));
    const only2 = [...set2].filter(x => !set1.has(x));
    const common = [...set1].filter(x => set2.has(x));

    return {
      onlyInFirst: only1,
      onlyInSecond: only2,
      common: common
    };
  }

  /**
   * Get analysis statistics
   */
  async getStats() {
    try {
      const stats = await LegalAnalysis.getStats();
      const result = stats[0] || {};
      
      return {
        total: result.total || 0,
        byConfidence: result.byConfidence || [],
        byStatus: result.byStatus || [],
        averageConfidence: result.averageConfidence || 0,
        recent: result.recent || []
      };
    } catch (error) {
      logger.error(`Get stats error: ${error.message}`);
      throw error;
    }
  }
}

module.exports = new LegalAnalysisService();