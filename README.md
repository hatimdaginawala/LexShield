# LexShield AI

A production-ready AI-powered legal assistant specializing in Indian Cyber Laws using Retrieval-Augmented Generation (RAG) with ChromaDB as the vector database.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Database Setup](#database-setup)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Modules](#modules)
- [Testing](#testing)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

LexShield AI is an advanced AI-powered legal assistant purpose-built for Indian Cyber Laws. Leveraging Retrieval-Augmented Generation (RAG), the system ensures every answer is grounded in official legal documents rather than relying on the AI's internal knowledge. This approach eliminates hallucinations and delivers accurate, verifiable, and citable legal information.

The platform functions as a sophisticated legal research assistant, enabling users to pose natural language questions and receive structured responses complete with citations, explanations, and references to relevant legal provisions.

### Key Principles

- Answer only using retrieved legal documents
- Never fabricate laws, punishments, or sections
- Always provide citations and references
- Include educational disclaimers
- Provide confidence scores for answers

---

## Features

### AI Chatbot

| Feature | Description |
|---------|-------------|
| Natural Language Processing | Ask legal questions in plain English |
| Context-Aware Conversations | Maintains conversation context |
| Conversation Memory | Remembers previous interactions |
| Follow-up Support | Handles multi-turn conversations |
| Source-Based Answers | Answers only from retrieved documents |
| Hallucination-Free | No fabricated legal information |

### Legal Research

| Feature | Description |
|---------|-------------|
| Semantic Search | AI-powered relevance ranking |
| Section-Based Search | Search by section number |
| Act-Based Search | Filter by specific Acts |
| Keyword Search | Search by legal keywords |
| Topic Search | Browse by legal topics |
| Case Name Search | Find cases by name |
| Citation Search | Search by legal citations |
| Original Text View | View complete legal text |
| AI Explanations | Simplified explanations |

### Section-wise Citations

Every answer includes:
- Applicable Act
- Section Number
- Legal Heading
- Plain Language Explanation
- Original Legal Text
- Page Number (if available)
- Source Document
- Confidence Score

### Case Law Lookup

- Search case laws
- Retrieve summaries
- Show important observations
- Show legal principles
- Link related Acts
- Link related Sections

### Legal Document Search

- Search uploaded documents
- Search Government Notifications
- Search Circulars
- Search CERT Advisories
- Search College Notes
- Filter by document type

### Compliance Checklist Generator

Generate compliance checklists for:
- Companies
- Educational Institutions
- Small Businesses
- Startups
- Government Offices
- Hospitals
- Banks
- NGOs
- E-commerce Platforms
- Cloud Providers

### Organization Policy Generator

Generate policies including:
- Cybersecurity Policy
- Password Policy
- Data Protection Policy
- Incident Response Policy
- Acceptable Use Policy
- Privacy Policy
- Remote Work Policy
- Bring Your Own Device Policy
- Access Control Policy
- Email Policy
- Mobile Device Policy
- Cloud Security Policy

### Chat History

- Save conversations
- Delete conversations
- Search conversations
- Resume previous chats
- Export chats as markdown
- Pin/Archive chats

### Bookmarks

- Bookmark important answers
- Bookmark legal sections
- Bookmark case laws

### Admin Dashboard

- Upload legal documents
- Delete legal documents
- Rebuild vector index
- View indexed documents
- View system statistics
- Manage users
- Manage roles
- View AI usage analytics

### Document Upload & Auto-Ingestion

- Upload JSON document files
- Automatic validation
- Automatic embedding generation
- Automatic ChromaDB indexing
- Duplicate detection and handling
- Batch processing support

### Knowledge Base Enrichment

- Automatic keyword generation
- Semantic search term generation
- Relationship discovery
- Compliance checklist generation
- Security controls mapping
- Industry detection
- Severity scoring
- Real-world example generation
- User question generation
- Optimized embedding text

---

## Technology Stack

### Frontend
- HTML5
- CSS3
- JavaScript (Vanilla/React)

### Backend
- Node.js (v18+)
- Express.js (v4.18+)
- CommonJS modules
- MVC Architecture

### Authentication
- JWT (JSON Web Tokens)
- bcrypt for password hashing
- Role-based access control (Admin, User, Moderator)

### Database
- MongoDB (v6+)
- Mongoose ODM

### Vector Database
- ChromaDB (v1.5+)
- HTTP API (Flask server)

### AI & Machine Learning
- Ollama (LLM runtime)
- Llama 3.2 (Language Model)
- nomic-embed-text (Embedding Model)

### PDF Processing
- pdf-parse
- Custom text extraction

### Security
- Helmet.js for security headers
- CORS configuration
- Rate limiting
- Input validation
- Centralized error handling

### Logging
- Winston for application logging
- Morgan for HTTP request logging

---

## System Architecture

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

---

## Prerequisites

### System Requirements

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| CPU | 4 cores | 8+ cores |
| RAM | 16 GB | 32 GB |
| Storage | 50 GB | 100 GB+ |
| GPU | - | NVIDIA 8GB+ VRAM |

### Operating System Support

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
ollama pull llama3.2
ollama pull nomic-embed-text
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

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 5000 |
| `NODE_ENV` | Environment mode | development |
| `MONGODB_URI` | MongoDB connection string | Required |
| `JWT_SECRET` | JWT signing secret | Required |
| `OLLAMA_HOST` | Ollama service URL | http://127.0.0.1:11434 |
| `CHROMA_HOST` | ChromaDB service URL | http://127.0.0.1:8001 |
| `CHROMA_COLLECTION` | ChromaDB collection name | cyberlaw |
| `MAX_FILE_SIZE` | Max upload file size (bytes) | 10485760 |
| `RATE_LIMIT_MAX` | Max requests per window | 100 |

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

## Running the Application

### Start All Services

The application requires three services running simultaneously:

#### Terminal 1: ChromaDB Server

```bash
cd backend
python start_chroma.py
```

Expected output:
```
==================================================
  ChromaDB Server Starting...
==================================================
  Data: ./chroma_data
  URL: http://localhost:8001
  Collection: cyberlaw
==================================================
 * Running on http://127.0.0.1:8001
```

#### Terminal 2: Ollama

```bash
ollama serve
```

Expected output:
```
Listening on [::]:11434 (version 0.x.x)
```

#### Terminal 3: Node.js Server

```bash
cd backend
npm run dev
```

Expected output:
```
Environment variables validated successfully
MongoDB connected
ChromaDB HTTP service initialized at http://127.0.0.1:8001
Ollama available (Model: nomic-embed-text)
================================================================
LexShield AI v2.0.0
Server running on port 5000
Environment: development
API Version: v1
Health: http://localhost:5000/health
API Docs: http://localhost:5000/api/v1
================================================================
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

---

## API Documentation

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/auth/register` | Register new user |
| `POST` | `/api/v1/auth/login` | Login user |
| `POST` | `/api/v1/auth/refresh` | Refresh JWT token |
| `POST` | `/api/v1/auth/logout` | Logout user |
| `GET` | `/api/v1/auth/verify/:token` | Verify email |
| `POST` | `/api/v1/auth/forgot-password` | Request password reset |
| `POST` | `/api/v1/auth/reset-password` | Reset password |

### Document Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/documents` | Get all documents (paginated) |
| `GET` | `/api/v1/documents/:id` | Get document by ID |
| `GET` | `/api/v1/documents/types` | Get document types |
| `GET` | `/api/v1/documents/acts` | Get all Acts |
| `GET` | `/api/v1/documents/acts/:actName/sections` | Get sections by Act |
| `GET` | `/api/v1/documents/statistics` | Get document statistics |
| `POST` | `/api/v1/documents/upload` | Upload JSON documents (Admin) |
| `GET` | `/api/v1/documents/uploads/status` | Get upload status (Admin) |
| `DELETE` | `/api/v1/documents/clear/all` | Clear all documents (Admin) |

### Question Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/questions/ask` | Ask a legal question |
| `POST` | `/api/v1/questions/related` | Get related documents |
| `POST` | `/api/v1/questions/suggestions` | Get follow-up suggestions |

### Search Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/search` | Semantic search |
| `GET` | `/api/v1/search/suggestions/:query` | Get search suggestions |
| `GET` | `/api/v1/search/filters` | Get search filters |
| `GET` | `/api/v1/search/section/:actName/:section` | Search by section |
| `GET` | `/api/v1/search/act/:actName` | Search by Act |
| `GET` | `/api/v1/search/keyword/:keyword` | Search by keyword |
| `POST` | `/api/v1/search/advanced` | Advanced search |

### Chat Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/chats` | Get all chats |
| `GET` | `/api/v1/chats/stats` | Get chat statistics |
| `GET` | `/api/v1/chats/search/:query` | Search chats |
| `POST` | `/api/v1/chats` | Create new chat |
| `GET` | `/api/v1/chats/:id` | Get single chat |
| `POST` | `/api/v1/chats/:id/messages` | Send message |
| `PUT` | `/api/v1/chats/:id/archive` | Archive/unarchive chat |
| `PUT` | `/api/v1/chats/:id/pin` | Pin/unpin chat |
| `PUT` | `/api/v1/chats/:id/title` | Update chat title |
| `DELETE` | `/api/v1/chats/:id` | Delete chat |
| `GET` | `/api/v1/chats/:id/export` | Export chat as markdown |

### Compliance Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/compliance/types` | Get organization types |
| `GET` | `/api/v1/compliance` | Get user's checklists |
| `POST` | `/api/v1/compliance/generate` | Generate checklist |
| `GET` | `/api/v1/compliance/:id` | Get single checklist |
| `PUT` | `/api/v1/compliance/:id/items/:itemId` | Update item status |
| `POST` | `/api/v1/compliance/:id/items` | Add item |
| `DELETE` | `/api/v1/compliance/:id/items/:itemId` | Remove item |
| `GET` | `/api/v1/compliance/:id/export` | Export checklist |
| `DELETE` | `/api/v1/compliance/:id` | Delete checklist |

### Policy Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/policies/templates` | Get policy templates |
| `GET` | `/api/v1/policies/templates/:type` | Get specific template |
| `GET` | `/api/v1/policies` | Get user's policies |
| `POST` | `/api/v1/policies/generate` | Generate policy |
| `GET` | `/api/v1/policies/:id` | Get single policy |
| `PUT` | `/api/v1/policies/:id` | Update policy |
| `PUT` | `/api/v1/policies/:id/sections/:index` | Update section |
| `POST` | `/api/v1/policies/:id/sections` | Add section |
| `DELETE` | `/api/v1/policies/:id/sections/:index` | Remove section |
| `GET` | `/api/v1/policies/:id/export` | Export policy |
| `DELETE` | `/api/v1/policies/:id` | Delete policy |

### Admin Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/admin/stats` | System statistics |
| `GET` | `/api/v1/admin/documents` | All documents |
| `POST` | `/api/v1/admin/documents/upload` | Upload document |
| `DELETE` | `/api/v1/admin/documents/:id` | Delete document |
| `POST` | `/api/v1/admin/rebuild-index` | Rebuild ChromaDB index |
| `GET` | `/api/v1/admin/users` | Get users |
| `PUT` | `/api/v1/admin/users/:id/role` | Update user role |
| `PUT` | `/api/v1/admin/users/:id/status` | Update user status |
| `DELETE` | `/api/v1/admin/users/:id` | Delete user |
| `GET` | `/api/v1/admin/settings` | Get settings |
| `PUT` | `/api/v1/admin/settings` | Update settings |
| `GET` | `/api/v1/admin/logs` | View system logs |

---

## Modules

### Module 1: Project Initialization & Core Setup
Express server configuration, MongoDB connection, environment validation, logging, error handling, rate limiting, health checks.

### Module 2: PDF Parsing & Knowledge Base Ingestion
PDF text extraction, semantic chunking, document validation, MongoDB storage, ChromaDB vector indexing.

### Module 3: Chat History & Conversation Management
Chat creation, message history, context preservation, chat search, export functionality.

### Module 4: Search & Legal Research
Semantic search with embeddings, section-based search, act-based search, keyword search, advanced filters.

### Module 5: Compliance Checklist Generator
10+ organization types, customizable items, progress tracking, export functionality.

### Module 6: Organization Policy Generator
12+ policy types, custom sections, version control, export as markdown/JSON.

### Module 7: Document Upload & Auto-Ingestion
JSON validation, batch processing, duplicate detection, automatic embedding, status tracking.

### Module 8: Knowledge Base Enrichment Pipeline
Keyword generation, search term generation, relationship discovery, compliance mapping, security controls, industry detection, severity scoring, example generation, question generation, optimized embedding text.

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

---

**Documentation Version**: 2.0.0
**Last Updated**: August 2026
