# RAG_PIPELINE.md

## LexShield AI - Retrieval-Augmented Generation Pipeline

---

## Overview

The RAG (Retrieval-Augmented Generation) pipeline is the core intelligence engine of LexShield AI. It transforms legal documents into an interactive knowledge base, enabling accurate, citation-backed answers to legal queries through a combination of vector search and large language model generation.

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                              RAG PIPELINE OVERVIEW                                 │
└─────────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────────┐
│                          1. INGESTION PHASE (Offline)                              │
│                                                                                     │
│   ┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────────┐    │
│   │   PDF/JSON  │───▶│   Text      │───▶│  Chunking   │───▶│    Embedding     │    │
│   │   Documents │    │  Extraction │    │             │    │   Generation     │    │
│   └─────────────┘    └─────────────┘    └─────────────┘    └─────────┬───────┘    │
│                                                                       │             │
│                                                                       ▼             │
│   ┌─────────────────────────────────────────────────────────────────────────────┐   │
│   │                         CHROMADB STORAGE                                   │   │
│   │  ┌─────────────────────────────────────────────────────────────────────┐   │   │
│   │  │  Collection: cyberlaw                                              │   │   │
│   │  │  ┌─────────┬─────────┬─────────┬─────────┬─────────────────────┐  │   │   │
│   │  │  │  Vector │   Act   │ Section │  Title  │      Metadata       │  │   │   │
│   │  │  │   ID    │   Name  │         │         │                     │  │   │   │
│   │  │  ├─────────┼─────────┼─────────┼─────────┼─────────────────────┤  │   │   │
│   │  │  │ v_001   │ IT Act  │   66    │  Sec 66 │ {confidence: 0.95}  │  │   │   │
│   │  │  │ v_002   │ DPDP Act│   16    │  Sec 16 │ {confidence: 0.92}  │  │   │   │
│   │  │  │ v_003   │ IT Act  │   43A   │  Sec 43A│ {confidence: 0.88}  │  │   │   │
│   │  │  │  ...    │  ...    │   ...   │   ...   │        ...          │  │   │   │
│   │  │  └─────────┴─────────┴─────────┴─────────┴─────────────────────┘  │   │   │
│   │  └─────────────────────────────────────────────────────────────────────┘   │   │
│   └─────────────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────────┐
│                          2. QUERY PHASE (Online/Real-time)                         │
│                                                                                     │
│   ┌─────────────┐    ┌─────────────────┐    ┌─────────────────┐                    │
│   │   User      │───▶│  Query          │───▶│  Similarity     │                    │
│   │   Question  │    │  Embedding      │    │  Search         │                    │
│   └─────────────┘    └─────────────────┘    └────────┬────────┘                    │
│                                                       │                             │
│                                                       ▼                             │
│   ┌─────────────┐    ┌─────────────────┐    ┌─────────────────┐                    │
│   │   Answer    │◀───│  LLM Generation │◀───│  Context        │                    │
│   │   with      │    │  (Ollama)       │    │  Retrieval      │                    │
│   │   Citations │    └─────────────────┘    └─────────────────┘                    │
│   └─────────────┘                                                                  │
│                                                                                     │
│   ┌─────────────────────────────────────────────────────────────────────────────┐   │
│   │                         RESPONSE FORMAT                                     │   │
│   │  ┌─────────────────────────────────────────────────────────────────────┐   │   │
│   │  │  {                                                                  │   │   │
│   │  │    "message": "The Digital Personal Data Protection Act, 2023...",  │   │   │
│   │  │    "citations": [                                                   │   │   │
│   │  │      { "actName": "DPDP Act", "section": "16", ... },              │   │   │
│   │  │      { "actName": "IT Act", "section": "43A", ... }                │   │   │
│   │  │    ],                                                               │   │   │
│   │  │    "confidenceScore": 0.87                                          │   │   │
│   │  │  }                                                                  │   │   │
│   │  └─────────────────────────────────────────────────────────────────────┘   │   │
│   └─────────────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 1. DOCUMENT INGESTION PHASE

