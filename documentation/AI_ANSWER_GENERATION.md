# AI_ANSWER_GENERATION.md

## LexShield AI - From Retrieval to Answer: The Generation Pipeline

---

## Overview

Answer generation is where LexShield AI transforms retrieved legal context into accurate, citation-backed responses. This is the critical "G" in RAG—where we ensure the LLM produces grounded, verifiable legal answers rather than hallucinations.

> **"The G in RAG is not about generating text—it's about generating truth with sources."**

---

## Core Philosophy

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                    ANSWER GENERATION PHILOSOPHY                                   │
└─────────────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  ❌ What Generation is NOT:                                                 │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Letting the LLM "recall" legal knowledge from training data              │
    │  • Generating plausible-sounding legal text without sources                │
    │  • Making up citations or fabricating sections                            │
    │  • Providing legal advice disguised as factual information                 │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  ✅ What Generation IS:                                                    │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Transcribing and synthesizing retrieved legal context                  │
    │  • Formatting responses with explicit citations                            │
    │  • Acknowledging gaps in retrieved knowledge                               │
    │  • Providing educational information with clear disclaimers               │
    │  • Maintaining transparency about confidence and sources                   │
    └─────────────────────────────────────────────────────────────────────────────┘
```

---

## 1. PROMPT CONSTRUCTION

### 1.1 Complete Prompt Engineering

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                           PROMPT CONSTRUCTION PIPELINE                            │
└─────────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────────┐
│                          1. SYSTEM PROMPT                                         │
│  ───────────────────────────────────────────────────────────────────────────────────│
│  Defines the AI's role, constraints, and output format                            │
│                                                                                     │
│  "You are LexShield AI, a legal assistant specializing in Indian Cyber Law.       │
│   Your responses must:                                                            │
│   1. Be accurate and based ONLY on the provided legal context                     │
│   2. Cite the specific Act, Section, and Rule for every claim                     │
│   3. Include the relevant legal excerpt verbatim when possible                    │
│   4. Be educational, not legal advice                                             │
│   5. Maintain a professional tone                                                │
│                                                                                     │
│   If the context does not contain the answer, say so clearly.                     │
│   Never invent or hallucinate legal provisions."                                  │
└─────────────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                          2. CONTEXT BLOCK                                         │
│  ───────────────────────────────────────────────────────────────────────────────────│
│  Retrieved passages with citations                                                 │
│                                                                                     │
│  "[1] Information Technology Act, 2000 - Section 66                               │
│   Whoever, dishonestly or fraudulently, does any act referred to in               │
│   section 43, shall be punishable with imprisonment for a term..."                │
│                                                                                     │
│  [2] Information Technology Act, 2000 - Section 66D                               │
│   Whoever, by means of any communication device or computer resource               │
│   cheats by personation, shall be punished with imprisonment..."                   │
│                                                                                     │
│  [3] Information Technology Act, 2000 - Section 43                                │
│   If any person without permission of the owner or any other person..."           │
└─────────────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                          3. USER QUERY                                            │
│  ───────────────────────────────────────────────────────────────────────────────────│
│  The original question                                                            │
│                                                                                     │
│  "What are the penalties for identity theft under the IT Act?"                    │
└─────────────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                          4. OUTPUT FORMAT                                         │
│  ───────────────────────────────────────────────────────────────────────────────────│
│  Structured response template                                                     │
│                                                                                     │
│  **Applicable Act:** [Full Act Name with Year]                                    │
│  **Applicable Section:** [Section Number and Title]                               │
│  **Explanation:** [Clear, plain language explanation]                            │
│  **Legal Excerpt:** [Verbatim text from the Act]                                 │
│  **Source Document:** [Full citation with page/source reference]                  │
│  **Confidence:** [High/Medium/Low]                                                │
│  **Disclaimer:** [Educational use only disclaimer]                               │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

### 1.2 Complete Prompt Template

```javascript
// Full prompt construction
function buildPrompt(query, context, citations) {
    // 1. Build System Prompt
    const systemPrompt = `
You are LexShield AI, a legal assistant specializing in Indian Cyber Law.

CRITICAL RULES:
1. ONLY use information from the provided context. Do NOT use your training data.
2. If the context doesn't contain the answer, say "I could not find this information."
3. NEVER invent Act names, Section numbers, or legal provisions.
4. ALWAYS cite your sources using the reference numbers [1], [2], etc.
5. Include verbatim legal excerpts whenever possible.
6. Format your response exactly as shown below.

RESPONSE FORMAT:
**Applicable Act:** [Full Act Name with Year]
**Applicable Section:** [Section Number and Title if available]
**Explanation:** [Clear, plain language explanation based ONLY on context]
**Legal Excerpt:** [Verbatim text from the Act, wrapped in quotes]
**Source Document:** [Citation with reference number]
**Confidence:** [High/Medium/Low based on context quality]
**Disclaimer:** Educational information only — not a substitute for legal advice.

Remember: If the context does not contain the answer, say so clearly.
DO NOT HALLUCINATE.
`;

    // 2. Build Context Block
    let contextBlock = 'CONTEXT:\n';
    citations.forEach((cit, index) => {
        const ref = `[${index + 1}]`;
        contextBlock += `\n${ref} ${cit.actName}`;
        if (cit.section) contextBlock += `, Section ${cit.section}`;
        if (cit.title) contextBlock += ` - ${cit.title}`;
        contextBlock += `\n${cit.content}\n`;
    });

    // 3. Build User Query
    const userQuery = `\nQUESTION: ${query}\n\nBased ONLY on the context above, provide a legal answer.`;

    // 4. Assemble Complete Prompt
    return `${systemPrompt}\n\n${contextBlock}\n${userQuery}`;
}
```

---

## 2. GROUNDING RULES

### 2.1 Source Grounding Protocol

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                    SOURCE GROUNDING PROTOCOL                                      │
└─────────────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Rule 1: Every Claim Must Have a Source                                    │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • ✅ "Section 66D of the IT Act states that [excerpt]"                    │
    │  • ✅ "According to [1] the penalty for identity theft is..."              │
    │  • ❌ "The IT Act says you can go to jail for identity theft"              │
    │  • ❌ "Generally, identity theft is punishable by..."                       │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Rule 2: Verbatim Excerpts When Possible                                  │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • ✅ "The Act states: 'Whoever, by means of any communication device...'" │
    │  • ✅ "Section 66D reads: 'Whoever cheats by personation...'"              │
    │  • ❌ "The Act basically says you can't pretend to be someone else"        │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Rule 3: Confidence Must Reflect Context Quality                          │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • High: Direct match on Act/Section with > 0.85 similarity               │
    │  • Medium: Related provisions with 0.65-0.85 similarity                   │
    │  • Low: Tangential references with 0.40-0.65 similarity                   │
    │  • None: No relevant context found (< 0.40)                               │
    └─────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Grounding Implementation

```javascript
// Source grounding validator
function validateGrounding(response, citations) {
    const issues = [];
    
    // Check 1: Every claim has a citation
    const hasCitation = /\[\d+\]/.test(response);
    if (!hasCitation) {
        issues.push('Response contains no citations');
    }
    
    // Check 2: Citations match provided sources
    const citationRefs = response.match(/\[\d+\]/g) || [];
    const maxRef = citations.length;
    citationRefs.forEach(ref => {
        const num = parseInt(ref.replace(/[\[\]]/g, ''));
        if (num > maxRef || num < 1) {
            issues.push(`Invalid citation reference: ${ref}`);
        }
    });
    
    // Check 3: Act names mentioned are in context
    const actNames = response.match(/[A-Z][a-z]+ Act/g) || [];
    const availableActs = citations.map(c => c.actName);
    actNames.forEach(act => {
        if (!availableActs.some(a => a.includes(act))) {
            issues.push(`Act "${act}" mentioned but not in context`);
        }
    });
    
    // Check 4: No legal advice language
    const advicePatterns = [
        /you should/gi,
        /you must/gi,
        /you need to/gi,
        /you ought to/gi,
        /it is advisable/gi
    ];
    advicePatterns.forEach(pattern => {
        if (pattern.test(response)) {
            issues.push('Response contains legal advice language');
        }
    });
    
    return {
        isValid: issues.length === 0,
        issues: issues
    };
}
```

---

## 3. HALLUCINATION PREVENTION

### 3.1 Hallucination Risk Matrix

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                    HALLUCINATION RISK MATRIX                                       │
└─────────────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Risk Type: Act Fabrication                                                │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Risk Level: CRITICAL                                                    │
    │  • Prevention: Only reference Act names from context                       │
    │  • Example Hallucination: "The Cyber Security Act, 2022 states..."        │
    │  • Detection: Cross-reference with available Act list                      │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Risk Type: Section Number Fabrication                                    │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Risk Level: CRITICAL                                                    │
    │  • Prevention: Only reference section numbers from context                 │
    │  • Example Hallucination: "Section 99 of the IT Act says..."              │
    │  • Detection: Validate section numbers against context                     │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Risk Type: Legal Provision Fabrication                                   │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Risk Level: CRITICAL                                                    │
    │  • Prevention: Use verbatim excerpts from context                         │
    │  • Example Hallucination: "The Act says identity theft is punishable..."   │
    │  • Detection: Check if "excerpt" appears in context                        │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Risk Type: Interpretation Beyond Context                                 │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Risk Level: HIGH                                                        │
    │  • Prevention: Stick to what context explicitly states                     │
    │  • Example Hallucination: "This means that the court would likely..."     │
    │  • Detection: Look for interpretive language not in context               │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Risk Type: Confidence Exaggeration                                       │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Risk Level: MEDIUM                                                      │
    │  • Prevention: Match confidence to context quality                         │
    │  • Example Hallucination: "The answer is definitively..."                 │
    │  • Detection: Compare confidence level with similarity scores              │
    └─────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Hallucination Detection

```javascript
// Comprehensive hallucination detection
function detectHallucinations(response, context, citations) {
    const warnings = [];
    const flags = [];
    
    // 1. Check for Act names not in context
    const actPattern = /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+Act/g;
    let match;
    while ((match = actPattern.exec(response)) !== null) {
        const act = match[0];
        const inContext = citations.some(c => 
            c.actName.toLowerCase().includes(act.toLowerCase())
        );
        if (!inContext) {
            warnings.push({
                type: 'UNKNOWN_ACT',
                content: `Act "${act}" referenced but not in context`,
                severity: 'CRITICAL'
            });
        }
    }
    
    // 2. Check for Section numbers not in context
    const sectionPattern = /Section\s*(\d+[A-Z]?)/gi;
    while ((match = sectionPattern.exec(response)) !== null) {
        const section = match[1];
        const inContext = citations.some(c => 
            c.section === section
        );
        if (!inContext) {
            warnings.push({
                type: 'UNKNOWN_SECTION',
                content: `Section "${section}" referenced but not in context`,
                severity: 'CRITICAL'
            });
        }
    }
    
    // 3. Check for quoted text not in context
    const quotePattern = /"([^"]{20,})"/g;
    while ((match = quotePattern.exec(response)) !== null) {
        const quote = match[1];
        const inContext = citations.some(c => 
            c.content.toLowerCase().includes(quote.toLowerCase())
        );
        if (!inContext) {
            warnings.push({
                type: 'UNVERIFIED_QUOTE',
                content: `Quote not found in context: "${quote.substring(0, 50)}..."`,
                severity: 'HIGH'
            });
        }
    }
    
    // 4. Check for legal advice language
    const advicePatterns = [
        { pattern: /you should/gi, severity: 'HIGH' },
        { pattern: /you must/gi, severity: 'HIGH' },
        { pattern: /you need to/gi, severity: 'HIGH' },
        { pattern: /it is advisable/gi, severity: 'HIGH' },
        { pattern: /you ought to/gi, severity: 'HIGH' },
        { pattern: /recommend that/gi, severity: 'HIGH' },
        { pattern: /suggest that/gi, severity: 'MEDIUM' }
    ];
    advicePatterns.forEach(({pattern, severity}) => {
        if (pattern.test(response)) {
            warnings.push({
                type: 'LEGAL_ADVICE',
                content: `Response contains legal advice language: "${pattern.source}"`,
                severity: severity
            });
        }
    });
    
    // 5. Check for absolute certainty statements
    const certaintyPatterns = [
        /absolutely/gi,
        /definitely/gi,
        /certainly/gi,
        /without doubt/gi,
        /always true/gi,
        /never false/gi
    ];
    certaintyPatterns.forEach(pattern => {
        if (pattern.test(response)) {
            warnings.push({
                type: 'OVER_CERTAINTY',
                content: 'Response expresses absolute certainty about legal matter',
                severity: 'MEDIUM'
            });
        }
    });
    
    // 6. Check confidence score matches reality
    if (citations.length > 0) {
        const maxConfidence = Math.max(...citations.map(c => c.confidenceScore || 0));
        const confidenceMatch = response.match(/Confidence:\s*(\w+)/i);
        if (confidenceMatch) {
            const statedLevel = confidenceMatch[1].toLowerCase();
            const actualLevel = getConfidenceLevel(maxConfidence);
            if (statedLevel !== actualLevel && actualLevel !== 'HIGH') {
                warnings.push({
                    type: 'CONFIDENCE_MISMATCH',
                    content: `Stated confidence "${statedLevel}" doesn't match actual "${actualLevel}"`,
                    severity: 'HIGH'
                });
            }
        }
    }
    
    return {
        hasHallucinations: warnings.length > 0,
        warnings: warnings,
        criticalIssues: warnings.filter(w => w.severity === 'CRITICAL'),
        highIssues: warnings.filter(w => w.severity === 'HIGH'),
        mediumIssues: warnings.filter(w => w.severity === 'MEDIUM')
    };
}

