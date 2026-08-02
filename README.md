# LexShield AI

[![Version](https://img.shields.io/badge/version-2.0.0-blue.svg)](https://github.com/yourusername/lexshield-ai)
[![Node.js](https://img.shields.io/badge/Node.js-18.x-green.svg)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.18.x-lightgrey.svg)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-6.x-brightgreen.svg)](https://www.mongodb.com/)
[![ChromaDB](https://img.shields.io/badge/ChromaDB-1.5.x-orange.svg)](https://www.trychroma.com/)
[![Ollama](https://img.shields.io/badge/Ollama-Latest-purple.svg)](https://ollama.ai/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES2021-yellow.svg)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![License](https://img.shields.io/badge/License-Proprietary-red.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Linux%20%7C%20macOS%20%7C%20Windows-lightgrey.svg)](https://github.com/yourusername/lexshield-ai)
[![Stars](https://img.shields.io/github/stars/hatimdaginawala/LexShield-AI?style=social)](https://github.com/hatimdaginawala/LexShield-AI)
[![Last Updated](https://img.shields.io/github/last-commit/hatimdaginawala/LexShield-AI)](https://github.com/hatimdaginawala/LexShield-AI)
[![Documentation](https://img.shields.io/badge/Documentation-Complete-success.svg)](README.md)

---

## Built With

[![Node.js](https://img.shields.io/badge/Node.js-18.x-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express-4.18.x-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-6.x-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Mongoose](https://img.shields.io/badge/Mongoose-7.x-880000?logo=mongoose&logoColor=white)](https://mongoosejs.com/)
[![ChromaDB](https://img.shields.io/badge/ChromaDB-1.5.x-00BFFF?logo=chromadb&logoColor=white)](https://www.trychroma.com/)
[![Ollama](https://img.shields.io/badge/Ollama-Latest-000000?logo=ollama&logoColor=white)](https://ollama.ai/)
[![Llama 3.2](https://img.shields.io/badge/Llama-3.2-FF6B00?logo=meta&logoColor=white)](https://ollama.ai/library/llama3.2)
[![nomic-embed-text](https://img.shields.io/badge/nomic--embed--text-Latest-FF6B6B)](https://ollama.ai/library/nomic-embed-text)
[![RAG](https://img.shields.io/badge/RAG-Enabled-4CAF50)](https://en.wikipedia.org/wiki/Retrieval-augmented_generation)
[![JWT](https://img.shields.io/badge/JWT-Authentication-000000?logo=jsonwebtokens&logoColor=white)](https://jwt.io/)
[![bcrypt](https://img.shields.io/badge/bcrypt-Password%20Hashing-FF69B4)](https://www.npmjs.com/package/bcrypt)
[![Helmet](https://img.shields.io/badge/Helmet-Security-FF4500?logo=helmet&logoColor=white)](https://helmetjs.github.io/)
[![REST API](https://img.shields.io/badge/REST-API-008000)](https://restfulapi.net/)
[![MVC](https://img.shields.io/badge/MVC-Architecture-007ACC)](https://en.wikipedia.org/wiki/Model%E2%80%93view%E2%80%93controller)
[![Winston](https://img.shields.io/badge/Winston-Logging-77AADD)](https://github.com/winstonjs/winston)
[![Axios](https://img.shields.io/badge/Axios-HTTP%20Client-5A29E4?logo=axios&logoColor=white)](https://axios-http.com/)
[![PDF Parse](https://img.shields.io/badge/PDF-Parse-FF0000?logo=adobeacrobatreader&logoColor=white)](https://www.npmjs.com/package/pdf-parse)
[![Git](https://img.shields.io/badge/Git-Version%20Control-F05032?logo=git&logoColor=white)](https://git-scm.com/)

---

## Table of Contents

- [Overview](#overview)
- [Highlights](#highlights)
- [Project Goals](#project-goals)
- [Features](#features)
- [Screenshots](#screenshots)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Database Setup](#database-setup)
- [Knowledge Base](#knowledge-base)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Security](#security)
- [Performance](#performance)
- [Testing](#testing)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)
- [Support](#support)

---

## Overview

**LexShield AI** is a production-ready, AI-powered legal assistant specializing in Indian Cyber Laws. The system leverages **Retrieval-Augmented Generation (RAG)** to ensure every answer is grounded in official legal documents, eliminating AI hallucinations and delivering accurate, verifiable, and citable legal information.

The platform functions as a sophisticated legal research assistant, enabling users to pose natural language questions and receive structured responses complete with citations, explanations, and references to relevant legal provisions.

**Key Capabilities:**
- Ask legal questions in natural language
- Retrieve answers from official legal documents only
- Get structured responses with citations and confidence scores
- Generate compliance checklists for various organization types
- Generate policies with automatic legal citations
- Perform semantic search across legal documents
- Manage conversations with context memory

---

## Highlights

| Category | Features |
|----------|----------|
| **AI Features** | AI-powered Cyber Law Assistant, Retrieval-Augmented Generation (RAG), Semantic Search, Hallucination-Free Answers, Confidence Scoring |
| **Legal Research** | Legal Research, Section-wise Citations, Official Legal References, Case Law Lookup, Document Search |
| **Compliance** | Compliance Checklist Generator, 10+ Organization Types, Progress Tracking, Export Functionality |
| **Policy Generation** | Organization Policy Generator, 12+ Policy Types, Version Control, Markdown/JSON Export |
| **Knowledge Base** | Knowledge Base Enrichment, Automatic Keyword Generation, Relationship Discovery, Metadata Generation |
| **Administration** | Admin Dashboard, Document Management, User Management, System Statistics, Usage Analytics |
| **Authentication** | Role-Based Authentication, JWT, Password Hashing, User Profiles, Email Verification |
| **Chat** | Conversation Memory, Chat History, Chat Search, Export Chats, Pin/Archive Chats |
| **Developer** | Production-ready REST APIs, MVC Architecture, Comprehensive Logging, Rate Limiting, Health Checks |

---

## Project Goals

### Why LexShield AI Exists

The Indian legal system is complex, with numerous Acts, Rules, Regulations, and Guidelines governing cyber activities. Legal professionals, students, businesses, and individuals often struggle to find accurate, up-to-date legal information quickly. Traditional search methods are time-consuming and often yield irrelevant results.

LexShield AI addresses this by providing an intelligent, AI-powered assistant that can instantly retrieve and explain legal provisions with authoritative citations.

### The Problem It Solves

1. **Information Overload**: Thousands of legal documents with complex language
2. **Hallucination Risk**: Generic AI models fabricate legal information
3. **Time Constraints**: Manual legal research is slow and inefficient
4. **Complexity**: Legal language is difficult for non-lawyers to understand
5. **Citation Requirements**: Legal responses require verifiable sources

### Why RAG is Used

Retrieval-Augmented Generation (RAG) combines information retrieval with text generation. Instead of relying on the AI's internal knowledge (which can be outdated or hallucinated), RAG:

1. **Retrieves** relevant legal documents from a vector database
2. **Augments** the AI prompt with the retrieved context
3. **Generates** an answer based solely on the provided context

This ensures answers are always based on actual legal documents.

### Why Hallucinations Are Avoided

Generic AI models often "hallucinate" — generating plausible-sounding but factually incorrect information. In the legal domain, hallucinations can have serious consequences. LexShield AI prevents hallucinations by:

1. Only answering from retrieved documents
2. Providing citations for every claim
3. Including confidence scores
4. Stating when information is not available

### Why ChromaDB is Used Instead of MongoDB for Vector Storage

| Feature | MongoDB | ChromaDB |
|---------|---------|----------|
| **Purpose** | Document database | Vector database |
| **Search** | Text-based | Semantic similarity |
| **Speed** | Slower for semantic search | Optimized for vector search |
| **Scalability** | Limited for embeddings | Scales with vector size |
| **Metadata** | Rich document support | Metadata + vectors |
| **Integration** | Mongoose ODM | Native vector operations |

ChromaDB is purpose-built for storing and searching vector embeddings, making it the ideal choice for RAG applications where semantic similarity search is critical.

---

## Features

### AI Features

| Feature | Description |
|---------|-------------|
| **AI Chatbot** | Natural language legal assistant with context awareness |
| **Context-Aware Conversations** | Maintains conversation context for follow-up questions |
| **Conversation Memory** | Remembers previous interactions |
| **Follow-up Support** | Handles multi-turn conversations |
| **Hallucination-Free** | Answers only from retrieved documents |
| **Confidence Scoring** | Provides confidence scores for every answer |

### Legal Research

| Feature | Description |
|---------|-------------|
| **Semantic Search** | AI-powered relevance ranking |
| **Section-Based Search** | Search by section number |
| **Act-Based Search** | Filter by specific Acts |
| **Keyword Search** | Search by legal keywords |
| **Topic Search** | Browse by legal topics |
| **Case Name Search** | Find cases by name |
| **Citation Search** | Search by legal citations |
| **Original Text View** | View complete legal text |
| **AI Explanations** | Simplified explanations of complex legal provisions |

### Compliance

| Feature | Description |
|---------|-------------|
| **Compliance Checklist Generator** | Generate checklists for organizations |
| **Multiple Organization Types** | 10+ types including companies, hospitals, startups |
| **Customizable Items** | Add custom compliance items |
| **Progress Tracking** | Track completion status |
| **Export Functionality** | Export as JSON or Markdown |

### Policy Generation

| Feature | Description |
|---------|-------------|
| **Organization Policy Generator** | Generate policies with legal citations |
| **Multiple Policy Types** | 12+ types including cybersecurity, data protection |
| **Custom Sections** | Add custom policy sections |
| **Version Control** | Track policy versions |
| **Export Functionality** | Export as Markdown or JSON |

### Knowledge Base

| Feature | Description |
|---------|-------------|
| **Knowledge Base Enrichment** | 11 enrichment modules |
| **Automatic Keyword Generation** | Generate intelligent keywords |
| **Search Term Generation** | Generate semantic search phrases |
| **Relationship Discovery** | Automatically discover related sections |
| **Compliance Mapping** | Map sections to compliance controls |
| **Security Controls** | Identify applicable security controls |
| **Industry Detection** | Determine applicable industries |
| **Severity Scoring** | Generate severity and priority levels |
| **Example Generation** | Generate real-world examples |
| **Question Generation** | Generate user questions |
| **Metadata Generation** | Generate comprehensive metadata |

### Administration

| Feature | Description |
|---------|-------------|
| **Admin Dashboard** | Full admin control panel |
| **Document Management** | Upload, delete, and manage documents |
| **User Management** | Manage users and roles |
| **System Statistics** | View system usage and performance |
| **Usage Analytics** | Track AI usage and performance |
| **Audit Logging** | Comprehensive audit trail |

### Authentication

| Feature | Description |
|---------|-------------|
| **JWT Authentication** | Secure token-based authentication |
| **Role-Based Authorization** | Admin, User, Moderator roles |
| **Password Hashing** | Secure password storage with bcrypt |
| **User Profiles** | Complete user profile management |
| **Email Verification** | Verify user email addresses |
| **Password Reset** | Secure password reset flow |

### Chat & Collaboration

| Feature | Description |
|---------|-------------|
| **Chat History** | Save and retrieve conversations |
| **Chat Search** | Search past conversations |
| **Export Chats** | Export as Markdown |
| **Pin/Archive** | Organize important conversations |
| **Bookmarks** | Bookmark important answers and sections |

### Developer Features

| Feature | Description |
|---------|-------------|
| **Production-ready REST APIs** | Full API documentation |
| **MVC Architecture** | Clean separation of concerns |
| **Comprehensive Logging** | Winston + Morgan logging |
| **Rate Limiting** | Prevent abuse with configurable limits |
| **Health Checks** | Service health monitoring |
| **Error Handling** | Centralized error handling |

---

## Screenshots

### Dashboard

```
┌─────────────────────────────────────────────────────────────┐
│  [Dashboard]  [Chat]  [Research]  [Compliance]  [Admin]   │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  Statistics                                             │ │
│  │  ┌───────────┐ ┌───────────┐ ┌───────────┐            │ │
│  │  │ Documents │ │ Questions │ │ Users     │            │ │
│  │  │   294     │ │   1,247   │ │    156    │            │ │
│  │  └───────────┘ └───────────┘ └───────────┘            │ │
│  └─────────────────────────────────────────────────────────┘ │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  Recent Activity                                        │ │
│  │  • User asked about Section 6 (2 min ago)              │ │
│  │  • Admin uploaded DPDP Act (15 min ago)                │ │
│  └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Chat Interface

```
┌─────────────────────────────────────────────────────────────┐
│  [← Back]  Chat: DPDP Act Research         [Export] [Pin] │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  👤 What are the requirements for valid consent under  │ │
│  │     the DPDP Act?                                      │ │
│  │                                                         │ │
│  │  🤖 Applicable Act: Digital Personal Data Protection   │ │
│  │     Act, 2023                                          │ │
│  │     Applicable Section: 6                              │ │
│  │                                                         │ │
│  │     Explanation: Valid consent must be free, specific, │ │
│  │     informed, unconditional, and unambiguous.          │ │
│  │                                                         │ │
│  │     Confidence Score: 0.85                             │ │
│  │     Source: DPDP Act, 2023, Section 6                  │ │
│  └─────────────────────────────────────────────────────────┘ │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  [Type your question...]                          [Send] │ │
│  └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Legal Research

```
┌─────────────────────────────────────────────────────────────┐
│  [Search] [Advanced] [Filters]                              │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  🔍 Search: consent data protection                   │ │
│  │  [Act: DPDP Act] [Section: 6] [Type: All]              │ │
│  │                                                         │ │
│  │  Results: 12 documents found                           │ │
│  │                                                         │ │
│  │  ┌─────────────────────────────────────────────────────┐ │ │
│  │  │ 1. DPDP Act, Section 6 - Consent                  │ │ │
│  │  │    Relevance: 0.95                                │ │ │
│  │  │    "The consent given by the Data Principal..."   │ │ │
│  │  └─────────────────────────────────────────────────────┘ │ │
│  │  ┌─────────────────────────────────────────────────────┐ │ │
│  │  │ 2. DPDP Act, Section 5 - Notice                   │ │ │
│  │  │    Relevance: 0.87                                │ │ │
│  │  │    "Every request made to a Data Principal..."    │ │ │
│  │  └─────────────────────────────────────────────────────┘ │ │
│  └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Compliance Generator

```
┌─────────────────────────────────────────────────────────────┐
│  [New Checklist] [Load] [Export]                            │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  Organization Type: Startup                            │ │
│  │  Organization Name: Tech Solutions Pvt Ltd             │ │
│  │  Industry: Legal Technology                            │ │
│  │  Employee Count: 15                                    │ │
│  │  [Generate Checklist]                                  │ │
│  │                                                         │ │
│  │  ┌─────────────────────────────────────────────────────┐ │ │
│  │  │ ☑ Data Protection Policy (High)                   │ │ │
│  │  │ ☐ Consent Management System (High)                │ │ │
│  │  │ ☐ Incident Response Plan (Critical)               │ │ │
│  │  │ ☐ Employee Training (Medium)                      │ │ │
│  │  │ ☐ Security Audit (High)                           │ │ │
│  │  └─────────────────────────────────────────────────────┘ │ │
│  │  Progress: 25% (1/4 completed)                        │ │
│  └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Admin Dashboard

```
┌─────────────────────────────────────────────────────────────┐
│  [Dashboard] [Documents] [Users] [Settings] [Logs]         │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  System Statistics                                     │ │
│  │  ┌───────────┐ ┌───────────┐ ┌───────────┐            │ │
│  │  │ Documents │ │ Users     │ │ Chats     │            │ │
│  │  │   294     │ │    156    │ │   3,421   │            │ │
│  │  └───────────┘ └───────────┘ └───────────┘            │ │
│  │  ┌───────────┐ ┌───────────┐ ┌───────────┐            │ │
│  │  │ Questions │ │ Compliance│ │ Policies  │            │ │
│  │  │   1,247   │ │     89    │ │    156    │            │ │
│  │  └───────────┘ └───────────┘ └───────────┘            │ │
│  └─────────────────────────────────────────────────────────┘ │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  Document Management                                    │ │
│  │  [Upload New] [Rebuild Index]                          │ │
│  │  ┌─────────────────────────────────────────────────────┐ │ │
│  │  │ DPDP Act, 2023     │ Act      │ 45 sections │      │ │
│  │  │ IT Act, 2000       │ Act      │ 90 sections │      │ │
│  │  │ CERT-In Directions │ Guideline│ 15 sections │      │ │
│  │  └─────────────────────────────────────────────────────┘ │ │
│  └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Knowledge Base Management

```
┌─────────────────────────────────────────────────────────────┐
│  [Enrich] [Validate] [Clean] [Build]                       │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  Knowledge Base Status                                  │ │
│  │  ┌─────────────────────────────────────────────────────┐ │ │
│  │  │ Total Documents: 294                               │ │ │
│  │  │ Enriched: Yes                                     │ │ │
│  │  │ Validated: Yes                                    │ │ │
│  │  │ Vector Count: 294                                 │ │ │
│  │  │ Enrichment Date: 2026-08-03 00:35:01             │ │ │
│  │  └─────────────────────────────────────────────────────┘ │ │
│  │                                                         │ │
│  │  Enrichment Status                                      │ │
│  │  ┌─────────────────────────────────────────────────────┐ │ │
│  │  │ ✅ Keywords        ✅ Search Terms                  │ │ │
│  │  │ ✅ Relationships   ✅ Compliance                    │ │ │
│  │  │ ✅ Security        ✅ Industries                    │ │ │
│  │  │ ✅ Severity        ✅ Examples                      │ │ │
│  │  │ ✅ Questions       ✅ Embedding Text                │ │ │
│  │  │ ✅ Metadata        ✅ Validation                    │ │ │
│  │  └─────────────────────────────────────────────────────┘ │ │
│  └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

---

## Technology Stack

### Frontend

| Technology | Purpose |
|------------|---------|
| HTML5 | Semantic markup |
| CSS3 | Styling and layout |
| JavaScript | Client-side interactivity |

### Backend

| Technology | Purpose |
|------------|---------|
| Node.js | Runtime environment |
| Express.js | REST API framework |
| CommonJS | Module system |

### Database

| Technology | Purpose |
|------------|---------|
| MongoDB | Primary document database |
| Mongoose | MongoDB ODM |
| ChromaDB | Vector database for embeddings |

### Authentication

| Technology | Purpose |
|------------|---------|
| JWT | Token-based authentication |
| bcrypt | Password hashing |

### AI & Machine Learning

| Technology | Purpose |
|------------|---------|
| Ollama | LLM runtime |
| Llama 3.2 | Large Language Model |
| nomic-embed-text | Embedding generation |

### Vector Database

| Technology | Purpose |
|------------|---------|
| ChromaDB | Vector storage and semantic search |
| Flask | ChromaDB HTTP server |

### PDF Processing

| Technology | Purpose |
|------------|---------|
| pdf-parse | PDF text extraction |

### Security

| Technology | Purpose |
|------------|---------|
| Helmet.js | Security headers |
| CORS | Cross-origin resource sharing |
| Express Rate Limit | API rate limiting |
| Express Validator | Input validation |

### Logging & Monitoring

| Technology | Purpose |
|------------|---------|
| Winston | Application logging |
| Morgan | HTTP request logging |

### Development

| Technology | Purpose |
|------------|---------|
| nodemon | Development server reload |
| ESLint | Code linting |
| Prettier | Code formatting |
| Jest | Testing framework |

---

## System Architecture

### Component Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CLIENT (BROWSER)                            │
│                    HTML / CSS / JavaScript                         │
└─────────────────────────────┬───────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     EXPRESS SERVER (NODE.JS)                       │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────────────────┐ │
│  │ Middleware  │  │    Routes    │  │       Controllers         │ │
│  │ ─────────── │  │ ──────────── │  │ ──────────────────────── │ │
│  │ Auth        │  │ API v1       │  │ Auth                     │ │
│  │ Rate Limit  │  │ Documents    │  │ Documents                │ │
│  │ Validation  │  │ Questions    │  │ Questions                │ │
│  │ Error       │  │ Search       │  │ Search                   │ │
│  │ Logging     │  │ Chats        │  │ Chats                    │ │
│  └─────────────┘  │ Compliance   │  │ Compliance               │ │
│                    │ Policies     │  │ Policies                 │ │
│                    └──────────────┘  └──────────────────────────┘ │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────────────────┐ │
│  │  Services   │  │    Models    │  │         Utils            │ │
│  │ ─────────── │  │ ──────────── │  │ ──────────────────────── │ │
│  │ Embedding   │  │ User         │  │ Constants                │ │
│  │ Retrieval   │  │ Document     │  │ API Response             │ │
│  │ Ingestion   │  │ Chat         │  │ Search Utils             │ │
│  │ Ollama      │  │ Compliance   │  │ Text Splitter            │ │
│  │ Document    │  │ Policy       │  │                          │ │
│  └─────────────┘  └──────────────┘  └──────────────────────────┘ │
└─────────────┬──────────────┬──────────────┬───────────────────────┘
              │              │              │
              ▼              ▼              ▼
┌───────────────────┐ ┌──────────────┐ ┌────────────────────────┐
│     MONGODB       │ │   CHROMADB   │ │       OLLAMA           │
│ ───────────────── │ │ ──────────── │ │ ────────────────────── │
│ Users             │ │ Vectors      │ │ Llama 3.2              │
│ Documents         │ │ Metadata     │ │ nomic-embed-text       │
│ Chats             │ │ Index        │ │                        │
│ Compliance        │ │              │ │                        │
│ Policies          │ │              │ │                        │
│ Bookmarks         │ │              │ │                        │
└───────────────────┘ └──────────────┘ └────────────────────────┘
```

### Request Flow

```
User Question
      │
      ▼
┌─────────────────────────────────────┐
│ 1. Express API Receives Request    │
│    - Validates input               │
│    - Authenticates user            │
└─────────────────────────────────────┘
      │
      ▼
┌─────────────────────────────────────┐
│ 2. Generate Query Embedding        │
│    - Ollama (nomic-embed-text)     │
│    - Convert question to vector    │
└─────────────────────────────────────┘
      │
      ▼
┌─────────────────────────────────────┐
│ 3. ChromaDB Semantic Search        │
│    - Find similar document vectors │
│    - Return top K results          │
└─────────────────────────────────────┘
      │
      ▼
┌─────────────────────────────────────┐
│ 4. Retrieve Context                │
│    - Fetch full documents from DB  │
│    - Format for prompt             │
└─────────────────────────────────────┘
      │
      ▼
┌─────────────────────────────────────┐
│ 5. Build Prompt                    │
│    - System instruction            │
│    - Retrieved context             │
│    - User question                 │
└─────────────────────────────────────┘
      │
      ▼
┌─────────────────────────────────────┐
│ 6. Ollama Generation               │
│    - Llama 3.2 processes prompt    │
│    - Generates structured answer   │
└─────────────────────────────────────┘
      │
      ▼
┌─────────────────────────────────────┐
│ 7. Return Response                 │
│    - Answer with citations         │
│    - Confidence score              │
│    - Source references             │
└─────────────────────────────────────┘
```

### Knowledge Base Pipeline

```
Official PDF Documents
      │
      ▼
┌─────────────────────────────────────┐
│ 1. PDF Extraction                  │
│    - Extract text                  │
│    - Parse structure               │
└─────────────────────────────────────┘
      │
      ▼
┌─────────────────────────────────────┐
│ 2. JSON Structuring                │
│    - Create structured JSON        │
│    - Add metadata                  │
└─────────────────────────────────────┘
      │
      ▼
┌─────────────────────────────────────┐
│ 3. Knowledge Base Enrichment       │
│    - Keywords                      │
│    - Search Terms                  │
│    - Relationships                 │
│    - Compliance                    │
│    - Security Controls             │
│    - Industries                    │
│    - Severity                      │
│    - Examples                      │
│    - Questions                     │
│    - Embedding Text                │
│    - Metadata                      │
└─────────────────────────────────────┘
      │
      ▼
┌─────────────────────────────────────┐
│ 4. Validation                      │
│    - Validate structure            │
│    - Check references              │
│    - Verify fields                 │
└─────────────────────────────────────┘
      │
      ▼
┌─────────────────────────────────────┐
│ 5. Embedding Generation            │
│    - Ollama nomic-embed-text       │
│    - Generate vectors              │
└─────────────────────────────────────┘
      │
      ▼
┌─────────────────────────────────────┐
│ 6. ChromaDB Indexing               │
│    - Store vectors                 │
│    - Index metadata                │
└─────────────────────────────────────┘
      │
      ▼
┌─────────────────────────────────────┐
│ 7. MongoDB Storage                 │
│    - Store documents               │
│    - Track indexing status         │
└─────────────────────────────────────┘
```

---

## Project Structure

```
lexshield-ai/
│
├── backend/
│   ├── config/
│   │   ├── database.js          # MongoDB connection
│   │   ├── env.js               # Environment validation
│   │   └── logger.js            # Winston logging
│   │
│   ├── controllers/
│   │   ├── adminController.js   # Admin operations
│   │   ├── authController.js    # Authentication
│   │   ├── bookmarkController.js # Bookmark management
│   │   ├── caseLawController.js # Case law operations
│   │   ├── chatController.js    # Chat management
│   │   ├── complianceController.js # Compliance generation
│   │   ├── documentController.js # Document management
│   │   ├── policyController.js  # Policy generation
│   │   ├── questionController.js # Question answering
│   │   ├── searchController.js  # Search operations
│   │   └── userController.js    # User management
│   │
│   ├── services/
│   │   ├── adminService.js      # Admin logic
│   │   ├── authService.js       # Authentication logic
│   │   ├── bookmarkService.js   # Bookmark logic
│   │   ├── caseLawService.js    # Case law logic
│   │   ├── chatService.js       # Chat logic
│   │   ├── complianceService.js # Compliance logic
│   │   ├── documentService.js   # Document logic
│   │   ├── embeddingService.js  # Embedding generation
│   │   ├── ingestionService.js  # Document ingestion
│   │   ├── ollamaService.js     # Ollama integration
│   │   ├── policyService.js     # Policy generation
│   │   ├── retrievalService.js  # ChromaDB retrieval
│   │   └── userService.js       # User logic
│   │
│   ├── routes/
│   │   ├── adminRoutes.js       # Admin endpoints
│   │   ├── authRoutes.js        # Auth endpoints
│   │   ├── bookmarkRoutes.js    # Bookmark endpoints
│   │   ├── caseLawRoutes.js     # Case law endpoints
│   │   ├── chatRoutes.js        # Chat endpoints
│   │   ├── complianceRoutes.js  # Compliance endpoints
│   │   ├── documentRoutes.js    # Document endpoints
│   │   ├── policyRoutes.js      # Policy endpoints
│   │   ├── questionRoutes.js    # Question endpoints
│   │   ├── searchRoutes.js      # Search endpoints
│   │   └── userRoutes.js        # User endpoints
│   │
│   ├── models/
│   │   ├── bookmarkModel.js     # Bookmark schema
│   │   ├── caseLawModel.js      # Case law schema
│   │   ├── chatHistoryModel.js  # Chat history schema
│   │   ├── complianceModel.js   # Compliance schema
│   │   ├── documentModel.js     # Document schema
│   │   ├── policyModel.js       # Policy schema
│   │   └── userModel.js         # User schema
│   │
│   ├── middleware/
│   │   ├── auth.js              # JWT authentication
│   │   ├── errorHandler.js      # Error handling
│   │   ├── rateLimiter.js       # Rate limiting
│   │   └── validation.js        # Request validation
│   │
│   ├── utils/
│   │   ├── apiResponse.js       # Standardized responses
│   │   ├── constants.js         # Application constants
│   │   └── searchUtils.js       # Search utilities
│   │
│   ├── knowledgebase/
│   │   ├── raw/
│   │   │   └── cyberLawKnowledgeBase.json
│   │   ├── build/
│   │   │   └── cyberLawKnowledgeBase.enriched.json
│   │   ├── dictionary/
│   │   │   ├── synonyms.json
│   │   │   ├── industryMap.json
│   │   │   ├── offenceCategories.json
│   │   │   ├── securityControls.json
│   │   │   ├── complianceRules.json
│   │   │   └── caseLawMap.json
│   │   ├── temp/                # Intermediate enrichment files
│   │   └── logs/                # Build logs
│   │
│   ├── scripts/
│   │   ├── buildKnowledgeBase.js      # Orchestration
│   │   ├── validateKnowledgeBase.js   # Validation
│   │   ├── enrichKeywords.js          # Keyword generation
│   │   ├── enrichSearchTerms.js       # Search term generation
│   │   ├── enrichRelationships.js     # Relationship discovery
│   │   ├── enrichCompliance.js        # Compliance generation
│   │   ├── enrichSecurityControls.js  # Security controls
│   │   ├── enrichIndustries.js        # Industry detection
│   │   ├── enrichSeverity.js          # Severity scoring
│   │   ├── enrichExamples.js          # Example generation
│   │   ├── enrichQuestions.js         # Question generation
│   │   ├── enrichEmbeddingText.js     # Embedding text
│   │   ├── enrichMetadata.js          # Metadata generation
│   │   ├── mergeKnowledgeBase.js      # Merge enrichments
│   │   ├── ingestKnowledgeBase.js     # Document ingestion
│   │   ├── clearData.js               # Clear all data
│   │   └── seed.js                    # Seed test data
│   │
│   ├── chroma_data/             # ChromaDB persistence
│   ├── documents/               # Legal documents
│   ├── uploads/                 # User uploads
│   ├── logs/                    # Application logs
│   ├── server.js                # Entry point
│   ├── start_chroma.py          # ChromaDB server
│   ├── package.json
│   └── .env
│
├── frontend/                    # Frontend (optional)
│   ├── index.html
│   ├── css/
│   └── js/
│
├── README.md
├── LICENSE
└── .gitignore
```

---

## Prerequisites

### System Requirements

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| CPU | 4 cores | 8+ cores |
| RAM | 16 GB | 32 GB |
| Storage | 50 GB | 100 GB+ |
| GPU | - | NVIDIA 8GB+ VRAM |

### Supported Operating Systems

| OS | Version |
|----|---------|
| Windows | 10/11 (Pro/Enterprise) |
| macOS | 11 (Big Sur) or later |
| Linux | Ubuntu 20.04+, Debian 11+ |

### Required Software

| Software | Version | Purpose |
|----------|---------|---------|
| Node.js | v18.x+ | Runtime environment |
| npm | v9.x+ | Package manager |
| MongoDB | v6.x+ | Primary database |
| Ollama | Latest | LLM runtime |
| Python | v3.8+ | ChromaDB server |
| Git | Latest | Version control |

### Required Ollama Models

```bash
ollama pull llama3.2        # Main LLM (3.8GB)
ollama pull nomic-embed-text # Embedding model (274MB)
```

---

## Installation

### Step 1: Clone the Repository

```bash
git clone https://github.com/yourusername/lexshield-ai.git
cd lexshield-ai
```

### Step 2: Install Backend Dependencies

```bash
cd backend
npm install
```

### Step 3: Install Python Dependencies

```bash
pip install chromadb flask flask-cors
```

### Step 4: Create Required Directories

```bash
# Windows
mkdir documents uploads logs chroma_data
mkdir documents\acts documents\rules documents\case-laws documents\advisories

# Linux/macOS
mkdir -p documents uploads logs chroma_data
mkdir -p documents/acts documents/rules documents/case-laws documents/advisories
```

### Step 5: Install Additional npm Packages

```bash
npm install express mongoose dotenv cors helmet express-rate-limit jsonwebtoken bcrypt multer pdf-parse axios winston compression express-validator uuid morgan
npm install -D nodemon eslint prettier jest supertest
```

---

## Configuration

### Environment Variables

Create a `.env` file in the `backend` directory:

```env
# ============================================
# SERVER CONFIGURATION
# ============================================
PORT=5000
NODE_ENV=development
API_VERSION=v1

# ============================================
# DATABASE CONFIGURATION
# ============================================
MONGODB_URI=mongodb://localhost:27017/cyberlaw-ai
MONGODB_URI_PROD=your_production_mongodb_uri

# ============================================
# JWT AUTHENTICATION
# ============================================
JWT_SECRET=your_super_secret_jwt_key_min_32_chars
JWT_EXPIRE=7d
JWT_REFRESH_SECRET=your_refresh_secret_key
JWT_REFRESH_EXPIRE=30d

# ============================================
# OLLAMA AI CONFIGURATION
# ============================================
OLLAMA_HOST=http://127.0.0.1:11434
OLLAMA_MODEL=llama3.2
OLLAMA_EMBEDDING_MODEL=nomic-embed-text
OLLAMA_TIMEOUT=120000

# ============================================
# CHROMADB VECTOR DATABASE
# ============================================
CHROMA_HOST=http://127.0.0.1:8001
CHROMA_COLLECTION=cyberlaw

# ============================================
# FILE UPLOAD CONFIGURATION
# ============================================
MAX_FILE_SIZE=10485760
UPLOAD_DIR=./uploads
DOCUMENTS_DIR=./documents
ALLOWED_EXTENSIONS=pdf

# ============================================
# SECURITY CONFIGURATION
# ============================================
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX=100
CORS_ORIGIN=http://localhost:3000

# ============================================
# LOGGING CONFIGURATION
# ============================================
LOG_LEVEL=info
LOG_FILE=./logs/app.log

# ============================================
# SYSTEM CONFIGURATION
# ============================================
SYSTEM_NAME=LexShield AI
SYSTEM_VERSION=2.0.0
```

### Environment Variables Reference

| Category | Variable | Description | Default |
|----------|----------|-------------|---------|
| **Server** | `PORT` | Server port | 5000 |
| | `NODE_ENV` | Environment mode | development |
| | `API_VERSION` | API version | v1 |
| **Database** | `MONGODB_URI` | MongoDB connection string | Required |
| | `MONGODB_URI_PROD` | Production MongoDB URI | - |
| **JWT** | `JWT_SECRET` | JWT signing secret | Required |
| | `JWT_EXPIRE` | Token expiry | 7d |
| | `JWT_REFRESH_SECRET` | Refresh token secret | JWT_SECRET |
| | `JWT_REFRESH_EXPIRE` | Refresh token expiry | 30d |
| **Ollama** | `OLLAMA_HOST` | Ollama service URL | http://127.0.0.1:11434 |
| | `OLLAMA_MODEL` | Language model | llama3.2 |
| | `OLLAMA_EMBEDDING_MODEL` | Embedding model | nomic-embed-text |
| | `OLLAMA_TIMEOUT` | Request timeout (ms) | 120000 |
| **ChromaDB** | `CHROMA_HOST` | ChromaDB service URL | http://127.0.0.1:8001 |
| | `CHROMA_COLLECTION` | Collection name | cyberlaw |
| **Uploads** | `MAX_FILE_SIZE` | Max file size (bytes) | 10485760 |
| | `UPLOAD_DIR` | Upload directory | ./uploads |
| | `DOCUMENTS_DIR` | Documents directory | ./documents |
| | `ALLOWED_EXTENSIONS` | Allowed file extensions | pdf |
| **Security** | `BCRYPT_ROUNDS` | Password hashing rounds | 12 |
| | `RATE_LIMIT_WINDOW` | Rate limit window (minutes) | 15 |
| | `RATE_LIMIT_MAX` | Max requests per window | 100 |
| | `CORS_ORIGIN` | Allowed CORS origin | http://localhost:3000 |
| **Logging** | `LOG_LEVEL` | Log level | info |
| | `LOG_FILE` | Log file path | ./logs/app.log |
| **System** | `SYSTEM_NAME` | System name | LexShield AI |
| | `SYSTEM_VERSION` | System version | 2.0.0 |

---

## Database Setup

### Start MongoDB

```bash
# Windows
net start MongoDB

# Linux
sudo systemctl start mongod

# macOS
brew services start mongodb
```

### Create Database and Collections

```bash
# Connect to MongoDB
mongosh

# Create database
use cyberlaw-ai

# Create collections
db.createCollection('users')
db.createCollection('documents')
db.createCollection('chathistories')
db.createCollection('bookmarks')
db.createCollection('caselaws')
db.createCollection('systemlogs')
db.createCollection('compliancechecklists')
db.createCollection('policies')

# Create indexes
db.users.createIndex({ email: 1 }, { unique: true })
db.documents.createIndex({ documentId: 1 }, { unique: true })
db.chathistories.createIndex({ userId: 1, createdAt: -1 })
```

### Seed Data (Optional)

```bash
npm run seed
```

This creates:
- Admin user: admin@lexshield.ai / Admin@123456
- Test user: test@lexshield.ai / Test@123456
- Sample documents
- Sample compliance checklists
- Sample policies
- Sample chat history

---

## Knowledge Base

### Overview

LexShield AI uses a comprehensive knowledge base of legal documents. The system indexes official legal documents including:

- Information Technology Act, 2000
- Digital Personal Data Protection Act, 2023
- CERT-In Directions and Advisories
- IT Rules and Regulations
- Indian Penal Code (Cyber Crime Sections)
- Bharatiya Nyaya Sanhita
- Indian Evidence Act / Bharatiya Sakshya Adhiniyam
- Copyright Act (Cyber Related Sections)
- Government Cybersecurity Notifications
- Case Laws and Judicial Precedents
- College Notes and Academic Materials

### Knowledge Base Enrichment Pipeline

The system includes an automated knowledge base enrichment pipeline that enhances raw legal documents with additional metadata:

1. **Keyword Generation**: Automatically generates relevant keywords
2. **Search Term Generation**: Creates semantic search phrases
3. **Relationship Discovery**: Identifies related sections and documents
4. **Compliance Mapping**: Maps sections to compliance controls
5. **Security Controls**: Identifies applicable security measures
6. **Industry Detection**: Determines applicable industries
7. **Severity Scoring**: Generates risk and priority levels
8. **Example Generation**: Creates real-world examples
9. **Question Generation**: Generates user questions
10. **Embedding Text Optimization**: Builds optimized text for embeddings
11. **Metadata Generation**: Creates comprehensive metadata

### Running the Enrichment Pipeline

```bash
# Validate the knowledge base
npm run validate

# Run the full enrichment pipeline
npm run enrich

# Merge all enrichments
npm run merge
```

---

## Running the Application

### Start All Services

The application requires three services running simultaneously:

#### Terminal 1: ChromaDB Server

```bash
cd backend
python start_chroma.py
```

#### Terminal 2: Ollama

```bash
ollama serve
```

#### Terminal 3: Node.js Server

```bash
cd backend
npm run dev
```

### Quick Start Script

#### Windows (start.bat)

```batch
@echo off
echo Starting LexShield AI Services...

start "ChromaDB" cmd /k "python start_chroma.py"
timeout /t 3 /nobreak >nul
start "Node Server" cmd /k "npm run dev"

echo Services started!
echo ChromaDB: http://127.0.0.1:8001
echo Node: http://127.0.0.1:5000
pause
```

#### Linux/macOS (start.sh)

```bash
#!/bin/bash
echo "Starting LexShield AI Services..."

python start_chroma.py &
sleep 3
npm run dev &
echo "Services started!"
```

### Health Checks

```bash
# Check all services
curl http://localhost:5000/health

# Check readiness
curl http://localhost:5000/health/ready

# Check liveness
curl http://localhost:5000/health/live
```

### Verify Installation

```bash
# Check Node.js server
curl http://localhost:5000/health

# Check ChromaDB
curl http://127.0.0.1:8001/api/v1/heartbeat

# Check Ollama
curl http://127.0.0.1:11434/api/tags
```

---

## API Documentation

### Authentication Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/v1/auth/register` | Register new user | None |
| `POST` | `/api/v1/auth/login` | Login user | None |
| `POST` | `/api/v1/auth/refresh` | Refresh JWT token | None |
| `POST` | `/api/v1/auth/logout` | Logout user | Token |
| `GET` | `/api/v1/auth/verify/:token` | Verify email | None |
| `POST` | `/api/v1/auth/forgot-password` | Request password reset | None |
| `POST` | `/api/v1/auth/reset-password` | Reset password | None |

### Document Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/v1/documents` | Get all documents (paginated) | Optional |
| `GET` | `/api/v1/documents/:id` | Get document by ID | Optional |
| `GET` | `/api/v1/documents/types` | Get document types | None |
| `GET` | `/api/v1/documents/acts` | Get all Acts | None |
| `GET` | `/api/v1/documents/acts/:actName/sections` | Get sections by Act | None |
| `GET` | `/api/v1/documents/statistics` | Get document statistics | None |
| `POST` | `/api/v1/documents/upload` | Upload JSON documents | Admin |
| `GET` | `/api/v1/documents/uploads/status` | Get upload status | Admin |
| `DELETE` | `/api/v1/documents/clear/all` | Clear all documents | Admin |

### Question Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/v1/questions/ask` | Ask a legal question | Optional |
| `POST` | `/api/v1/questions/related` | Get related documents | Optional |
| `POST` | `/api/v1/questions/suggestions` | Get follow-up suggestions | Optional |

### Search Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/v1/search` | Semantic search | None |
| `GET` | `/api/v1/search/suggestions/:query` | Get search suggestions | None |
| `GET` | `/api/v1/search/filters` | Get search filters | None |
| `GET` | `/api/v1/search/section/:actName/:section` | Search by section | None |
| `GET` | `/api/v1/search/act/:actName` | Search by Act | None |
| `GET` | `/api/v1/search/keyword/:keyword` | Search by keyword | None |
| `POST` | `/api/v1/search/advanced` | Advanced search | None |

### Chat Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/v1/chats` | Get all chats | Token |
| `GET` | `/api/v1/chats/stats` | Get chat statistics | Token |
| `GET` | `/api/v1/chats/search/:query` | Search chats | Token |
| `POST` | `/api/v1/chats` | Create new chat | Token |
| `GET` | `/api/v1/chats/:id` | Get single chat | Token |
| `POST` | `/api/v1/chats/:id/messages` | Send message | Token |
| `PUT` | `/api/v1/chats/:id/archive` | Archive/unarchive chat | Token |
| `PUT` | `/api/v1/chats/:id/pin` | Pin/unpin chat | Token |
| `PUT` | `/api/v1/chats/:id/title` | Update chat title | Token |
| `DELETE` | `/api/v1/chats/:id` | Delete chat | Token |
| `GET` | `/api/v1/chats/:id/export` | Export chat as markdown | Token |

### Compliance Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/v1/compliance/types` | Get organization types | Token |
| `GET` | `/api/v1/compliance` | Get user's checklists | Token |
| `POST` | `/api/v1/compliance/generate` | Generate checklist | Token |
| `GET` | `/api/v1/compliance/:id` | Get single checklist | Token |
| `PUT` | `/api/v1/compliance/:id/items/:itemId` | Update item status | Token |
| `POST` | `/api/v1/compliance/:id/items` | Add item | Token |
| `DELETE` | `/api/v1/compliance/:id/items/:itemId` | Remove item | Token |
| `GET` | `/api/v1/compliance/:id/export` | Export checklist | Token |
| `DELETE` | `/api/v1/compliance/:id` | Delete checklist | Token |

### Policy Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/v1/policies/templates` | Get policy templates | Token |
| `GET` | `/api/v1/policies/templates/:type` | Get specific template | Token |
| `GET` | `/api/v1/policies` | Get user's policies | Token |
| `POST` | `/api/v1/policies/generate` | Generate policy | Token |
| `GET` | `/api/v1/policies/:id` | Get single policy | Token |
| `PUT` | `/api/v1/policies/:id` | Update policy | Token |
| `PUT` | `/api/v1/policies/:id/sections/:index` | Update section | Token |
| `POST` | `/api/v1/policies/:id/sections` | Add section | Token |
| `DELETE` | `/api/v1/policies/:id/sections/:index` | Remove section | Token |
| `GET` | `/api/v1/policies/:id/export` | Export policy | Token |
| `DELETE` | `/api/v1/policies/:id` | Delete policy | Token |

### Admin Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/v1/admin/stats` | System statistics | Admin |
| `GET` | `/api/v1/admin/documents` | All documents | Admin |
| `POST` | `/api/v1/admin/documents/upload` | Upload document | Admin |
| `DELETE` | `/api/v1/admin/documents/:id` | Delete document | Admin |
| `POST` | `/api/v1/admin/rebuild-index` | Rebuild ChromaDB index | Admin |
| `GET` | `/api/v1/admin/users` | Get users | Admin |
| `PUT` | `/api/v1/admin/users/:id/role` | Update user role | Admin |
| `PUT` | `/api/v1/admin/users/:id/status` | Update user status | Admin |
| `DELETE` | `/api/v1/admin/users/:id` | Delete user | Admin |
| `GET` | `/api/v1/admin/settings` | Get settings | Admin |
| `PUT` | `/api/v1/admin/settings` | Update settings | Admin |
| `GET` | `/api/v1/admin/logs` | View system logs | Admin |

---

## Security

### Authentication & Authorization

| Feature | Implementation |
|---------|----------------|
| **Authentication** | JWT (JSON Web Tokens) |
| **Password Storage** | bcrypt (12 rounds) |
| **Authorization** | Role-based (Admin, User, Moderator) |
| **Token Expiry** | 7 days (access), 30 days (refresh) |
| **Email Verification** | Required for full access |
| **Password Reset** | Secure token-based flow |

### Security Headers

| Header | Purpose |
|--------|---------|
| `X-Content-Type-Options` | Prevent MIME type sniffing |
| `X-Frame-Options` | Prevent clickjacking |
| `X-XSS-Protection` | Prevent cross-site scripting |
| `Content-Security-Policy` | Restrict resource loading |
| `Strict-Transport-Security` | Enforce HTTPS |

### Rate Limiting

| Endpoint Group | Window | Max Requests |
|----------------|--------|--------------|
| Authentication | 15 minutes | 5 |
| API Endpoints | 15 minutes | 100 |
| File Uploads | 1 hour | 10 |

### Input Validation

- All API inputs validated using express-validator
- SQL injection prevention via MongoDB sanitization
- XSS prevention via input sanitization
- File type validation (only PDFs allowed)
- File size limits (10MB max)

### Audit Logging

All security-sensitive actions are logged:
- Login attempts (success/failure)
- Password changes
- Role changes
- Document uploads/deletions
- User management actions
- Configuration changes

---

## Performance

### Metrics

| Metric | Value |
|--------|-------|
| **Average Response Time** | < 2s |
| **Embedding Generation** | < 500ms |
| **Semantic Search** | < 200ms |
| **Vector Count** | 294 |
| **Indexed Documents** | 294 |
| **Supported File Size** | 10MB |
| **Maximum Context Length** | 4096 tokens |
| **Concurrent Users** | 100+ |

### Optimization Strategies

| Strategy | Implementation |
|----------|----------------|
| **Caching** | Redis (optional) |
| **Batch Processing** | 50 documents per batch |
| **Vector Indexing** | ChromaDB optimized index |
| **Database Indexes** | MongoDB compound indexes |
| **Rate Limiting** | Prevent abuse |
| **Compression** | Gzip for responses |
| **Connection Pooling** | MongoDB connection pool |

---

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Run specific test
npm test -- --grep "search"

# Run with coverage
npm test -- --coverage
```

### Test Examples

#### Test Authentication

```bash
# Register user
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"Test@123456"}'

# Login
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test@123456"}'
```

#### Test Question Answering

```bash
# Ask a question
curl -X POST http://localhost:5000/api/v1/questions/ask \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"question":"What is the Digital Personal Data Protection Act?"}'
```

#### Test Document Upload

```bash
# Upload JSON document
curl -X POST http://localhost:5000/api/v1/documents/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@documents.json" \
  -F "overwrite=false" \
  -F "validateOnly=false"
```

---

## Deployment

### Production Checklist

#### Environment Variables
- Set `NODE_ENV=production`
- Use strong JWT secrets
- Configure production MongoDB URI
- Set secure CORS origins

#### Security
- Enable HTTPS/SSL
- Configure rate limiting
- Set up proper CORS
- Use strong password hashing

#### Database
- Set up MongoDB Atlas or self-hosted
- Enable authentication
- Configure backups
- Set up replica sets

#### ChromaDB Service
- Deploy as separate service
- Enable persistence
- Set up monitoring

#### Monitoring
- Set up logging aggregation
- Configure alerts
- Monitor system health
- Track API usage

### Deployment Options

#### Option 1: Docker Compose

```yaml
version: '3.8'

services:
  mongodb:
    image: mongo:6
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db
    restart: unless-stopped

  ollama:
    image: ollama/ollama:latest
    ports:
      - "11434:11434"
    volumes:
      - ollama_data:/root/.ollama
    restart: unless-stopped

  chromadb:
    build: ./chroma
    ports:
      - "8001:8001"
    volumes:
      - ./chroma_data:/app/chroma_data
    restart: unless-stopped

  backend:
    build: ./backend
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - MONGODB_URI=mongodb://mongodb:27017/cyberlaw-ai
      - OLLAMA_HOST=http://ollama:11434
      - CHROMA_HOST=http://chromadb:8001
    depends_on:
      - mongodb
      - ollama
      - chromadb
    restart: unless-stopped

volumes:
  mongodb_data:
  ollama_data:
```

#### Option 2: PM2 (Process Manager)

```bash
# Install PM2
npm install -g pm2

# Start with PM2
pm2 start server.js --name lexshield-ai

# Start ChromaDB service
pm2 start start_chroma.py --name chroma-service --interpreter python

# Save PM2 configuration
pm2 save

# Set up startup script
pm2 startup
```

#### Option 3: Systemd (Linux)

```bash
# Create service file
sudo nano /etc/systemd/system/lexshield-ai.service

[Unit]
Description=LexShield AI Server
After=network.target mongodb.service

[Service]
Type=simple
User=youruser
WorkingDirectory=/home/youruser/lexshield-ai/backend
ExecStart=/usr/bin/node server.js
Restart=always

[Install]
WantedBy=multi-user.target

# Enable and start
sudo systemctl enable lexshield-ai
sudo systemctl start lexshield-ai
```

### Backup Strategy

#### Database Backup

```bash
# Daily backup
mongodump --uri="mongodb://localhost:27017/cyberlaw-ai" --out=/backups/mongodb/$(date +%Y%m%d)

# Restore
mongorestore --uri="mongodb://localhost:27017/cyberlaw-ai" /backups/mongodb/20240101/
```

#### ChromaDB Backup

```bash
# Backup ChromaDB data
tar -czf /backups/chroma/$(date +%Y%m%d).tar.gz ./chroma_data/

# Restore
tar -xzf /backups/chroma/20240101.tar.gz
```

---

## Troubleshooting

### Common Issues

#### Issue 1: ChromaDB Connection Failed

**Error**: `Failed to connect to ChromaDB`

**Solution**:
```bash
# Check if ChromaDB is running
curl http://127.0.0.1:8001/api/v1/heartbeat

# Start ChromaDB
cd backend
python start_chroma.py

# Check port
netstat -ano | findstr :8001
```

#### Issue 2: Ollama Connection Failed

**Error**: `Ollama unavailable: connect ECONNREFUSED`

**Solution**:
```bash
# Start Ollama
ollama serve

# Check if models are installed
ollama list

# Pull models if missing
ollama pull llama3.2
ollama pull nomic-embed-text
```

#### Issue 3: MongoDB Connection Failed

**Error**: `MongoDB connection error`

**Solution**:
```bash
# Start MongoDB
sudo systemctl start mongod  # Linux
brew services start mongodb  # macOS
net start MongoDB            # Windows

# Check connection
mongosh --eval "db.adminCommand('ping')"
```

#### Issue 4: Module Not Found

**Error**: `Cannot find module './some/module'`

**Solution**:
```bash
# Reinstall dependencies
rm -rf node_modules
npm install

# Clear npm cache
npm cache clean --force
```

#### Issue 5: Port Already in Use

**Error**: `EADDRINUSE: address already in use`

**Solution**:
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Linux/macOS
lsof -i :5000
kill -9 <PID>
```

### Debugging

#### Enable Debug Logging

```bash
# Set debug level
export DEBUG=lexshield-ai:*

# Run with debug
npm run dev
```

#### View Logs

```bash
# Application logs
tail -f logs/app.log

# Error logs
tail -f logs/error.log

# PM2 logs
pm2 logs lexshield-ai
```

#### Performance Monitoring

```bash
# Check memory usage
node --max-old-space-size=4096 server.js

# Monitor CPU and memory
pm2 monit
```

---

## Contributing

### Development Guidelines

#### Code Style
- Use ESLint for JavaScript
- Follow Airbnb style guide
- Use Prettier for formatting

#### Git Workflow
- Create feature branches
- Write descriptive commit messages
- Submit pull requests

#### Testing
- Write unit tests for new features
- Ensure all tests pass
- Maintain test coverage

### Commit Message Format

```
type(scope): subject

body

footer
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation
- `style`: Formatting
- `refactor`: Code restructure
- `test`: Test updates
- `chore`: Maintenance

### Pull Request Process

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Open a pull request

---

## License

This project is proprietary software. All rights reserved.

---

## Support

| Channel | Contact |
|---------|---------|
| Email | hfdaginawala@gmail.com |
| Issues | GitHub Issues |
| Documentation | GitHub Wiki |

---

## Quick Reference

### NPM Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start development server |
| `npm start` | Start production server |
| `npm run ingest` | Ingest knowledge base |
| `npm run enrich` | Enrich knowledge base |
| `npm run validate` | Validate knowledge base |
| `npm run seed` | Seed test data |
| `npm run clear-data` | Clear all data |
| `npm test` | Run tests |
| `npm run lint` | Run linter |

### Service Ports

| Service | Port |
|---------|------|
| Node.js Server | 5000 |
| MongoDB | 27017 |
| ChromaDB | 8001 |
| Ollama | 11434 |

### Project Links

| Resource | URL |
|----------|-----|
| Repository | https://github.com/hatimdaginawala/LexShield-AI |
| Issues | hfdaginawala@gmail.com |

---

**Documentation Version**: 2.0.0
**Last Updated**: August 2026