### 1.1 Document Types Supported

| Format | Source | Processing |
|--------|--------|------------|
| **PDF** | Legal Acts, Rules, Guidelines | PDF parsing → Text extraction |
| **JSON** | Structured knowledge base | Direct parsing |
| **TXT** | Plain text documents | Direct reading |
| **DOCX** | Word documents | Text extraction (planned) |

### 1.2 Ingestion Pipeline Flow

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                        DOCUMENT INGESTION PIPELINE                                 │
└─────────────────────────────────────────────────────────────────────────────────────┘

    ┌──────────────┐
    │   PDF File   │
    └──────┬───────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  1. PDF Parsing & Text Extraction                                          │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Extract text from PDF pages                                              │
    │  • Preserve structure (headings, paragraphs, lists)                         │
    │  • Identify document metadata (title, author, date)                         │
    │  • Extract tables and special formatting                                    │
    │  • Handle multiple pages and sections                                       │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  2. Document Preprocessing                                                 │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Clean extracted text                                                    │
    │  • Remove headers, footers, page numbers                                   │
    │  • Normalize whitespace and line breaks                                    │
    │  • Correct OCR errors if present                                           │
    │  • Detect and extract legal citations                                      │
    │  • Identify Act names and Section numbers                                  │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  3. Document Classification                                                │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Determine document type (Act, Rule, Guideline, etc.)                    │
    │  • Extract Act name and year                                               │
    │  • Identify sections and chapters                                          │
    │  • Detect related documents                                                │
    │  • Assign document ID                                                      │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  4. Chunking                                                               │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Split document into semantic chunks                                     │
    │  • Maintain context boundaries (sections, paragraphs)                      │
    │  • Overlap chunks for context preservation                                 │
    │  • Optimal chunk size: 512-1024 tokens                                     │
    │  • Preserve metadata for each chunk                                        │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  5. Enrichment Pipeline                                                    │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Generate keywords                                                       │
    │  • Extract search terms                                                    │
    │  • Identify relationships                                                  │
    │  • Build compliance checklist                                              │
    │  • Map to security controls                                                │
    │  • Tag industries                                                          │
    │  • Assign severity levels                                                  │
    │  • Generate example questions                                              │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  6. Embedding Generation                                                   │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Generate embedding for each chunk                                       │
    │  • Use nomic-embed-text via Ollama API                                     │
    │  • Embedding dimension: 768                                                │
    │  • Combine with metadata for better retrieval                              │
    │  • Quality check on embeddings                                             │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  7. Storage - MongoDB                                                      │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Store document metadata                                                 │
    │  • Store enriched fields:                                                  │
    │    - documentId, documentName, documentType                                │
    │    - actName, chapter, section, title                                      │
    │    - content, summary, keywords                                            │
    │    - searchTerms, relationships                                            │
    │    - complianceChecklist, securityControls                                 │
    │    - industries, severity, examples, questions                             │
    │    - embeddingText, metadata, isIndexed                                    │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  8. Storage - ChromaDB                                                      │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Store vectors with metadata                                              │
    │  • Collection: cyberlaw                                                     │
    │  • Fields: embedding, documentId, actName, section, title, content         │
    │  • 294+ vectors indexed                                                     │
    └─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. TEXT EXTRACTION

### 2.1 PDF Extraction Process

```javascript
// Pseudocode for PDF extraction
async function extractTextFromPDF(pdfPath) {
    // 1. Load PDF document
    const document = await pdfParse(pdfPath);
    
    // 2. Extract text from each page
    for (const page of document.pages) {
        const pageText = await page.extractText();
        
        // 3. Extract metadata
        const metadata = {
            title: document.info.Title,
            author: document.info.Author,
            pages: document.numPages,
            created: document.info.CreationDate
        };
        
        // 4. Extract structure
        const structure = detectStructure(pageText);
        // Headings, paragraphs, lists, tables
        
        // 5. Extract citations
        const citations = extractLegalCitations(pageText);
        // "IT Act, 2000", "Section 43A", etc.
        
        // 6. Extract sections
        const sections = extractSections(pageText);
        // Based on heading patterns
        
        return { text: fullText, metadata, structure, citations, sections };
    }
}
```