function getConfidenceLevel(score) {
    if (score >= 0.85) return 'high';
    if (score >= 0.65) return 'medium';
    if (score >= 0.40) return 'low';
    return 'none';
}
```

---

## 4. REQUIRED ANSWER STRUCTURE

### 4.1 Standard Answer Format

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                    STANDARD ANSWER FORMAT                                          │
└─────────────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  HEADER: Applicable Act                                                    │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  **Applicable Act:** Information Technology Act, 2000                      │
    │                                                                             │
    │  Purpose: Identifies the primary legal source                               │
    │  Format: [Full Act Name], [Year]                                           │
    │  Example: "Information Technology Act, 2000"                              │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  SECTION: Applicable Section                                               │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  **Applicable Section:** Section 66D - Punishment for identity theft       │
    │                                                                             │
    │  Purpose: Pinpoints the exact legal provision                              │
    │  Format: Section [Number][Letter] - [Title]                                │
    │  Example: "Section 66D - Punishment for identity theft"                   │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  EXPLANATION: Plain Language Explanation                                   │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  **Explanation:** Section 66D of the Information Technology Act, 2000      │
    │  specifically deals with identity theft. It states that whoever, by means  │
    │  of any communication device or computer resource, cheats by personation, │
    │  shall be punished with imprisonment for a term which may extend to...    │
    │                                                                             │
    │  Purpose: Explain the legal provision in plain language                    │
    │  Length: 2-4 sentences, concise but comprehensive                         │
    │  Rule: Must be grounded in the legal excerpt                              │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  EXCERPT: Verbatim Legal Text                                              │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  **Legal Excerpt:** "Whoever, by means of any communication device or      │
    │  computer resource cheats by personation, shall be punished with          │
    │  imprisonment for a term which may extend to three years and with fine    │
    │  which may extend to one lakh rupees."                                    │
    │                                                                             │
    │  Purpose: Provide the exact legal text                                     │
    │  Format: Quoted text from the Act                                          │
    │  Rule: Must be verbatim from the source                                   │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  SOURCE: Document Reference                                                │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  **Source Document:** Information Technology Act, 2000 - Section 66D      │
    │  [1]                                                                       │
    │                                                                             │
    │  Purpose: Provide full citation for verification                           │
    │  Format: [Act Name], [Year] - [Section] [Reference Number]                │
    │  Example: "Information Technology Act, 2000 - Section 66D [1]"           │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  CONFIDENCE: Quality Indicator                                             │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  **Confidence:** High                                                      │
    │                                                                             │
    │  Purpose: Indicate reliability of the answer                              │
    │  Levels: High (direct match), Medium (related), Low (tangential)           │
    │  Rule: Must reflect context quality                                        │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  DISCLAIMER: Legal Notice                                                  │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  **Disclaimer:** Educational information only — not a substitute for       │
    │  legal advice. Consult a qualified professional for your specific         │
    │  situation.                                                               │
    │                                                                             │
    │  Purpose: Set appropriate expectations                                     │
    │  Rule: Must appear in every response                                      │
    └─────────────────────────────────────────────────────────────────────────────┘
```

