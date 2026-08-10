# ARCHITECTURE.md

# LexShield AI - System Architecture

## Overview

LexShield AI is a production-ready, Retrieval-Augmented Generation (RAG) legal assistant specializing in Indian Cyber Law. It combines a modern Node.js backend with vector search capabilities to deliver accurate, citation-backed legal guidance.

---

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND (Static)                             │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐       │
│  │Dashboard │ │ AI Chat  │ │ Search   │ │Policies  │ │Compliance│       │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘       │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐       │
│  │Bookmarks │ │ History  │ │ Case Law │ │ Profile  │ │  Admin   │       │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘       │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                    Vanilla JS + HTML + CSS                         │  │
│  │              (No framework - pure DOM manipulation)                 │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              API GATEWAY                                   │
│                           Node.js + Express                                │
│                                Port: 5000                                  │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                         Middleware Stack                            │  │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │  │
│  │  │   CORS   │ │  Helmet  │ │  Rate    │ │   JWT    │ │  Logger  │ │  │
│  │  │          │ │          │ │  Limit   │ │   Auth   │ │(Winston) │ │  │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘ │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                         Route Handlers                              │  │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │  │
│  │  │   Auth   │ │  Chats   │ │Documents │ │ Search   │ │Policies  │ │  │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘ │  │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │  │
│  │  │Compliance│ │ Case Law │ │Bookmarks │ │  Admin   │ │  Users   │ │  │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘ │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           SERVICE LAYER                                    │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                         Core Services                               │  │
│  │  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐               │  │
│  │  │    Auth      │ │    Chat      │ │  Document    │               │  │
│  │  │   Service    │ │   Service    │ │   Service    │               │  │
│  │  └──────────────┘ └──────────────┘ └──────────────┘               │  │
│  │  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐               │  │
│  │  │   Search     │ │  Compliance  │ │    Policy    │               │  │
│  │  │   Service    │ │   Service    │ │   Service    │               │  │
│  │  └──────────────┘ └──────────────┘ └──────────────┘               │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                         AI Services                                 │  │
│  │  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐               │  │
│  │  │   Ollama     │ │   Embedding  │ │  Retrieval   │               │  │
│  │  │   Service    │ │   Service    │ │   Service    │               │  │
│  │  └──────────────┘ └──────────────┘ └──────────────┘               │  │
│  │  ┌──────────────┐ ┌──────────────┐                                 │  │
│  │  │  Question    │ │   Ingestion  │                                 │  │
│  │  │   Service    │ │   Service    │                                 │  │
│  │  └──────────────┘ └──────────────┘                                 │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           DATA LAYER                                       │
│                                                                           │
│  ┌─────────────────────────┐      ┌─────────────────────────────────────┐│
│  │       MONGODB           │      │            CHROMADB                 ││
│  │      (Primary DB)       │      │         (Vector Database)           ││
│  │        Port: 27017      │      │           Port: 8001                ││
│  │  ┌───────────────────┐  │      │  ┌───────────────────────────────┐ ││
│  │  │     Collections   │  │      │  │          Collections          │ ││
│  │  │  ┌─────────────┐  │  │      │  │  ┌─────────────────────────┐  │ ││
│  │  │  │    Users    │  │  │      │  │  │   cyberlaw (default)    │  │ ││
│  │  │  └─────────────┘  │  │      │  │  │   - 294+ vectors        │  │ ││
│  │  │  ┌─────────────┐  │  │      │  │  │   - 11 enriched fields  │  │ ││
│  │  │  │  Documents  │  │  │      │  │  └─────────────────────────┘  │ ││
│  │  │  └─────────────┘  │  │      │  └───────────────────────────────┘ ││
│  │  │  ┌─────────────┐  │  │      │                                   ││
│  │  │  │ ChatHistory │  │  │      │  ┌───────────────────────────────┐ ││
│  │  │  └─────────────┘  │  │      │  │        Flask Server           │ ││
│  │  │  ┌─────────────┐  │  │      │  │    (ChromaDB HTTP API)        │ ││
│  │  │  │ Compliance  │  │  │      │  └───────────────────────────────┘ ││
│  │  │  └─────────────┘  │  │      └─────────────────────────────────────┘│
│  │  │  ┌─────────────┐  │  │                                            │
│  │  │  │   Policies  │  │  │      ┌─────────────────────────────────────┐│
│  │  │  └─────────────┘  │  │      │            OLLAMA                  ││
│  │  │  ┌─────────────┐  │  │      │          (LLM Server)              ││
│  │  │  │  Bookmarks  │  │  │      │           Port: 11434              ││
│  │  │  └─────────────┘  │  │      │  ┌───────────────────────────────┐ ││
│  │  └───────────────────┘  │      │  │         Models                │ ││
│  └─────────────────────────┘      │  │  ┌─────────────────────────┐  │ ││
│                                    │  │  │   llama3.2 (LLM)       │  │ ││
│                                    │  │  └─────────────────────────┘  │ ││
│                                    │  │  ┌─────────────────────────┐  │ ││
│                                    │  │  │  nomic-embed-text       │  │ ││
│                                    │  │  │  (Embedding Model)      │  │ ││
│                                    │  │  └─────────────────────────┘  │ ││
│                                    │  └───────────────────────────────┘ ││
│                                    └─────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Component Responsibilities