### 2.2 Text Preprocessing

| Step | Description | Example |
|------|-------------|---------|
| **Normalization** | Standardize whitespace, line breaks | `"Hello  World"` → `"Hello World"` |
| **Cleaning** | Remove non-printable characters, page numbers | Remove `\x00`, `\u200b` |
| **Citation Detection** | Identify legal references | "Section 43A of the IT Act" |
| **Section Detection** | Find section boundaries | "43. Penalty for..." |
| **Act Detection** | Identify Act names and years | "The Information Technology Act, 2000" |

---

## 3. CHUNKING

### 3.1 Chunking Strategy

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                           CHUNKING STRATEGY                                        │
└─────────────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Document: IT Act, 2000 - Section 43A                                      │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  [Full Text of Section 43A - 1200 words]                                   │
    └─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Chunk 1 (with overlap)                                                    │
    │  ┌─────────────────────────────────────────────────────────────────────┐   │
    │  │  43A. (1) Compensation for failure to protect data...              │   │
    │  │  [600 words]                                                       │   │
    │  │  Metadata: { act: "IT Act", section: "43A", chunk: 1 }            │   │
    │  └─────────────────────────────────────────────────────────────────────┘   │
    └─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Chunk 2 (with overlap from Chunk 1)                                       │
    │  ┌─────────────────────────────────────────────────────────────────────┐   │
    │  │  ...and the body corporate shall be liable to pay compensation...  │   │
    │  │  [600 words]                                                       │   │
    │  │  Metadata: { act: "IT Act", section: "43A", chunk: 2 }            │   │
    │  └─────────────────────────────────────────────────────────────────────┘   │
    └─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Chunk 3                                                                    │
    │  ┌─────────────────────────────────────────────────────────────────────┐   │
    │  │  (2) The compensation under sub-section (1) shall be...            │   │
    │  │  [600 words]                                                       │   │
    │  │  Metadata: { act: "IT Act", section: "43A", chunk: 3 }            │   │
    │  └─────────────────────────────────────────────────────────────────────┘   │
    └─────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Chunking Parameters

| Parameter | Value | Description |
|-----------|-------|-------------|
| **Chunk Size** | 512-1024 tokens | Optimal for retrieval and context |
| **Overlap** | 10-20% | Preserves context across chunk boundaries |
| **Strategy** | Semantic | Split at natural boundaries (sections, paragraphs) |
| **Metadata** | Preserved | Act, Section, Document ID, Chunk Index |

---

## 4. EMBEDDING GENERATION

### 4.1 Embedding Pipeline

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                         EMBEDDING GENERATION PIPELINE                             │
└─────────────────────────────────────────────────────────────────────────────────────┘

    ┌──────────────┐
    │  Text Chunk  │
    └──────┬───────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  1. Preprocessing                                                          │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Clean text for embedding                                                │
    │  • Combine with metadata: "IT Act · Section 43A · {text}"                  │
    │  • Truncate to model limit (8192 tokens)                                   │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  2. Ollama API Call                                                        │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  POST /api/embeddings                                                       │
    │  {                                                                         │
    │    "model": "nomic-embed-text",                                            │
    │    "input": "IT Act · Section 43A · The body corporate shall..."           │
    │  }                                                                         │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  3. Embedding Response                                                      │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  {                                                                         │
    │    "embedding": [0.123, -0.456, 0.789, ...],                              │
    │    "model": "nomic-embed-text",                                            │
    │    "dimensions": 768                                                        │
    │  }                                                                         │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  4. Storage Preparation                                                     │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  Combine embedding with metadata:                                           │
    │  {                                                                         │
    │    "id": "doc_001_chunk_001",                                              │
    │    "embedding": [0.123, -0.456, ...],                                      │
    │    "metadata": {                                                           │
    │      "documentId": "doc_001",                                              │
    │      "actName": "IT Act",                                                  │
    │      "section": "43A",                                                     │
    │      "title": "Compensation for failure to protect data",                 │
    │      "content": "The body corporate shall...",                             │
    │      "sourcePage": 45                                                      │
    │    }                                                                       │
    │  }                                                                         │
    └─────────────────────────────────────────────────────────────────────────────┘