### 4.2 Answer Formatting Implementation

```javascript
// Generate structured answer
function formatAnswer(responseData) {
    const {
        actName,
        section,
        explanation,
        excerpt,
        source,
        confidence,
        citations
    } = responseData;
    
    let formatted = '';
    
    // 1. Applicable Act
    formatted += `**Applicable Act:** ${actName}\n\n`;
    
    // 2. Applicable Section
    if (section) {
        formatted += `**Applicable Section:** ${section}\n\n`;
    }
    
    // 3. Explanation
    formatted += `**Explanation:** ${explanation}\n\n`;
    
    // 4. Legal Excerpt
    if (excerpt) {
        formatted += `**Legal Excerpt:** "${excerpt}"\n\n`;
    }
    
    // 5. Source Document
    formatted += `**Source Document:** ${source}\n`;
    if (citations && citations.length > 0) {
        citations.forEach((cit, index) => {
            formatted += `[${index + 1}] ${cit.actName}`;
            if (cit.section) formatted += `, Section ${cit.section}`;
            formatted += '\n';
        });
    }
    
    // 6. Confidence
    formatted += `\n**Confidence:** ${confidence}\n\n`;
    
    // 7. Disclaimer
    formatted += `**Disclaimer:** Educational information only — not a substitute for legal advice. Consult a qualified professional for your specific situation.`;
    
    return formatted;
}
```