### Frontend Layer

| Component | Responsibility |
|-----------|---------------|
| **Dashboard** | Display system statistics, recent activity, document charts |
| **AI Chat** | Main RAG interface - user questions with citation-backed answers |
| **Search** | Advanced semantic search with filters (Act, Section, Type, Industry) |
| **Policies** | Generate organizational policies from templates with legal citations |
| **Compliance** | Generate and manage compliance checklists for different organization types |
| **Bookmarks** | Save and organize important chat answers and documents |
| **History** | View, search, and export conversation history |
| **Case Law** | Research case law by Act, Section, Court, or keyword |
| **Profile** | User profile management and password changes |
| **Admin** | System administration - users, documents, settings, logs |

### Backend Layer - Controllers

| Controller | Responsibility |
|-----------|---------------|
| **Auth Controller** | User registration, login, logout, token refresh, password reset |
| **Chat Controller** | Create conversations, send messages, list/delete chats, export |
| **Document Controller** | Ingest knowledge base, list documents, get statistics |
| **Search Controller** | Semantic search, suggestions, filters, advanced search |
| **Policy Controller** | Generate policies, list/update/delete, export |
| **Compliance Controller** | Generate checklists, manage items, export reports |
| **Bookmark Controller** | Create, list, update, delete bookmarks |
| **Case Law Controller** | Search cases by Act, Section, Court |
| **User Controller** | Get/update profile, change password, preferences |
| **Admin Controller** | System stats, user management, document management, logs |

### Backend Layer - Services

| Service | Responsibility |
|---------|---------------|
| **Auth Service** | JWT generation/validation, bcrypt hashing, session management |
| **Chat Service** | CRUD operations for conversations, message handling |
| **Document Service** | Knowledge base ingestion, document management |
| **Search Service** | Semantic search, retrieval from ChromaDB |
| **Ollama Service** | LLM interaction, prompt building, response parsing |
| **Embedding Service** | Text embedding using nomic-embed-text |
| **Retrieval Service** | ChromaDB vector search, similarity scoring |
| **Question Service** | Question answering with citations |
| **Policy Service** | Policy generation from templates |
| **Compliance Service** | Checklist generation from templates |
| **User Service** | User management operations |
| **Admin Service** | System administration operations |

### Data Layer - Models

| Model | Collection | Purpose |
|-------|-----------|---------|
| **User** | `users` | User accounts, roles, authentication |
| **Document** | `documents` | Knowledge base documents with enriched metadata |
| **ChatHistory** | `chathistories` | Conversations with message history |
| **Compliance** | `compliances` | Compliance checklists |
| **Policy** | `policies` | Generated policies |
| **Bookmark** | `bookmarks` | User bookmarks |

---

## Data Flow