```

### 4.2 Embedding Model Details

| Property | Value |
|----------|-------|
| **Model** | nomic-embed-text |
| **Provider** | Ollama |
| **Dimensions** | 768 |
| **Max Tokens** | 8192 |
| **Endpoint** | `/api/embeddings` |

---

## 5. CHROMADB STORAGE

### 5.1 ChromaDB Schema

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                           CHROMADB COLLECTION SCHEMA                              │
└─────────────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Collection Name: cyberlaw                                                  │
    │  ───────────────────────────────────────────────────────────────────────────│
    │                                                                             │
    │  ┌─────────────────────────────────────────────────────────────────────┐   │
    │  │  Document 1                                                         │   │
    │  │  ───────────────────────────────────────────────────────────────────│   │
    │  │  • id: "doc_it_act_2000_section_43a_chunk_1"                       │   │
    │  │  • embedding: [0.123, -0.456, 0.789, ...] (768-dim vector)         │   │
    │  │  • metadata: {                                                     │   │
    │  │      documentId: "it_act_2000",                                    │   │
    │  │      actName: "Information Technology Act, 2000",                  │   │
    │  │      section: "43A",                                               │   │
    │  │      title: "Compensation for failure to protect data",            │   │
    │  │      content: "The body corporate shall be liable...",             │   │
    │  │      sourcePage: 45,                                               │   │
    │  │      chunk: 1,                                                     │   │
    │  │      totalChunks: 3,                                               │   │
    │  │      keywords: ["data protection", "compensation", "body corp"],   │   │
    │  │      confidence: 0.95                                              │   │
    │  │    }                                                               │   │
    │  └─────────────────────────────────────────────────────────────────────┘   │
    │                                                                             │
    │  ┌─────────────────────────────────────────────────────────────────────┐   │
    │  │  Document 2                                                         │   │
    │  │  ───────────────────────────────────────────────────────────────────│   │
    │  │  • id: "doc_dpdp_act_2023_section_16_chunk_1"                      │   │
    │  │  • embedding: [0.456, -0.123, 0.234, ...]                         │   │
    │  │  • metadata: {                                                     │   │
    │  │      documentId: "dpdp_act_2023",                                  │   │
    │  │      actName: "Digital Personal Data Protection Act, 2023",        │   │
    │  │      section: "16",                                                │   │
    │  │      title: "Data Fiduciary Obligations",                          │   │
    │  │      content: "Every Data Fiduciary shall...",                     │   │
    │  │      sourcePage: 12,                                               │   │
    │  │      chunk: 1,                                                     │   │
    │  │      totalChunks: 5                                                │   │
    │  │    }                                                               │   │
    │  └─────────────────────────────────────────────────────────────────────┘   │
    │                                                                             │
    │  ┌─────────────────────────────────────────────────────────────────────┐   │
    │  │  Document N (294+ documents total)                                  │   │
    │  │  ───────────────────────────────────────────────────────────────────│   │
    │  │  • ...                                                             │   │
    │  │  • ...                                                             │   │
    │  └─────────────────────────────────────────────────────────────────────┘   │
    └─────────────────────────────────────────────────────────────────────────────┘
```

### 5.2 ChromaDB Operations

| Operation | Method | Description |
|-----------|--------|-------------|
| **Create Collection** | `client.create_collection()` | Create `cyberlaw` collection |
| **Add Documents** | `collection.add()` | Insert vectors with metadata |
| **Query** | `collection.query()` | Similarity search |
| **Delete** | `collection.delete()` | Remove documents |
| **Get** | `collection.get()` | Retrieve by ID |