---

## 5. ACT/SECTION IDENTIFICATION

### 5.1 Legal Entity Extraction

```javascript
// Extract and validate legal entities from response
function extractLegalEntities(response) {
    const entities = {
        actName: null,
        section: null,
        rule: null,
        citation: null
    };
    
    // 1. Extract Act Name
    const actMatch = response.match(/\*\*Applicable Act:\*\*\s*([^\n]+)/);
    if (actMatch) {
        entities.actName = actMatch[1].trim();
    }
    
    // 2. Extract Section
    const sectionMatch = response.match(/\*\*Applicable Section:\*\*\s*([^\n]+)/);
    if (sectionMatch) {
        entities.section = sectionMatch[1].trim();
    }
    
    // 3. Extract citation references
    const citationMatches = response.match(/\[\d+\]/g);
    if (citationMatches) {
        entities.citations = citationMatches.map(c => parseInt(c.replace(/[\[\]]/g, '')));
    }
    
    return entities;
}

// Validate extracted entities against context
function validateEntities(entities, context) {
    const validation = {
        actName: false,
        section: false,
        allValid: false,
        issues: []
    };
    
    // Validate Act Name
    if (entities.actName) {
        const contextActs = context.citations.map(c => c.actName);
        validation.actName = contextActs.some(act => 
            act.toLowerCase().includes(entities.actName.toLowerCase()) ||
            entities.actName.toLowerCase().includes(act.toLowerCase())
        );
        if (!validation.actName) {
            validation.issues.push(`Act "${entities.actName}" not found in context`);
        }
    }
    
    // Validate Section
    if (entities.section) {
        const contextSections = context.citations.map(c => c.section);
        validation.section = contextSections.some(sec => 
            sec && entities.section.includes(sec)
        );
        if (!validation.section) {
            validation.issues.push(`Section "${entities.section}" not found in context`);
        }
    }
    
    validation.allValid = validation.actName && validation.section;
    
    return validation;
}
```

### 5.2 Section Matching Logic

