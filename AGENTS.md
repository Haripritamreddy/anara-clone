# AGENTS.md

This file provides guidance to AI agents working in this repository.

## Development Commands

### Frontend (Next.js)
- **Run dev server:** `cd frontend && npm run dev`
- **Build:** `cd frontend && npm run build`
- **Lint:** `cd frontend && npm run lint`
- **Run tests:** No test command found.

### Backend (FastAPI)
- **Run dev server:** `cd backend && uvicorn main:app --reload`
- **Install dependencies:** `pip install -r requirements.txt`

## Code Style Guidelines

- **Frontend:**
  - **Imports:** Use TypeScript path aliases (`@/*`).
  - **Formatting:** Follow Next.js and Prettier defaults.
  - **Types:** Use TypeScript for all new code.
  - **Naming:** Use kebab-case for filenames and camelCase for variables/functions.
  - **Components:** Use Radix UI components from `components/ui`.
- **Backend:**
  - **Formatting:** Follow PEP 8 guidelines.
  - **Types:** Use Python type hints.
  - **Error Handling:** Use FastAPI's dependency injection for handling errors.
  - **Authentication:** Use `get_current_user` dependency for protected endpoints.
