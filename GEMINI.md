# GEMINI.md

This file provides guidance to Qwen Code (qwen.com/code) when working with code in this repository.

## Project Overview

This is an AI-powered learning platform with a full-stack architecture consisting of a Next.js frontend and FastAPI backend. The application implements document ingestion (files/URLs), vector embeddings with Gemini, Pinecone vector storage, and RAG-based chat functionality.

**Technology Stack:**
- **Frontend:** Next.js 15, React 19, TypeScript, Tailwind CSS, NextAuth.js, Radix UI components
- **Backend:** Python FastAPI, Gemini embeddings, Pinecone vector database, MarkItDown for document processing
- **Authentication:** NextAuth.js with JWT tokens passed to backend

## Development Commands

### Frontend (Next.js)
```bash
cd frontend
npm run dev          # Start development server with Turbopack
npm run build        # Build for production  
npm start            # Start production server
npm run lint         # Run ESLint
```

### Backend (FastAPI)
```bash
cd backend
# Create virtual environment first: python -m venv .venv
# Activate: source .venv/bin/activate (macOS/Linux) or .venv\\Scripts\\activate (Windows)
pip install -r requirements.txt
uvicorn main:app --reload    # Start development server
```

## Architecture

### Project Structure
```
/
├── frontend/           # Next.js application
│   ├── app/           # App Router pages
│   │   ├── api/auth/  # NextAuth.js configuration
│   │   ├── new/       # Main authenticated dashboard
│   │   ├── folder/[id]/ # Chat interface for specific folders
│   │   └── page.tsx   # Landing page
│   ├── components/    # Reusable UI components (Radix-based)
│   ├── lib/          # Utilities and shared functions
│   └── types/        # TypeScript type definitions
├── backend/          # FastAPI application
│   ├── main.py       # FastAPI app with ingestion endpoints
│   ├── auth.py       # Authentication middleware for NextAuth tokens
│   └── requirements.txt
└── plan.md          # Detailed project implementation plan
```

### Authentication Flow
- NextAuth.js handles frontend authentication
- JWT tokens are passed via Authorization header to backend
- Backend validates tokens using `get_current_user` dependency
- Multi-tenancy implemented via user namespaces in Pinecone

### Data Pipeline
1. **Ingestion**: Files/URLs → MarkItDown → Text chunks
2. **Embedding**: Gemini embedding model (`gemini-embedding-001`)
3. **Storage**: Pinecone vector database with user namespaces
4. **Retrieval**: Query embedding → Pinecone search → Context for LLM

### Key Endpoints
- `POST /ingest/url`: Process URLs for document ingestion
- `POST /ingest/file`: Upload and process files
- Backend serves at default FastAPI port with CORS configured for localhost:3000

## Important Implementation Notes

- The frontend uses App Router with TypeScript paths configured (`@/*`)
- Authentication protects routes via Next.js middleware
- Pinecone index: `anara-clone-index` with 3072-dimensional embeddings
- Environment variables needed: `GEMINI_API_KEY`, `PINECONE_API_KEY`, `NEXTAUTH_SECRET`
- File uploads use multipart/form-data, URL ingestion uses JSON
- Vector storage includes metadata for `user_id`, `folder_id`, `document_title`, `chunk_text`

## Development Workflow

1. Start backend server first: `cd backend && uvicorn main:app --reload`
2. Start frontend server: `cd frontend && npm run dev`
3. Frontend development server runs on http://localhost:3000
4. Backend API available at http://localhost:8000

When making changes, always run `npm run lint` in the frontend directory to ensure code quality.

## Backend API Details

The FastAPI backend provides the following endpoints:

1. **POST /ingest/url** - Process URLs for document ingestion
   - Takes a list of URLs and a folder_id
   - Converts URLs to markdown using MarkItDown
   - Chunks content intelligently
   - Generates embeddings using Gemini
   - Stores vectors in Pinecone with user namespace

2. **POST /ingest/file** - Upload and process files
   - Handles file uploads via multipart/form-data
   - Converts files to markdown using MarkItDown
   - Chunks content intelligently
   - Generates embeddings using Gemini
   - Stores vectors in Pinecone with user namespace

3. **DELETE /folders/{folder_id}** - Delete a folder and all its content
   - Removes all vectors associated with a folder from Pinecone

4. **GET /** - Health check endpoint

Authentication is handled by the `get_current_user` dependency which validates JWT tokens from NextAuth.js.

## Frontend Structure

The Next.js frontend uses the App Router and includes:

- Authentication via NextAuth.js middleware
- Protected routes (like `/new`) that require authentication
- Dashboard interface for managing documents
- Folder-based organization of ingested content
- Chat interface for RAG-based querying of documents