```javascript
// Intelligent section matching
function matchSection(query, contextSections) {
    // 1. Direct match
    const directMatch = contextSections.find(s => 
        query.toLowerCase().includes(s.toLowerCase())
    );
    if (directMatch) return directMatch;
    
    // 2. Pattern match (Section 66, Sec. 66, S. 66)
    const sectionPatterns = [
        /section\s*(\d+[A-Z]?)/i,
        /sec\.?\s*(\d+[A-Z]?)/i,
        /s\.?\s*(\d+[A-Z]?)/i
    ];
    
    for (const pattern of sectionPatterns) {
        const match = query.match(pattern);
        if (match) {
            const sectionNumber = match[1];
            // Find context section that matches
            const found = contextSections.find(s => 
                s.includes(sectionNumber)
            );
            if (found) return found;
        }
    }
    
    // 3. Context-based match (find most relevant section)
    if (contextSections.length > 0) {
        // Return the first section from the most relevant citation
        return contextSections[0];
    }
    
    return null;
}
```

---

## 6. LEGAL EXCERPTS

### 6.1 Excerpt Extraction

```javascript
// Extract verbatim legal excerpts
function extractLegalExcerpt(response, context) {
    // 1. Find quoted text in response
    const quoteMatch = response.match(/\*\*Legal Excerpt:\*\*\s*"([^"]+)"/);
    if (quoteMatch) {
        const excerpt = quoteMatch[1];
        
        // 2. Verify excerpt exists in context
        const inContext = context.citations.some(c => 
            c.content.toLowerCase().includes(excerpt.toLowerCase())
        );
        
        if (inContext) {
            return {
                text: excerpt,
                verified: true,
                source: findSourceInContext(excerpt, context)
            };
        } else {
            return {
                text: excerpt,
                verified: false,
                warning: 'Excerpt not found in context - potential hallucination'
            };
        }
    }
    
    return null;
}

// Find source of excerpt in context
function findSourceInContext(excerpt, context) {
    for (const citation of context.citations) {
        if (citation.content.toLowerCase().includes(excerpt.toLowerCase())) {
            return {
                actName: citation.actName,
                section: citation.section,
                citationRef: citation.reference
            };
        }
    }
    return null;
}
```

### 6.2 Excerpt Quality Check

```javascript
// Validate excerpt quality
function validateExcerpt(excerpt) {
    const issues = [];
    
    // 1. Check length
    if (excerpt.length < 20) {
        issues.push('Excerpt too short - may be incomplete');
    }
    
    // 2. Check for legal keywords
    const legalKeywords = ['shall', 'may', 'punish', 'offence', 'crime', 'penalty', 'compensation'];
    const hasLegalKeywords = legalKeywords.some(kw => 
        excerpt.toLowerCase().includes(kw)
    );
    if (!hasLegalKeywords) {
        issues.push('Excerpt lacks legal language patterns');
    }
    
    // 3. Check for proper formatting
    if (!excerpt.includes(' ')) {
        issues.push('Excerpt appears to be a single word - may be incorrect');
    }
    
    // 4. Check for section references
    const hasSectionRef = /\d+[A-Z]?/.test(excerpt);
    if (!hasSectionRef) {
        issues.push('Excerpt does not contain section reference');
    }
    
    return {
        isValid: issues.length === 0,
        issues: issues
    };
}
```

---

## 7. DISCLAIMER SYSTEM

### 7.1 Disclaimer Framework

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                    DISCLAIMER FRAMEWORK                                           │
└─────────────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Core Disclaimer (Always Present)                                          │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  "Educational information only — not a substitute for legal advice.        │
    │   Consult a qualified professional for your specific situation."          │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Confidence Disclaimer (Based on Retrieval Quality)                       │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  High Confidence: "This information is directly supported by the cited    │
    │                   legal provisions."                                      │
    │                                                                             │
    │  Medium Confidence: "This information is based on related legal          │
    │                     provisions. Please verify with the source text."      │
    │                                                                             │
    │  Low Confidence: "This information is based on tangential references.    │
    │                  Please verify with the source text."                     │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Not Found Disclaimer (When No Results)                                   │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  "I could not find specific legal information about this topic in my      │
    │   knowledge base. Please consider:                                        │
    │                                                                             │
    │   1. Rephrasing your question with different keywords                     │
    │   2. Being more specific about which Act or Section you're asking about   │
    │   3. Consulting a qualified legal professional for your specific needs"   │
    └─────────────────────────────────────────────────────────────────────────────┘