---

## 6. QUERY PHASE

### 6.1 Query Processing Pipeline

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                           QUERY PROCESSING PIPELINE                               │
└─────────────────────────────────────────────────────────────────────────────────────┘

    ┌──────────────┐
    │  User Query  │
    │  "What are   │
    │  the penalties│
    │  for identity │
    │  theft under  │
    │  the IT Act?" │
    └──────┬───────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  1. Query Preprocessing                                                    │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Normalize query text                                                    │
    │  • Remove stop words                                                       │
    │  • Identify legal entities (Acts, Sections)                                │
    │  • Extract keywords                                                        │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  2. Query Embedding                                                        │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  POST /api/embeddings                                                       │
    │  {                                                                         │
    │    "model": "nomic-embed-text",                                            │
    │    "input": "penalties identity theft IT Act"                              │
    │  }                                                                         │
    │  Response: embedding vector [0.234, -0.567, 0.890, ...]                   │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  3. Similarity Search - ChromaDB                                           │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  collection.query(                                                         │
    │    query_embeddings=[embedding_vector],                                    │
    │    n_results=5,                                                            │
    │    where={ "actName": "IT Act" }  // Filter by Act                        │
    │  )                                                                         │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  4. Retrieval Results                                                      │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  ┌───────┬─────────────────────────────────────────────────────────────┐  │
    │  │ Score │ Content                                                   │  │
    │  ├───────┼─────────────────────────────────────────────────────────────┤  │
    │  │ 0.95  │ Section 66: Computer-related offences...                   │  │
    │  │ 0.89  │ Section 66D: Punishment for identity theft...              │  │
    │  │ 0.82  │ Section 66C: Punishment for identity theft...              │  │
    │  │ 0.76  │ Section 43: Penalty for damage to computer...              │  │
    │  │ 0.71  │ Section 70: Protected system...                           │  │
    │  └───────┴─────────────────────────────────────────────────────────────┘  │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  5. Context Building                                                       │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  Format retrieved documents:                                               │
    │  ┌─────────────────────────────────────────────────────────────────────┐  │
    │  │  Context:                                                         │  │
    │  │  [1] IT Act, Section 66: "Whoever, dishonestly or fraudulently,  │  │
    │  │  does any act referred to in section 43, shall be punishable..."  │  │
    │  │  [2] IT Act, Section 66D: "Whoever, by means of any communication │  │
    │  │  device or computer resource cheats by personation..."            │  │
    │  └─────────────────────────────────────────────────────────────────────┘  │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  6. Prompt Construction                                                    │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  ┌─────────────────────────────────────────────────────────────────────┐  │
    │  │  System Prompt:                                                    │  │
    │  │  "You are a legal AI assistant specializing in Indian cyber law.  │  │
    │  │  Provide accurate answers based on the given legal context.       │  │
    │  │  Cite your sources using the provided legal references."          │  │
    │  │                                                                    │  │
    │  │  Context:                                                          │  │
    │  │  [Retrieved documents with citations]                             │  │
    │  │                                                                    │  │
    │  │  Question:                                                         │  │
    │  │  "What are the penalties for identity theft under the IT Act?"    │  │
    │  └─────────────────────────────────────────────────────────────────────┘  │
    └─────────────────────────────────────────────────────────────────────────────┘
