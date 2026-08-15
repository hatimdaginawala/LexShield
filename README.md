# LexShield AI

[![Node.js](https://img.shields.io/badge/Node.js-18.x-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express-4.18.x-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-6.x-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![ChromaDB](https://img.shields.io/badge/ChromaDB-3.0.x-00BFFF?logo=chromadb&logoColor=white)](https://www.trychroma.com/)
[![Ollama](https://img.shields.io/badge/Ollama-Latest-000000?logo=ollama&logoColor=white)](https://ollama.ai/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

LexShield AI is a comprehensive AI-powered legal assistant and cyber incident management platform specializing in Indian Cyber Laws, digital evidence, and compliance.

---

## Table of Contents

- [Overview](#overview)
- [Key Capabilities](#key-capabilities)
- [System Architecture](#system-architecture)
- [End-to-End AI/RAG Workflow](#end-to-end-airag-workflow)
- [Cyber Incident Investigation Workflow](#cyber-incident-investigation-workflow)
- [Digital Evidence Architecture](#digital-evidence-architecture)
- [Chain of Custody](#chain-of-custody)
- [Legal Impact Analysis](#legal-impact-analysis)
- [Risk Assessment](#risk-assessment)
- [Compliance Architecture](#compliance-architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Database Architecture](#database-architecture)
- [API Documentation](#api-documentation)
- [Authentication & Authorization](#authentication--authorization)
- [Security Architecture](#security-architecture)
- [Knowledge Base](#knowledge-base)
- [Installation](#installation)
- [Environment Configuration](#environment-configuration)
- [Running LexShield](#running-lexshield)
- [Testing](#testing)
- [NPM Scripts](#npm-scripts)
- [API Examples](#api-examples)
- [Example Incident Workflow](#example-incident-workflow)
- [Limitations](#limitations)
- [License](#license)
- [Security Disclaimer](#security-disclaimer)
- [Conclusion](#conclusion)

---

## Overview

LexShield AI bridges the gap between legal research, compliance tracking, and technical incident response. It is designed to assist legal professionals, compliance officers, and cybersecurity teams by providing a unified platform to manage cyber incidents, handle digital evidence securely, and evaluate legal risks.

The platform uses **Retrieval-Augmented Generation (RAG)** combined with local LLM inference (Ollama with Llama 3.2 and `nomic-embed-text`) to ground AI answers strictly in official legal documents. This architecture eliminates AI hallucinations regarding case law and regulations. Furthermore, LexShield natively implements specialized modules for incident lifecycle management, cryptographic integrity verification of digital evidence, chain of custody tracking, and formalized risk assessments.

---

## Key Capabilities

### AI & Legal Intelligence
- **Retrieval-Augmented Generation (RAG):** Contextualizes user queries using authoritative documents stored in ChromaDB.
- **Local Inference:** Utilizes Ollama for Llama 3.2 answering and semantic embeddings, ensuring data privacy by keeping all text processing local.
- **Hallucination Prevention:** Answers are explicitly grounded in retrieved sections, complete with citations and confidence scores.

### Cyber Incident Management
- **Incident Lifecycle:** End-to-end tracking of cyber incidents from creation to resolution.
- **Case Assignment:** Assign incidents to specific handlers with priority levels.
- **Investigation Tracking:** Centralized association of evidence, analysis, and risk metrics to a single incident ID.

### Digital Evidence
- **Evidence Management:** Upload and catalog digital artifacts.
- **Integrity Verification:** Server-side calculation and verification of SHA-256 hashes upon upload.
- **Access Controls:** Strict access auditing per evidence file.
- **Metadata Tracking:** Collection method, source location, and original path tracking.

### Chain of Custody
- **Custody Events:** Immutable tracking of evidence possession.
- **Transfers:** Handoff functionality updating the current custodian while preserving the historical log.
- **Auditability:** Complete historical timeline of evidence access and transfer.

### Legal Impact Analysis
- **Incident Analysis:** Translates technical incidents into legal risks using the RAG system.
- **Applicable Laws:** Automatically flags relevant acts and sections (e.g., IT Act, DPDP Act).
- **Obligations & Recommendations:** Generates actionable compliance tasks and potential liability summaries based on the cyber incident.

### Risk Assessment
- **Quantitative Scoring:** Implements a standard Likelihood × Impact formula to generate risk scores (1-25) and associated levels (Low, Medium, High, Critical).
- **Security Controls:** Tracks existing controls, evaluates control gaps, and generates prioritized technical/administrative recommendations.
- **Approval Workflow:** Built-in review and approval process for formal risk assessments.

### Compliance
- **Compliance Checklists:** Evaluates organizational requirements based on industry type and size.
- **Progress Tracking:** Monitors the implementation of mandated controls.

### Legal Research
- **Semantic Search:** Find applicable sections based on conceptual meaning, not just exact keywords.
- **Case Law Lookup:** Specialized retrieval for documented case precedents.
- **Source Grounding:** View the raw text of legal documents directly.

### Policy Management
- **Policy Generation:** Autogenerates standard organizational policies referencing appropriate legal sections.
- **Version Control:** Maintains historical iterations of organizational policies.

### Administration & Security
- **Role-Based Access Control (RBAC):** Native multi-tier user authorization (Admin, User).
- **Authentication:** Token-based security (JWT) and bcrypt password hashing.
- **System Audit:** Comprehensive request logging using Winston and Morgan.
- **Rate Limiting:** Prevents API abuse via express-rate-limit.

---

## System Architecture

```mermaid
flowchart TD
    User([User / Browser]) --> Frontend[Vanilla HTML/JS/CSS Frontend]
    Frontend --> Express[Express.js API Backend]
    
    subgraph Express Backend
        Auth[Auth & Authorization]
        Controllers[Controllers]
        Services[Business Logic Services]
        
        Auth --> Controllers
        Controllers --> Services
    end
    
    Express --> Auth
    
    subgraph Data Layer
        Services --> Mongo[(MongoDB)]
        Services --> Chroma[(ChromaDB)]
    end
    
    subgraph AI Layer
        Services <--> Ollama[Ollama Local LLM]
        Ollama --> Llama[Llama 3.2]
        Ollama --> Embed[nomic-embed-text]
    end
```

---

## End-to-End AI/RAG Workflow

The system employs a strict pipeline to prevent LLM hallucination:

1. **Question Processing:** User submits a legal query.
2. **Embedding Generation:** The system converts the text query into a vector using Ollama's `nomic-embed-text`.
3. **ChromaDB Retrieval:** The vector is searched against the pre-indexed legal document embeddings in ChromaDB.
4. **Relevant Legal Context:** The top *K* most semantically similar text chunks are retrieved.
5. **Prompt Construction:** A prompt is built wrapping the user's query with the exact text of the retrieved legal chunks.
6. **Answer Generation:** The Llama 3.2 model analyzes the prompt context and formulates a response.
7. **Source Grounding:** The API returns the response accompanied by a calculated confidence score and the exact section/act citations from the retrieval step.

---

## Cyber Incident Investigation Workflow

LexShield AI unifies the technical and legal response workflows:

```mermaid
flowchart TD
    Incident(Incident Reported) --> Case[Create Incident Case]
    Case --> Ev[Upload Evidence]
    Ev --> Hash[Generate SHA-256 Hash]
    Hash --> Custody[Log Chain of Custody Event]
    
    Custody --> Legal[Execute Legal Impact Analysis]
    Custody --> Risk[Execute Risk Assessment]
    
    Legal --> RAG[Query RAG KB for Applicable Laws]
    Risk --> Score[Calculate Likelihood x Impact]
    
    RAG --> Rec1[Determine Legal Obligations]
    Score --> Rec2[Identify Control Gaps]
    
    Rec1 --> Report([Final Incident Report])
    Rec2 --> Report
```

---

## Digital Evidence Architecture

Digital evidence handling strictly separates the file binary from its metadata and integrity guarantees:
- **Storage:** Files are saved to the server filesystem (or configured block storage).
- **Integrity Verification:** A SHA-256 hash is calculated server-side during the file stream. The hash is saved to the database.
- **Verification:** Subsequent integrity checks recalculate the file hash and compare it against the stored value. A mismatch flags the evidence status as `corrupted`.
- **Authorization:** Only authenticated users linked to the specific incident or possessing admin rights can access the evidence records.

---

## Chain of Custody

Every piece of evidence requires a custodian. The system enforces tracking through the `chainOfCustodyModel`.

**Workflow:**
1. **Collection:** Evidence is uploaded, creating an initial custody event tied to the uploader.
2. **Transfer:** If evidence must be analyzed by another party, a new custody transfer event is recorded.
3. **Immutability:** Custody events are append-only. The system records the user, timestamp, and purpose of transfer.

---

## Legal Impact Analysis

Legal analysis transforms a raw cyber incident into an actionable legal brief. 

- **Incident Context:** The technical facts (e.g., "Ransomware on customer DB") are ingested.
- **RAG Retrieval:** LexShield searches the indexed knowledge base (e.g., DPDP Act, IT Act) for provisions regarding data breaches and notification timelines.
- **LLM Processing:** The local LLM synthesizes the incident facts against the retrieved text.
- **Output:** The controller returns structured sections identifying: Applicable Laws, Deadlines, Legal Obligations, and Recommended Actions.

*Note: The model does not invent laws; it acts strictly as an analytical engine over the retrieved legal database.*

---

## Risk Assessment

Risk is quantified formally to prioritize remediation:

- **Methodology:** `Risk Score = Likelihood (1-5) × Impact (1-5)`
- **Levels:** 
  - 1-8: Low
  - 9-14: Medium
  - 15-19: High
  - 20-25: Critical
- **Control Gaps:** Evaluates missing security controls against required frameworks.
- **Recommendations:** Generates technical/administrative actions with assigned priorities, effort levels, and timelines.

---

## Compliance Architecture

Compliance is evaluated both at the organization level and dynamically during incidents:

- **Organizational Compliance:** Generates boilerplate checklists specific to the user's organization type (e.g., Startup, Hospital), tracking progress against expected policies.
- **Incident-Specific Compliance:** Post-incident evaluations measure if the breach violated specific compliance rules (e.g., 6-hour CERT-In reporting window), feeding directly into the legal obligations model.

---

## Technology Stack

| Layer | Technology | Purpose |
|------|------|------|
| **Frontend** | HTML5, CSS3, Vanilla JS | Client interface and rendering |
| **Backend** | Node.js, Express.js | Core API and business logic |
| **Primary Database** | MongoDB / Mongoose | Relational data, schemas, state |
| **Vector Database** | ChromaDB | High-performance embedding search |
| **AI Runtime** | Ollama | Local execution of LLMs |
| **LLM Model** | Llama 3.2 | Text generation and analysis |
| **Embeddings** | nomic-embed-text | Semantic vectorization of text |
| **Authentication** | JWT, bcryptjs | Secure login and hashing |
| **Security** | Helmet, express-rate-limit | HTTP header protection, DDoS mitigation |

---

## Project Structure

```text
lexshield-ai/
├── backend/
│   ├── config/            # DB, env, and logger configuration
│   ├── controllers/       # Route handlers (Auth, Incident, Evidence, Risk, etc.)
│   ├── knowledgebase/     # Raw legal texts and JSON metadata
│   ├── middleware/        # JWT auth, rate limits, error handling
│   ├── models/            # Mongoose schemas (IncidentCase, ChainOfCustody, etc.)
│   ├── routes/            # Express route definitions
│   ├── scripts/           # Knowledge base ingestion and build scripts
│   ├── services/          # Business logic (Ollama, ChromaDB integrations)
│   ├── utils/             # Helper constants and formatters
│   └── server.js          # Express entry point
├── frontend/
│   ├── css/               # Vanilla stylesheets
│   ├── js/                # Vanilla JavaScript modules
│   └── *.html             # Client-side views (dashboard, chat, incidents, etc.)
└── README.md
```

---

## Database Architecture

Major MongoDB collections include:

- **User:** Authentication credentials, roles, and profile data.
- **Document:** Metadata for ingested legal PDFs/texts.
- **IncidentCase:** High-level wrapper for a cyber event (status, severity, description).
- **Evidence:** Cryptographic hashes, file metadata, and incident references.
- **ChainOfCustody:** Immutable log linking users, evidence, and transfer timestamps.
- **LegalAnalysis:** RAG-backed analysis linking incidents to applicable laws and obligations.
- **RiskAssessment:** Likelihood/impact matrices, control gaps, and mitigation tracking.
- **Compliance / Policy:** Organizational templates and progress metrics.
- **ChatHistory / Bookmark:** RAG conversational context and saved answers.

---

## API Documentation

The REST API utilizes standard HTTP verbs and JSON payloads. 

### Selected Endpoints:

#### Incidents
- `POST /api/v1/incidents` - Create a new incident case.
- `GET /api/v1/incidents/:id` - Retrieve incident details.

#### Evidence & Custody
- `POST /api/v1/evidence` - Upload evidence (generates SHA-256).
- `POST /api/v1/evidence/:id/verify` - Recalculate hash and verify integrity.
- `POST /api/v1/chain-of-custody` - Transfer evidence to a new custodian.

#### Analysis & Risk
- `POST /api/v1/legal-analysis` - Generate a legal brief from incident data.
- `POST /api/v1/risk-assessments` - Submit a formal risk assessment.

#### AI & Search
- `POST /api/v1/questions` - Submit a natural language legal query.
- `POST /api/v1/search` - Perform a semantic search against the knowledge base.

---

## Authentication & Authorization

LexShield implements strict Role-Based Access Control (RBAC):

1. **Login:** User submits credentials to the Auth controller.
2. **Hashing:** Passwords are verified using `bcryptjs`.
3. **JWT Issue:** A signed JSON Web Token is returned.
4. **Middleware:** All protected routes require the JWT via the `Authorization: Bearer` header.
5. **Roles:** Specific controllers check user roles (e.g., Admin) before permitting actions like document ingestion or system configuration changes.

---

## Security Architecture

The platform embeds security at multiple levels:
- **Helmet:** Enforces secure HTTP headers (HSTS, NoSniff, XSS protection).
- **CORS:** Configurable Cross-Origin Resource Sharing restrictions.
- **Rate Limiting:** IP-based request rate limiting mitigates brute-force and DoS attacks.
- **Input Validation:** Middleware powered by `express-validator` sanitizes incoming payloads.
- **File Validation:** Multer restricts uploads to safe mime-types and file sizes.
- **Evidence Integrity:** Server-side SHA-256 enforces non-repudiation of uploaded artifacts.

---

## Knowledge Base

The intelligence of LexShield relies on its legal knowledge base. 
- **Ingestion:** Raw legal texts (e.g., IT Act, DPDP Act) are processed via PDF extraction.
- **Structuring:** Text is chunked into logical sections and rules.
- **Enrichment:** Scripts generate keywords, discover relationships, and map compliance rules.
- **Vectorization:** `nomic-embed-text` creates semantic embeddings for every chunk.
- **Retrieval:** ChromaDB serves these vectors during RAG execution.

---

## Installation

### Prerequisites
- Node.js (v18.x or higher)
- MongoDB (v6.x or higher)
- ChromaDB (v3.0 or higher)
- Ollama (running locally with `llama3.2` and `nomic-embed-text` pulled)

### Setup
1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/lexshield-ai.git
   cd lexshield-ai
   ```
2. **Install Backend Dependencies:**
   ```bash
   cd backend
   npm install
   ```
3. **Pull Local Models (Ensure Ollama is running):**
   ```bash
   ollama run llama3.2
   ollama pull nomic-embed-text
   ```

---

## Environment Configuration

Create a `.env` file in the `backend` directory:

| Variable | Purpose | Required |
|------|------|------|
| `PORT` | API Server Port (Default: 3000) | No |
| `MONGO_URI` | Connection string for MongoDB | Yes |
| `JWT_SECRET` | Secret key for token signing | Yes |
| `CHROMADB_URL` | URL for the ChromaDB service | Yes |
| `OLLAMA_URL` | URL for the Ollama API | Yes |

*Example `.env` snippet:*
```env
PORT=3000
MONGO_URI=mongodb://localhost:27017/lexshield
JWT_SECRET=your_super_secret_key_change_in_production
CHROMADB_URL=http://localhost:8000
OLLAMA_URL=http://localhost:11434
```

---

## Running LexShield

1. **Start MongoDB and ChromaDB** according to your environment.
2. **Start Ollama** in the background.
3. **Build the Knowledge Base (first run only):**
   ```bash
   cd backend
   npm run build-knowledgebase
   npm run ingest
   ```
4. **Start the Backend Server:**
   ```bash
   npm run dev
   ```
5. **Serve the Frontend:**
   Use any basic HTTP server from the `frontend` directory (e.g., `npx serve`, Live Server, or Python `http.server`).

---

## Testing

LexShield uses Jest for backend testing.

```bash
cd backend
npm run test
```
*Note: Ensure environment variables point to a test database to prevent overwriting production data.*

---

## NPM Scripts

| Script | Command | Purpose |
|------|------|------|
| `start` | `node server.js` | Starts production server |
| `dev` | `nodemon server.js` | Starts server with auto-reload |
| `test` | `jest` | Runs test suites |
| `lint` | `eslint .` | Runs code linter |
| `format` | `prettier --write .` | Formats codebase |
| `build-knowledgebase` | `node scripts/buildKnowledgeBase.js --full` | Orchestrates complete knowledge base enrichment |
| `ingest` | `node scripts/ingestKnowledgeBase.js` | Pushes enriched data to Mongo/ChromaDB |

---

## API Examples

### Create a New Incident
```json
POST /api/v1/incidents
{
  "title": "Unauthorized DB Access",
  "description": "Suspicious login from external IP querying customer table.",
  "severity": "high",
  "status": "open"
}
```

### Run Legal Analysis
```json
POST /api/v1/legal-analysis
{
  "incidentId": "64a7c8f...98b",
  "query": "Identify legal liabilities regarding customer data exposure under Indian law."
}
```

---

## Example Incident Workflow

*Scenario: Ransomware attack encrypting internal financial records.*

1. **Incident Created:** Security analyst creates case `INC-001`.
2. **Evidence Uploaded:** A memory dump of the infected server is uploaded. LexShield immediately hashes the file and returns a SHA-256 footprint.
3. **Custody Recorded:** Analyst transfers the evidence object in the system to the Lead Forensics Officer. An immutable event is logged.
4. **Legal Analysis:** The legal team triggers an analysis on `INC-001`. The RAG pipeline queries ChromaDB, retrieves relevant clauses from the IT Act regarding ransomware, and generates a brief indicating 72-hour reporting obligations.
5. **Risk Assessment:** A manager drafts a formal assessment, calculating Likelihood (4) × Impact (5) = Score 20 (Critical). Control gaps (e.g., missing EDR) are logged with recommendations.
6. **Report:** The comprehensive view of the incident, evidence integrity, legal exposure, and technical risk is exported for stakeholders.

---

## Limitations

- **Hardware Requirements:** Local inference via Ollama (especially Llama 3.2) requires significant RAM and CPU/GPU resources. Latency is entirely dependent on the host machine.
- **Knowledge Base Scope:** The legal analysis is strictly constrained by the documents currently ingested in the system. The model cannot reason about laws it has not indexed.
- **Vector Search Accuracy:** Semantic search results depend heavily on the quality of the `nomic-embed-text` embeddings and the chunking strategy used during ingestion.

---

## License

This project is licensed under the **MIT License**.

See the [LICENSE](LICENSE) file for the full license text.

Third-party dependencies and libraries retain their respective licenses.

---

## Security Disclaimer

**LexShield AI is intended for authorized use only.** 
- Evidence should only be uploaded to this platform when the user has explicit authorization and a legal right to possess and analyze the data.
- Incident investigations must be conducted in accordance with applicable laws and internal organizational policies. 
- The AI-assisted legal analysis is a research and aggregation tool utilizing RAG technology; **it does not constitute, and should not replace, qualified legal advice.**

---

## Conclusion

LexShield AI stands apart by tightly coupling cybersecurity incident response with legal compliance and evidence integrity. By moving beyond a simple conversational bot, it leverages local AI inference and cryptographic verification to provide an end-to-end platform capable of handling the legal and technical complexities of modern cyber investigations safely and privately.