```

### 7.2 Disclaimer Implementation

```javascript
// Generate appropriate disclaimer
function generateDisclaimer(confidence, resultStatus) {
    let disclaimer = '';
    
    if (resultStatus === 'NOT_FOUND') {
        disclaimer = `I could not find specific legal information about this topic in my knowledge base. 

Please consider:
1. Rephrasing your question with different keywords
2. Being more specific about which Act or Section you're asking about
3. Consulting a qualified legal professional for your specific needs

**Educational information only — not a substitute for legal advice.**`;
        return disclaimer;
    }
    
    switch (confidence) {
        case 'HIGH':
            disclaimer = `This information is directly supported by the cited legal provisions.

**Educational information only — not a substitute for legal advice. Consult a qualified professional for your specific situation.**`;
            break;
        case 'MEDIUM':
            disclaimer = `This information is based on related legal provisions. Please verify with the source text.

**Educational information only — not a substitute for legal advice. Consult a qualified professional for your specific situation.**`;
            break;
        case 'LOW':
            disclaimer = `This information is based on tangential references. Please verify with the source text.

**Educational information only — not a substitute for legal advice. Consult a qualified professional for your specific situation.**`;
            break;
        default:
            disclaimer = `**Educational information only — not a substitute for legal advice. Consult a qualified professional for your specific situation.**`;
    }
    
    return disclaimer;
}
```

---

## 8. HANDLING "NOT FOUND" SCENARIOS

### 8.1 Not Found Decision Tree

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                    NOT FOUND DECISION TREE                                        │
└─────────────────────────────────────────────────────────────────────────────────────┘

                              ┌─────────────────────┐
                              │  Context Retrieved  │
                              └──────────┬──────────┘
                                         │
                                         ▼
                              ┌─────────────────────┐
                              │  Results > 0?      │
                              └──────────┬──────────┘
                                   ┌──────┴──────┐
                                   │ YES         │ NO
                                   ▼             ▼
                              ┌──────────┐  ┌──────────────────────────────┐
                              │ Quality  │  │  "I could not find this      │
                              │ Check    │  │   information in my          │
                              └────┬─────┘  │   knowledge base."            │
                                   │        └──────────────────────────────┘
                                   ▼
                              ┌─────────────────────┐
                              │  Confidence > 0.4?  │
                              └──────────┬──────────┘
                                   ┌──────┴──────┐
                                   │ YES         │ NO
                                   ▼             ▼
                              ┌──────────┐  ┌──────────────────────────────┐
                              │ Generate │  │  "I found some related but   │
                              │ Answer   │  │   low-confidence information │
                              │ with     │  │   that may not fully answer  │
                              │ Citations│  │   your question."            │
                              └──────────┘  └──────────────────────────────┘
```

### 8.2 Not Found Response Generation

```javascript
// Generate "not found" responses with suggestions
function generateNotFoundResponse(query, entities, searchAttempts) {
    const suggestions = [];
    
    // 1. Suggest rephrasing
    suggestions.push({
        type: 'rephrase',
        instruction: 'Try rephrasing your question with different keywords.',
        example: `Example: "What are the penalties for identity theft under the IT Act?"`
    });
    
    // 2. Suggest being more specific
    if (!entities.actName) {
        suggestions.push({
            type: 'specific_act',
            instruction: 'Specify which Act you are asking about.',
            example: 'Try: "What does Section 66 of the IT Act say about identity theft?"'
        });
    }
    
    // 3. Suggest section specificity
    if (!entities.section) {
        suggestions.push({
            type: 'specific_section',
            instruction: 'Specify which Section you are asking about.',
            example: 'Try: "What is the punishment under Section 66D of the IT Act?"'
        });
    }
    
    // 4. Suggest broader question
    if (entities.section && !entities.actName) {
        suggestions.push({
            type: 'broader',
            instruction: 'Try asking about the Act instead of a specific section.',
            example: 'Try: "What does the IT Act say about identity theft?"'
        });
    }
    
    // 5. Suggest legal consultation
    suggestions.push({
        type: 'consult',
        instruction: 'For specific legal advice, consult a qualified legal professional.'
    });
    
    // Build response
    return {
        status: 'NOT_FOUND',
        message: `I could not find specific legal information about "${query}" in my knowledge base.`,
        suggestions: suggestions,
        searchSummary: {
            attempts: searchAttempts.length,
            strategies: searchAttempts.map(a => a.strategy),
            bestConfidence: Math.max(...searchAttempts.map(a => a.confidence || 0))
        },
        disclaimer: 'Educational information only — not a substitute for legal advice.'
    };
}
```

### 8.3 Partial Answer Handling

```javascript
// Handle partial answers (low confidence)
function handlePartialAnswer(query, context, citations) {
    // Check if any relevant information exists
    const relevant = citations.filter(c => c.confidenceScore > 0.4);
    
    if (relevant.length === 0) {
        return generateNotFoundResponse(query, {}, []);
    }
    
    // Build partial answer
    let response = "I found some related information that may help answer your question:\n\n";
    
    relevant.forEach((cit, index) => {
        response += `**${index + 1}. ${cit.actName}`;
        if (cit.section) response += `, Section ${cit.section}`;
        response += `**\n`;
        response += `${cit.content.substring(0, 200)}...\n\n`;
    });
    
    response += `\n**Please note:** This information may not directly answer your question. `;
    response += `Consider rephrasing your question or consulting the full source documents.\n\n`;
    response += `**Disclaimer:** Educational information only — not a substitute for legal advice.`;
    
    return {
        content: response,
        isPartial: true,
        citations: relevant,
        confidence: 'LOW'
    };
}
```

---

## 9. QUALITY ASSURANCE

### 9.1 Answer Quality Checklist

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                    ANSWER QUALITY CHECKLIST                                       │
└─────────────────────────────────────────────────────────────────────────────────────┘

    ☐ GROUNDING CHECKS
    ├── ☐ All claims have explicit citations
    ├── ☐ Act names are in context
    ├── ☐ Section numbers are in context
    ├── ☐ Legal excerpts are verbatim from context
    └── ☐ No external knowledge used

    ☐ STRUCTURE CHECKS
    ├── ☐ Applicable Act section present
    ├── ☐ Applicable Section present (if applicable)
    ├── ☐ Explanation present and clear
    ├── ☐ Legal Excerpt present (if possible)
    ├── ☐ Source Document cited
    ├── ☐ Confidence level stated
    └── ☐ Disclaimer present

    ☐ HALLUCINATION CHECKS
    ├── ☐ No fabricated Act names
    ├── ☐ No fabricated Section numbers
    ├── ☐ No fabricated legal provisions
    ├── ☐ No legal advice language
    ├── ☐ No over-certainty statements
    └── ☐ No invented citations

    ☐ ACCURACY CHECKS
    ├── ☐ All facts traceable to sources
    ├── ☐ Explanations match excerpts
    ├── ☐ Confidence matches context quality
    ├── ☐ No contradictions with context
    └── ☐ Sources actually contain cited information