```

---

## 7. OLLAMA ANSWER GENERATION

### 7.1 Ollama Integration

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                           OLLAMA INTEGRATION                                      │
└─────────────────────────────────────────────────────────────────────────────────────┘

    ┌──────────────┐
    │  Context +   │
    │  Question    │
    └──────┬───────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  1. Ollama API Request                                                      │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  POST /api/generate                                                         │
    │  {                                                                         │
    │    "model": "llama3.2",                                                     │
    │    "prompt": "[System prompt + Context + Question]",                        │
    │    "stream": false,                                                         │
    │    "options": {                                                             │
    │      "temperature": 0.3,      // Low for factual accuracy                  │
    │      "top_p": 0.9,                                                          │
    │      "max_tokens": 2048                                                     │
    │    }                                                                        │
    │  }                                                                         │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  2. Response Generation                                                     │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  {                                                                         │
    │    "response": "Under the Information Technology Act, 2000:                 │
    │                                                                             │
    │    **Applicable Act:** Information Technology Act, 2000                     │
    │                                                                             │
    │    **Applicable Section:** Section 66D                                      │
    │                                                                             │
    │    **Explanation:** Section 66D specifically deals with...                 │
    │                                                                             │
    │    **Legal Excerpt:** 'Whoever, by means of any communication...'          │
    │                                                                             │
    │    **Source Document:** IT Act, 2000 - Section 66D",                       │
    │    "done": true                                                             │
    │  }                                                                         │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  3. Response Processing                                                     │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Parse LLM output                                                         │
    │  • Extract citations from response                                          │
    │  • Format as Markdown                                                       │
    │  • Add disclaimer                                                           │
    │  • Calculate confidence score                                               │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  4. Final Response                                                         │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  {                                                                         │
    │    "message": {                                                            │
    │      "content": "Under the Information Technology Act, 2000...",          │
    │      "role": "assistant"                                                   │
    │    },                                                                      │
    │    "citations": [                                                          │
    │      {                                                                     │
    │        "actName": "Information Technology Act, 2000",                      │
    │        "section": "66D",                                                   │
    │        "title": "Punishment for identity theft",                          │
    │        "content": "Whoever, by means of any communication device...",      │
    │        "confidenceScore": 0.95                                             │
    │      }                                                                     │
    │    ],                                                                      │
    │    "confidenceScore": 0.87,                                                │
    │    "disclaimer": "Educational information only..."                         │
    │  }                                                                         │
    └─────────────────────────────────────────────────────────────────────────────┘
```

### 7.2 Prompt Engineering

```javascript
// System Prompt
const SYSTEM_PROMPT = `
You are LexShield AI, a legal assistant specializing in Indian Cyber Law.
Your responses must:
1. Be accurate and based only on the provided legal context
2. Cite the specific Act, Section, and Rule
3. Include the relevant legal excerpt
4. Be educational, not legal advice
5. Maintain a professional tone

Format your response as:
**Applicable Act:** [Act Name]
**Applicable Section:** [Section Number]
**Explanation:** [Clear explanation]
**Legal Excerpt:** [Quoted text from the Act]
**Source Document:** [Full citation]
`;

// User Prompt Template
const USER_PROMPT_TEMPLATE = `
Context:
{context}

Question:
{question}

Provide a comprehensive legal answer based on the context above.
`;
```

---

## 8. CROSS-REFERENCING & CITATIONS

### 8.1 Citation Format

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                           CITATION FORMAT                                          │
└─────────────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Format: {Act Name} · {Section Number} · {Title} · {Excerpt}              │
    │  ───────────────────────────────────────────────────────────────────────────│
    │                                                                             │
    │  Example:                                                                   │
    │  ┌─────────────────────────────────────────────────────────────────────┐   │
    │  │  Information Technology Act, 2000 · Section 66D ·                  │   │
    │  │  Punishment for identity theft ·                                   │   │
    │  │  "Whoever, by means of any communication device or computer        │   │
    │  │  resource cheats by personation..."                                │   │
    │  └─────────────────────────────────────────────────────────────────────┘   │
    └─────────────────────────────────────────────────────────────────────────────┘
```

### 8.2 Citation Extraction

```javascript
// Extract citations from retrieved documents
function extractCitations(retrievedDocs) {
    return retrievedDocs.map(doc => ({
        actName: doc.metadata.actName,
        section: doc.metadata.section,
        title: doc.metadata.title,
        content: doc.metadata.content,
        confidenceScore: doc.score
    }));
}