### 1. Question Answering Flow (RAG Pipeline)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         RAG Question Answering Flow                        │
└─────────────────────────────────────────────────────────────────────────────┘

    User Question
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  1. Question Received - POST /chats/:id/messages                          │
│     ├── ChatController.sendMessage()                                      │
│     └── QuestionService.askQuestion()                                    │
└─────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  2. Embedding Generation                                                   │
│     ├── EmbeddingService.embedText()                                      │
│     └── Ollama API: /api/embeddings (nomic-embed-text)                   │
└─────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  3. Vector Search - ChromaDB                                               │
│     ├── RetrievalService.retrieve()                                       │
│     └── ChromaDB: Similarity search (top-k results)                      │
└─────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  4. Context Building                                                       │
│     ├── Retrieved documents + citations                                   │
│     └── Build prompt with:                                                │
│         - User question                                                   │
│         - Retrieved context                                               │
│         - Source attribution                                              │
└─────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  5. LLM Generation - Ollama                                               │
│     ├── OllamaService.generate()                                          │
│     └── Ollama API: /api/generate (llama3.2)                             │
└─────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  6. Response Processing                                                    │
│     ├── Parse LLM output                                                  │
│     ├── Format citations                                                  │
│     ├── Add disclaimer                                                    │
│     └── Save to ChatHistory                                               │
└─────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  7. Response Returned                                                      │
│     ├── { message, citations, confidenceScore, disclaimer }              │
│     └── Rendered as Markdown in frontend                                  │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2. Document Ingestion Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         Document Ingestion Flow                            │
└─────────────────────────────────────────────────────────────────────────────┘

    JSON Knowledge Base
    (./knowledgebase/build/*.json)
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  1. File Read                                                              │
│     └── DocumentController.ingestKnowledgeBase()                         │
└─────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  2. Document Validation                                                    │
│     └── DocumentService.validateDocument()                               │
└─────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  3. Embedding Generation                                                   │
│     ├── EmbeddingService.embedText()                                      │
│     └── Ollama API: /api/embeddings (nomic-embed-text)                   │
└─────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  4. Vector Storage - ChromaDB                                              │
│     ├── DocumentService.indexDocument()                                   │
│     └── ChromaDB: Insert vectors with metadata                           │
└─────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  5. MongoDB Storage                                                        │
│     ├── Save document with enriched metadata                              │
│     ├── Fields: documentId, actName, section, content, keywords,         │
│     │          relationships, complianceChecklist, securityControls,     │
│     │          industries, severity, examples, questions, embeddingText  │
│     └── Mark as indexed                                                   │
└─────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  6. Indexing Complete                                                      │
│     └── Document ready for semantic search                                │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 3. Authentication Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           Authentication Flow                              │
└─────────────────────────────────────────────────────────────────────────────┘

    User Login
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  1. Login Request - POST /auth/login                                       │
│     └── AuthController.login()                                            │
└─────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  2. Credential Validation                                                  │
│     ├── Check email exists                                                │
│     └── Compare password (bcrypt)                                         │
└─────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  3. Token Generation                                                       │
│     ├── JWT Sign with secret                                              │
│     ├── Access Token (short-lived)                                        │
│     └── Refresh Token (long-lived)                                        │
└─────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  4. Session Response                                                       │
│     └── { user, accessToken, refreshToken, expiresIn }                   │
└─────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  5. Subsequent Requests                                                    │
│     ├── Authorization: Bearer <accessToken>                              │
│     └── AuthMiddleware.authenticate()                                    │
└─────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  6. Token Refresh (401 Handler)                                            │
│     ├── POST /auth/refresh                                                │
│     ├── Validate refresh token                                            │
│     └── Issue new access token                                            │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Authentication & Admin Architecture

### Authentication System

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         Authentication Architecture                        │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                           JWT Token Structure                              │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │  Header: { "alg": "HS256", "typ": "JWT" }                         │  │
│  │  Payload: {                                                        │  │
│  │    "id": "user_id",                                                │  │
│  │    "email": "user@example.com",                                    │  │
│  │    "role": "user" | "moderator" | "admin",                        │  │
│  │    "iat": 1234567890,                                              │  │
│  │    "exp": 1234567890 + 7d                                          │  │
│  │  }                                                                 │  │
│  │  Signature: HMAC-SHA256(secret)                                    │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                           Role-Based Access Control                        │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                         Role Hierarchy                              │  │
│  │                                                                     │  │
│  │  ┌─────────────────────────────────────────────────────────────┐   │  │
│  │  │                         ADMIN                               │   │  │
│  │  │  - Full system access                                       │   │  │
│  │  │  - User management                                          │   │  │
│  │  │  - Document management                                      │   │  │
│  │  │  - System settings                                          │   │  │
│  │  │  - View logs                                                │   │  │
│  │  └─────────────────────────────────────────────────────────────┘   │  │
│  │                              │                                      │  │
│  │                              ▼                                      │  │
│  │  ┌─────────────────────────────────────────────────────────────┐   │  │
│  │  │                       MODERATOR                             │   │  │
│  │  │  - View all content                                         │   │  │
│  │  │  - Moderate content                                         │   │  │
│  │  │  - Limited admin functions                                  │   │  │
│  │  └─────────────────────────────────────────────────────────────┘   │  │
│  │                              │                                      │  │
│  │                              ▼                                      │  │
│  │  ┌─────────────────────────────────────────────────────────────┐   │  │
│  │  │                          USER                               │   │  │
│  │  │  - Personal content only                                    │   │  │
│  │  │  - Chat, bookmarks, history                                 │   │  │
│  │  │  - Generate policies and checklists                         │   │  │
│  │  │  - Search knowledge base                                    │   │  │
│  │  └─────────────────────────────────────────────────────────────┘   │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                           Route Protection                                 │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                     Route Access Matrix                            │  │
│  │                                                                     │  │
│  │  Route              │ Public │ User │ Moderator │ Admin            │  │
│  │─────────────────────┼────────┼──────┼───────────┼──────────────────│  │
│  │  /auth/*            │   ✅   │  ✅  │    ✅    │   ✅             │  │
│  │  /health            │   ✅   │  ✅  │    ✅    │   ✅             │  │
│  │  /chats/*           │   ❌   │  ✅  │    ✅    │   ✅             │  │
│  │  /documents/*       │   ❌   │  ✅  │    ✅    │   ✅             │  │
│  │  /search/*          │   ❌   │  ✅  │    ✅    │   ✅             │  │
│  │  /policies/*        │   ❌   │  ✅  │    ✅    │   ✅             │  │
│  │  /compliance/*      │   ❌   │  ✅  │    ✅    │   ✅             │  │
│  │  /bookmarks/*       │   ❌   │  ✅  │    ✅    │   ✅             │  │
│  │  /caselaws/*        │   ❌   │  ✅  │    ✅    │   ✅             │  │
│  │  /users/me/*        │   ❌   │  ✅  │    ✅    │   ✅             │  │
│  │  /admin/*           │   ❌   │  ❌  │    ❌    │   ✅             │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Admin System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         Admin System Architecture                          │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                          Admin Dashboard                                   │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                         Tabs                                       │  │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐             │  │
│  │  │  Users   │ │Documents │ │  System  │ │   Logs   │             │  │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘             │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                         Users Tab                                  │  │
│  │  ┌───────────────────────────────────────────────────────────────┐ │  │
│  │  │  - List all users with pagination                             │ │  │
│  │  │  - Search users by name/email                                 │ │  │
│  │  │  - Update user roles (user → moderator → admin)              │ │  │
│  │  │  - Activate/deactivate users                                  │ │  │
│  │  │  - Delete users (with confirmation)                           │ │  │
│  │  │  - Invite new users                                           │ │  │
│  │  └───────────────────────────────────────────────────────────────┘ │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                       Documents Tab                                │  │
│  │  ┌───────────────────────────────────────────────────────────────┐ │  │
│  │  │  - List all indexed documents                                 │ │  │
│  │  │  - View document metadata (Act, Section, Type)               │ │  │
│  │  │  - Delete documents from knowledge base                      │ │  │
│  │  │  - Rebuild vector index                                       │ │  │
│  │  └───────────────────────────────────────────────────────────────┘ │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                        System Tab                                  │  │
│  │  ┌───────────────────────────────────────────────────────────────┐ │  │
│  │  │  - System status (Server, MongoDB, ChromaDB, Ollama)         │ │  │
│  │  │  - Quick actions:                                             │ │  │
│  │  │    • Rebuild vector index                                     │ │  │
│  │  │    • Clear cache                                              │ │  │
│  │  │    • Restart ChromaDB                                         │ │  │
│  │  └───────────────────────────────────────────────────────────────┘ │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                         Logs Tab                                   │  │
│  │  ┌───────────────────────────────────────────────────────────────┐ │  │
│  │  │  - View system logs with filtering                           │ │  │
│  │  │  - Real-time log updates                                      │ │  │
│  │  │  - Log levels: info, warn, error, debug                      │ │  │
│  │  └───────────────────────────────────────────────────────────────┘ │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Technology Stack Summary

### Frontend
| Technology | Purpose |
|-----------|---------|
| Vanilla JS | Core application logic |
| HTML5 | Page structure |
| CSS3 + Design Tokens | Styling with dark mode support |
| Chart.js | Dashboard visualizations |
| Marked.js | Markdown rendering |
| DOMPurify | XSS prevention |
| SweetAlert2 | User confirmations |

### Backend
| Technology | Purpose |
|-----------|---------|
| Node.js | Runtime environment |
| Express.js | Web framework |
| MongoDB + Mongoose | Primary database |
| ChromaDB (Flask API) | Vector database |
| Ollama (Llama 3.2) | LLM for generation |
| Ollama (nomic-embed-text) | Embedding model |
| JWT + bcrypt | Authentication |
| Winston + Morgan | Logging |
| Helmet + CORS | Security |

### Development Tools
| Tool | Purpose |
|-----|---------|
| Nodemon | Development auto-reload |
| ESLint | Code quality |
| Prettier | Code formatting |

---

## Environment Variables

```env
# Server
PORT=5000
NODE_ENV=development
API_VERSION=v1

# Database
MONGODB_URI=mongodb://localhost:27017/cyberlaw-ai

# JWT
JWT_SECRET=your_super_secret_jwt_key_min_32_chars
JWT_EXPIRE=7d

# AI Services
OLLAMA_HOST=http://127.0.0.1:11434
OLLAMA_MODEL=llama3.2
OLLAMA_EMBEDDING_MODEL=nomic-embed-text

# Vector Database
CHROMA_HOST=http://127.0.0.1:8001
CHROMA_COLLECTION=cyberlaw

# File Upload
MAX_FILE_SIZE=10485760  # 10MB
UPLOAD_DIR=./uploads
DOCUMENTS_DIR=./documents

# Security
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX=100
CORS_ORIGIN=http://localhost:3000

# Logging
LOG_LEVEL=info
LOG_FILE=./logs/app.log

# System
SYSTEM_NAME=LexShield AI
SYSTEM_VERSION=2.0.0
```

---

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         Production Deployment                              │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                           Load Balancer / Reverse Proxy                    │
│                              (Nginx / Traefik)                            │
│                                   Port: 443                                │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           Application Server                               │
│                           Node.js + Express                                │
│                           Multiple Instances (PM2)                        │
│                                   Port: 5000                               │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
          ┌───────────────────────────┼───────────────────────────┐
          │                           │                           │
          ▼                           ▼                           ▼
┌─────────────────────┐ ┌─────────────────────┐ ┌─────────────────────────┐
│    MongoDB Atlas    │ │   ChromaDB Server   │ │   Ollama Server         │
│   (Primary DB)      │ │   (Vector DB)       │ │   (LLM Server)          │
│   Port: 27017       │ │   Port: 8001        │ │   Port: 11434           │
└─────────────────────┘ └─────────────────────┘ └─────────────────────────┘
          │                           │                           │
          └───────────────────────────┼───────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           Backup / Monitoring                              │
│                    ┌─────────────────┐ ┌─────────────────┐                │
│                    │   MongoDB       │ │   Application   │                │
│                    │   Backups       │ │   Logs          │                │
│                    └─────────────────┘ └─────────────────┘                │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## API Endpoints Summary

### Public Routes
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | User registration |
| POST | `/auth/login` | User login |
| POST | `/auth/refresh` | Refresh access token |
| POST | `/auth/forgot-password` | Request password reset |
| POST | `/auth/reset-password` | Reset password with token |
| GET | `/health` | System health check |

### Protected Routes (User+)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/logout` | User logout |
| GET | `/chats` | List conversations |
| POST | `/chats` | Create conversation |
| GET | `/chats/:id` | Get conversation |
| POST | `/chats/:id/messages` | Send message |
| PUT | `/chats/:id/title` | Update title |
| PUT | `/chats/:id/pin` | Toggle pin |
| PUT | `/chats/:id/archive` | Toggle archive |
| DELETE | `/chats/:id` | Delete conversation |
| GET | `/chats/export/:id` | Export conversation |
| GET | `/documents` | List documents |
| GET | `/documents/statistics` | Get document stats |
| GET | `/search` | Semantic search |
| GET | `/policies` | List policies |
| POST | `/policies/generate` | Generate policy |
| GET | `/compliance` | List checklists |
| POST | `/compliance/generate` | Generate checklist |
| GET | `/bookmarks` | List bookmarks |
| POST | `/bookmarks` | Create bookmark |
| GET | `/users/me` | Get profile |
| PUT | `/users/me` | Update profile |

### Admin Routes (Admin Only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/admin/stats` | System statistics |
| GET | `/admin/users` | List users |
| PUT | `/admin/users/:id/role` | Update user role |
| PUT | `/admin/users/:id/status` | Update user status |
| DELETE | `/admin/users/:id` | Delete user |
| GET | `/admin/documents` | List all documents |
| DELETE | `/admin/documents/:id` | Delete document |
| POST | `/admin/rebuild-index` | Rebuild vector index |
| GET | `/admin/settings` | Get system settings |
| PUT | `/admin/settings` | Update system settings |
| GET | `/admin/logs` | View system logs |

---

## File Structure

```
lexshield-ai/
├── backend/
│   ├── config/
│   │   ├── database.js
│   │   ├── logger.js
│   │   └── env.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── chatController.js
│   │   ├── documentController.js
│   │   ├── searchController.js
│   │   ├── policyController.js
│   │   ├── complianceController.js
│   │   ├── bookmarkController.js
│   │   ├── caselawController.js
│   │   ├── userController.js
│   │   └── adminController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   ├── rateLimiter.js
│   │   └── validation.js
│   ├── models/
│   │   ├── userModel.js
│   │   ├── documentModel.js
│   │   ├── chatHistoryModel.js
│   │   ├── complianceModel.js
│   │   ├── policyModel.js
│   │   └── bookmarkModel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── chatRoutes.js
│   │   ├── documentRoutes.js
│   │   ├── searchRoutes.js
│   │   ├── policyRoutes.js
│   │   ├── complianceRoutes.js
│   │   ├── bookmarkRoutes.js
│   │   ├── caselawRoutes.js
│   │   ├── userRoutes.js
│   │   └── adminRoutes.js
│   ├── services/
│   │   ├── authService.js
│   │   ├── chatService.js
│   │   ├── documentService.js
│   │   ├── searchService.js
│   │   ├── ollamaService.js
│   │   ├── embeddingService.js
│   │   ├── retrievalService.js
│   │   ├── questionService.js
│   │   ├── policyService.js
│   │   ├── complianceService.js
│   │   ├── userService.js
│   │   └── adminService.js
│   ├── templates/
│   │   ├── policyTemplates.js
│   │   └── complianceTemplates.js
│   ├── utils/
│   │   ├── apiResponse.js
│   │   ├── constants.js
│   │   └── helpers.js
│   └── server.js
├── frontend/
│   ├── css/
│   │   ├── variables.css
│   │   ├── reset.css
│   │   ├── layout.css
│   │   ├── sidebar.css
│   │   ├── navbar.css
│   │   ├── buttons.css
│   │   ├── forms.css
│   │   ├── chat.css
│   │   ├── tables.css
│   │   ├── cards.css
│   │   ├── modals.css
│   │   ├── utilities.css
│   │   ├── responsive.css
│   │   └── dark-mode.css
│   ├── js/
│   │   ├── utils.js
│   │   ├── validators.js
│   │   ├── api.js
│   │   ├── notifications.js
│   │   ├── auth.js
│   │   ├── theme.js
│   │   ├── sidebar.js
│   │   ├── navbar.js
│   │   ├── chat.js
│   │   ├── dashboard.js
│   │   ├── search.js
│   │   ├── policies.js
│   │   ├── compliance.js
│   │   ├── bookmarks.js
│   │   ├── history.js
│   │   ├── caselaw.js
│   │   ├── profile.js
│   │   ├── settings.js
│   │   └── admin.js
│   └── *.html (All pages)
├── chroma_data/
│   └── (ChromaDB persistence)
├── knowledgebase/
│   ├── raw/
│   ├── build/
│   ├── dictionary/
│   └── logs/
├── logs/
├── uploads/
├── .env
├── package.json
├── start_chroma.py
└── ARCHITECTURE.md
```

---

## Security Considerations

### Authentication Security
- **JWT with HMAC-SHA256** for stateless authentication
- **Access tokens** expire in 7 days
- **Refresh tokens** stored securely
- **bcrypt** for password hashing (12 rounds)
- **Rate limiting** on auth endpoints

### Data Security
- **Input validation** on all user inputs
- **XSS protection** via DOMPurify
- **CORS** properly configured
- **Helmet.js** for security headers
- **MongoDB injection** prevention via Mongoose

### Role-Based Access
- **Three-tier role system**: User, Moderator, Admin
- **Admin-only routes** protected by middleware
- **User isolation** for personal data

### Logging & Monitoring
- **Winston** for structured logging
- **Morgan** for HTTP request logging
- **Error tracking** with stack traces

---

## Performance Optimizations

### Database
- **MongoDB indexes** on frequently queried fields
- **Connection pooling** for database connections
- **Query optimization** with projections

### Vector Search
- **ChromaDB** for efficient similarity search
- **Top-k retrieval** (default 5 results)
- **Metadata filtering** for targeted search

### Caching
- **In-memory caching** for frequently accessed data
- **Template caching** for policy/compliance generation

### Frontend
- **Debounced search inputs**
- **Lazy loading** for large datasets
- **Pagination** for list views
- **Skeleton loading** for better UX

---

## Error Handling

### Global Error Handler
```javascript
// Unified error response format
{
  success: false,
  statusCode: 400 | 401 | 403 | 404 | 500,
  message: "Human-readable error message",
  errors: [ { field: "email", message: "Invalid email" } ],
  timestamp: "2024-01-01T00:00:00.000Z"
}
```

### Error Types
| Type | Status Code | Description |
|------|-------------|-------------|
| ValidationError | 400 | Invalid input data |
| UnauthorizedError | 401 | Missing/invalid token |
| ForbiddenError | 403 | Insufficient permissions |
| NotFoundError | 404 | Resource not found |
| InternalError | 500 | Server error |

---

## Monitoring & Logging

### Log Levels
- **error**: Critical errors
- **warn**: Warning conditions
- **info**: Informational messages
- **debug**: Debug information (development only)

### Log Format
```
[2024-01-01T00:00:00.000Z] [INFO] [User: user_id] [Request: GET /chats] - 200 OK
```

### Health Check
```json
{
  "status": "healthy",
  "mongodb": "connected",
  "chromadb": "connected",
  "ollama": "connected",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

---

This architecture document serves as the single source of truth for the LexShield AI system. All design decisions, component responsibilities, and data flows are documented here for reference and future development.