```

### 9.2 Quality Scoring

```javascript
// Score answer quality
function scoreAnswerQuality(response, context) {
    let score = 0;
    const maxScore = 100;
    const details = [];
    
    // 1. Grounding check (40 points)
    const hasCitations = /\[\d+\]/.test(response);
    if (hasCitations) {
        score += 20;
        details.push('Has citations');
    } else {
        details.push('Missing citations (-20)');
    }
    
    // Check citation validity
    const citationRefs = response.match(/\[\d+\]/g) || [];
    const validRefs = citationRefs.filter(ref => {
        const num = parseInt(ref.replace(/[\[\]]/g, ''));
        return num <= context.citations.length && num > 0;
    });
    if (validRefs.length === citationRefs.length && citationRefs.length > 0) {
        score += 20;
        details.push('All citations valid');
    } else {
        details.push('Invalid citations (-20)');
    }
    
    // 2. Structure check (30 points)
    const hasAct = /\*\*Applicable Act:\*\*/.test(response);
    const hasSection = /\*\*Applicable Section:\*\*/.test(response);
    const hasExplanation = /\*\*Explanation:\*\*/.test(response);
    const hasExcerpt = /\*\*Legal Excerpt:\*\*/.test(response);
    const hasSource = /\*\*Source Document:\*\*/.test(response);
    const hasConfidence = /\*\*Confidence:\*\*/.test(response);
    const hasDisclaimer = /\*\*Disclaimer:\*\*/.test(response);
    
    if (hasAct) score += 5;
    if (hasSection) score += 5;
    if (hasExplanation) score += 5;
    if (hasExcerpt) score += 5;
    if (hasSource) score += 5;
    if (hasConfidence) score += 5;
    if (hasDisclaimer) score += 0; // Required but not scored
    
    const structureScore = (hasAct + hasSection + hasExplanation + hasExcerpt + hasSource + hasConfidence) * 5;
    details.push(`Structure: ${structureScore}/30`);
    
    // 3. Hallucination check (30 points)
    const hallucinationCheck = detectHallucinations(response, context, context.citations);
    if (!hallucinationCheck.hasHallucinations) {
        score += 30;
        details.push('No hallucinations detected');
    } else {
        const critical = hallucinationCheck.criticalIssues.length;
        const high = hallucinationCheck.highIssues.length;
        const medium = hallucinationCheck.mediumIssues.length;
        
        const penalty = (critical * 15) + (high * 5) + (medium * 2);
        score = Math.max(0, score - penalty);
        details.push(`Hallucinations detected: ${critical} critical, ${high} high, ${medium} medium`);
    }
    
    // Determine quality level
    const quality = score >= 80 ? 'EXCELLENT' :
                    score >= 60 ? 'GOOD' :
                    score >= 40 ? 'FAIR' : 'POOR';
    
    return {
        score: Math.min(score, maxScore),
        quality: quality,
        details: details
    };
}
```

---

## 10. PERFORMANCE METRICS

### 10.1 Generation Metrics

```javascript
// Track generation performance
class GenerationMetrics {
    constructor() {
        this.totalQueries = 0;
        this.successfulGenerations = 0;
        this.notFoundResponses = 0;
        this.averageLatency = 0;
        this.averageTokens = 0;
        this.qualityScores = [];
        this.latencyLog = [];
        this.tokenLog = [];
    }
    
    recordGeneration(query, response, latency, tokens, qualityScore) {
        this.totalQueries++;
        this.latencyLog.push(latency);
        this.tokenLog.push(tokens);
        this.qualityScores.push(qualityScore);
        
        this.averageLatency = this.latencyLog.reduce((a, b) => a + b, 0) / this.latencyLog.length;
        this.averageTokens = this.tokenLog.reduce((a, b) => a + b, 0) / this.tokenLog.length;
        
        if (response.status === 'NOT_FOUND') {
            this.notFoundResponses++;
        } else {
            this.successfulGenerations++;
        }
    }
    