// Add citations to response
function buildResponseWithCitations(llmOutput, citations) {
    return {
        content: llmOutput.response,
        citations: citations,
        confidenceScore: calculateAverageConfidence(citations),
        disclaimer: "Educational information only..."
    };
}
```

---

## 9. PERFORMANCE OPTIMIZATION

### 9.1 Optimization Strategies

| Area | Strategy | Benefit |
|------|----------|---------|
| **Chunking** | Optimal chunk size (512-1024 tokens) | Better retrieval accuracy |
| **Embedding** | Batch processing | Faster ingestion |
| **Search** | Top-k retrieval with filtering | Relevant results only |
| **Caching** | Cache common queries | Reduced latency |
| **Parallel** | Concurrent API calls | Faster response time |

### 9.2 Performance Metrics

| Metric | Target | Current |
|--------|--------|---------|
| **Query Latency** | < 3s | ~2.5s |
| **Chunking Speed** | 100 docs/min | ~85 docs/min |
| **Embedding Generation** | 50 chunks/sec | ~42 chunks/sec |
| **Search Response** | < 500ms | ~350ms |
| **LLM Generation** | < 2s | ~1.8s |

---

## 10. ERROR HANDLING

### 10.1 Common Errors & Solutions

| Error | Cause | Solution |
|-------|-------|----------|
| **ChromaDB Connection Failed** | ChromaDB not running | Start ChromaDB: `python start_chroma.py` |
| **Ollama Not Responding** | Ollama not running | Start Ollama: `ollama serve` |
| **Embedding Generation Failed** | Model not loaded | Pull model: `ollama pull nomic-embed-text` |
| **Empty Search Results** | No relevant documents | Check knowledge base content |
| **LLM Response Timeout** | Slow generation | Reduce max_tokens or use streaming |

### 10.2 Fallback Strategies

```javascript
// Fallback strategy if retrieval fails
async function getAnswerWithFallback(query) {
    try {
        // 1. Try semantic search
        const docs = await retrieveSemantic(query);
        if (docs.length > 0) {
            return await generateAnswer(query, docs);
        }
        
        // 2. Try keyword search
        const keywordDocs = await searchByKeyword(query);
        if (keywordDocs.length > 0) {
            return await generateAnswer(query, keywordDocs);
        }
        
        // 3. Return fallback message
        return {
            content: "I could not find specific information about this in my knowledge base. Please try rephrasing your question or consult a legal professional.",
            citations: [],
            confidenceScore: 0
        };
    } catch (error) {
        // 4. Handle errors gracefully
        logger.error("RAG Pipeline Error:", error);
        return {
            content: "I encountered an error processing your request. Please try again later.",
            citations: [],
            confidenceScore: 0
        };
    }
}
```

---

## 11. KNOWLEDGE BASE STATISTICS

### 11.1 Current Status

| Metric | Value |
|--------|-------|
| **Total Documents** | 294 |
| **Indexed Documents** | 294 |
| **ChromaDB Vectors** | 294 |
| **Enriched Fields** | 11 |
| **Acts Covered** | 8+ |
| **Categories** | Legal Acts, Rules, Guidelines, Notifications |

### 11.2 Document Distribution

| Document Type | Count |
|---------------|-------|
| Acts | 2 |
| Rules | 6 |
| Guidelines | 3 |
| Notifications | 2 |
| Frameworks | 2 |
| College Notes | 15 |

---

## 12. DEPLOYMENT

### 12.1 Required Services

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                           SERVICE DEPLOYMENT                                      │
└─────────────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Service: MongoDB                                                          │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Status: ✅ Running                                                      │
    │  • Port: 27017                                                            │
    │  • Command: mongod --dbpath /data/db                                       │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Service: ChromaDB (Flask)                                                 │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Status: ✅ Running                                                      │
    │  • Port: 8001                                                             │
    │  • Command: python start_chroma.py                                         │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Service: Ollama                                                           │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Status: ✅ Running                                                      │
    │  • Port: 11434                                                            │
    │  • Command: ollama serve                                                   │
    │  • Models: llama3.2, nomic-embed-text                                      │
    └─────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Service: Node.js Server                                                   │
    │  ───────────────────────────────────────────────────────────────────────────│
    │  • Status: ✅ Running                                                      │
    │  • Port: 5000                                                             │
    │  • Command: npm run dev                                                    │
    └─────────────────────────────────────────────────────────────────────────────┘
```

