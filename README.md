# New RAG Model (Production-Grade Document Chat Engine)

A production-grade Retrieval-Augmented Generation (RAG) system built with **React, Vite, Node.js, Express, PostgreSQL, Redis (BullMQ), ChromaDB, and Google Gemini API (gemini-flash-latest)**.

## 🚀 Features

- **Document Parsing**: Support for PDF, DOCX, TXT, and Markdown files.
- **Sliding-Window Chunking**: Sentence-boundary aware chunking to preserve logical flow.
- **Embedding Generation**: Batch embedding generation utilizing `gemini-embedding-001`.
- **Hybrid Retrieval**: Joins Semantic Search (ChromaDB vector distances) and Lexical Search (PostgreSQL Full-Text Search) using **Reciprocal Rank Fusion (RRF)**.
- **SSE Streaming**: Real-time Server-Sent Events streaming of grounded answers.
- **Multi-user Isolation**: Fully isolated contexts and document access per user account.
- **Task Queue & Caching**: BullMQ queuing for upload processing, and Redis caching for repeated questions.

---

## 🛠️ Architecture

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Zustand, Framer Motion, Lucide.
- **Backend**: Node.js, Express, Prisma, PostgreSQL, Redis, ChromaDB.
- **AI Core**: Google Gen AI SDK (`@google/genai`), Gemini 1.5 Flash (`gemini-flash-latest`), Gemini Embedding (`gemini-embedding-001`).

---

## 💻 Quick Start

### 1. Prerequisites
- Node.js (v18+)
- Docker Desktop (active)

### 2. Configure Environment Variables
Create a `.env` file in the `backend/` directory:
```env
PORT=5000
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
GEMINI_MODEL=gemini-flash-latest
EMBEDDING_MODEL=gemini-embedding-001
CHROMA_URL=http://localhost:8000
DATABASE_URL=postgresql://postgres:password@localhost:5432/rag?schema=public
REDIS_URL=redis://localhost:6379
JWT_SECRET=supersecretjwtkey987654321
TOP_K=5
CHUNK_SIZE=1000
CHUNK_OVERLAP=200
```

### 3. Spin Up Infrastructure (Docker)
In the `backend/` directory, boot the database, vector store, and queue containers:
```bash
docker-compose up -d
```

### 4. Database Setup
Initialize the database tables:
```bash
npx prisma generate
npx prisma db push
```

### 5. Launch Servers
- **Backend**: Run `npm run dev` in `backend/`
- **Frontend**: Run `npm run dev` in `rag-frontend/`