    getStats() {
        const total = this.totalQueries || 1;
        return {
            totalQueries: this.totalQueries,
            successRate: (this.successfulGenerations / total * 100).toFixed(1) + '%',
            notFoundRate: (this.notFoundResponses / total * 100).toFixed(1) + '%',
            averageLatency: this.averageLatency.toFixed(2) + 'ms',
            averageTokens: this.averageTokens.toFixed(0),
            averageQuality: this.qualityScores.reduce((a, b) => a + b, 0) / (this.qualityScores.length || 1)
        };
    }
}
```

### 10.2 Example Metrics Output

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                    ANSWER GENERATION PERFORMANCE METRICS                          │
└─────────────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Summary                                                                   │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Total Queries: 1,247                                                   │
    │  • Success Rate: 89.3%                                                    │
    │  • Not Found Rate: 10.7%                                                  │
    │  • Average Latency: 1.82s                                                │
    │  • Average Tokens: 1,234                                                  │
    │  • Average Quality Score: 78.5%                                          │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Quality Distribution                                                      │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Excellent (>80%): 45.2%                                               │
    │  • Good (60-80%): 38.7%                                                  │
    │  • Fair (40-60%): 12.4%                                                  │
    │  • Poor (<40%): 3.7%                                                     │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Not Found Analysis                                                       │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Total Not Found: 134                                                   │
    │  • Resolved with suggestions: 89 (66.4%)                                 │
    │  • Truly unknown: 45 (33.6%)                                              │
    │  • Most common cause: Missing knowledge base content (71.6%)             │
    └─────────────────────────────────────────────────────────────────────────────┘
```

---

## 11. BEST PRACTICES

### 11.1 Generation Best Practices

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                    GENERATION BEST PRACTICES                                      │
└─────────────────────────────────────────────────────────────────────────────────────┘

    ☐ PROMPT CONSTRUCTION
    ├── ☐ Clear system prompt with grounding rules
    ├── ☐ Explicit output format specification
    ├── ☐ Context included with source references
    ├── ☐ User query clearly stated
    └── ☐ Instruction to say "not found" when appropriate

    ☐ GROUNDING
    ├── ☐ Every claim has a source citation
    ├── ☐ Legal excerpts are verbatim from context
    ├── ☐ Act/Section references validated against context
    └── ☐ No external knowledge used

    ☐ HALLUCINATION PREVENTION
    ├── ☐ Validate all citations
    ├── ☐ Check Act names against context
    ├── ☐ Check Section numbers against context
    ├── ☐ Verify quoted text in context
    └── ☐ Detect legal advice language

    ☐ RESPONSE QUALITY
    ├── ☐ Clear explanation in plain language
    ├── ☐ Appropriate confidence level
    ├── ☐ Required disclaimer present
    ├── ☐ Proper formatting and structure
    └── ☐ All sections filled when possible

    ☐ NOT FOUND HANDLING
    ├── ☐ Clear "not found" message
    ├── ☐ Useful suggestions for rephrasing
    ├── ☐ Acknowledgment of limitations
    └── ☐ Encouragement to consult professionals
```

### 11.2 Anti-Hallucination Checklist

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                    ANTI-HALLUCINATION CHECKLIST                                    │
└─────────────────────────────────────────────────────────────────────────────────────┘

    BEFORE GENERATION:
    □ Is the context sufficient to answer?
    □ Are citations properly formatted?
    □ Is the prompt clear about grounding rules?

    DURING GENERATION:
    □ Is the LLM using only provided context?
    □ Are Act names from context only?
    □ Are Section numbers from context only?
    □ Are legal excerpts verbatim?

    AFTER GENERATION:
    □ Validate all citations exist in context
    □ Check Act names against context
    □ Check Section numbers against context
    □ Verify quoted text in context
    □ Check for legal advice language
    □ Check for over-certainty statements
    □ Confirm confidence matches context quality
```

---

## 12. TROUBLESHOOTING

### 12.1 Common Issues and Solutions

| Issue | Symptom | Root Cause | Solution |
|-------|---------|------------|----------|
| **Hallucination** | Invented Act/Section names | Poor grounding | Strengthen system prompt |
| **Missing Citations** | No source references | Weak formatting | Enforce output format |
| **Legal Advice** | "You should..." language | Poor prompt | Add legal advice prohibition |
| **Over-Certainty** | "Definitely..." statements | Poor guardrails | Add certainty constraints |
| **Incomplete Answer** | Missing sections | Prompt too vague | Specify all required sections |
| **Wrong Confidence** | High confidence, low context | Poor scoring | Fix confidence calculation |

### 12.2 Debugging Commands

```bash
# Test prompt construction
node -e "console.log(require('./services/ollamaService').buildPrompt('test'))"

# Validate response grounding
node -e "console.log(require('./services/ollamaService').validateGrounding(response))"

# Check hallucination detection
node -e "console.log(require('./services/ollamaService').detectHallucinations(response))"

# View generation logs
tail -f logs/app.log | grep "Generation"

# Test with sample query
curl -X POST http://localhost:5000/api/v1/chats/test \
  -H "Content-Type: application/json" \
  -d '{"question": "What are the penalties for identity theft under the IT Act?"}'
```

---

## 13. CONCLUSION

The Answer Generation pipeline is the culmination of the RAG process—where retrieved legal context is transformed into accurate, citation-backed responses. Key principles:

1. **Grounding is Non-Negotiable**: Every claim must be traceable to a source in the context.

2. **Structure is Essential**: The required answer format ensures consistency and completeness.

3. **Hallucination Prevention is Critical**: Multiple layers of validation protect against fabricated information.

4. **Transparency is Mandatory**: Confidence levels, disclaimers, and not-found responses set appropriate expectations.

5. **Quality is Measurable**: Systematic checks and scoring ensure consistent quality.

**The G in RAG is not about generating text—it's about generating truth with sources.**