### 12.2 Startup Sequence

```bash
# 1. Start MongoDB
mongod --dbpath /data/db

# 2. Start ChromaDB
python start_chroma.py

# 3. Start Ollama
ollama serve

# 4. Start Node.js Server
npm run dev

# 5. Ingest Knowledge Base (if needed)
npm run ingest
```

---

## 13. RAG PIPELINE EXAMPLES

### 13.1 Example Query Flow

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                           EXAMPLE: "What is a data breach?"                       │
└─────────────────────────────────────────────────────────────────────────────────────┘

    ┌──────────────┐
    │  User Query  │
    │  "What is a  │
    │  data breach │
    │  under the   │
    │  DPDP Act?"  │
    └──────┬───────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Query Embedding                                                           │
    │  [0.123, -0.456, 0.789, ...]                                              │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  ChromaDB Search Results (Top 5)                                           │
    │  ┌─────────────────────────────────────────────────────────────────────┐  │
    │  │  Score: 0.92 | DPDP Act, Section 2(e) - Definition of personal     │  │
    │  │            data breach                                             │  │
    │  │  Score: 0.87 | DPDP Act, Section 8 - Data Fiduciary obligations    │  │
    │  │  Score: 0.78 | IT Act, Section 43A - Compensation for failure      │  │
    │  │  Score: 0.72 | CERT-In Guidelines - Breach notification            │  │
    │  │  Score: 0.65 | DPDP Act, Section 12 - Penalties                   │  │
    │  └─────────────────────────────────────────────────────────────────────┘  │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  Context Building                                                         │
    │  ┌─────────────────────────────────────────────────────────────────────┐  │
    │  │  [1] DPDP Act, Section 2(e): "data breach" means...                │  │
    │  │  [2] DPDP Act, Section 8(1): Every Data Fiduciary shall...         │  │
    │  │  [3] IT Act, Section 43A: A body corporate shall be liable...      │  │
    │  └─────────────────────────────────────────────────────────────────────┘  │
    └─────────────────────────────────────────────────────────────────────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │  LLM Generation                                                           │
    │  ┌─────────────────────────────────────────────────────────────────────┐  │
    │  │  **Applicable Act:** Digital Personal Data Protection Act, 2023    │  │
    │  │  **Applicable Section:** Section 2(e)                              │  │
    │  │  **Explanation:** A data breach is defined as...                    │  │
    │  │  **Legal Excerpt:** "data breach" means...                         │  │
    │  │  **Source Document:** DPDP Act, 2023 - Section 2(e)                │  │
    │  └─────────────────────────────────────────────────────────────────────┘  │
    └─────────────────────────────────────────────────────────────────────────────┘
```

---

## 14. FUTURE IMPROVEMENTS

| Feature | Priority | Description |
|---------|----------|-------------|
| **Hybrid Search** | High | Combine semantic + keyword search |
| **Reranking** | Medium | Improve relevance of retrieved documents |
| **Streaming Responses** | Medium | Real-time answer streaming |
| **Multi-language Support** | Low | Support Hindi and other languages |
| **Document Upload API** | High | Enable PDF/JSON upload via API |
| **Citation Chunking** | Medium | Extract citations as separate chunks |
| **Feedback Loop** | Medium | Learn from user feedback |
| **Model Fine-tuning** | Low | Fine-tune on legal domain data |

---

This document provides a comprehensive overview of the RAG pipeline in LexShield AI, covering the entire flow from document ingestion to answer generation with citations.