# OFA — Optimize For Application

## Overview
OFA (Optimize For Application) is a lightweight, stateless web utility designed to optimize personal resumes against specific job descriptions. By leveraging AI to suggest tailored, ATS-compliant enhancements, OFA guarantees professional typography, strict page limits, and high-fidelity PDF exports—all without requiring user accounts or permanent storage.

## Key Features
- **Resume Parsing:** Upload PDF/DOCX or paste raw text to generate a structured, editable resume model.
- **Structured Resume Editing:** Edit line-by-line with granular control over resume structure, section layout, and bullets.
- **AI Optimization:** Suggests targeted improvements for wording, impact, and missing keywords based on the Job Description.
- **Gemini + OpenRouter Fallback:** Reliable server-side AI routing guarantees continuous service.
- **Recommendation Workspace:** Interactively accept, reject, or manually edit AI-proposed changes.
- **Live A4 Preview:** Visualizes how the resume fits exactly onto a single A4 page in real-time.
- **Final Review:** Summarizes all modifications and scores before allowing an export.
- **One-Page PDF Export:** Enforces a strict 1-page limit, dynamically compacting spacing to fit content without clipping.
- **Hyperlink Preservation:** Retains clickable GitHub, LinkedIn, email, and portfolio links in the generated PDF.
- **Session Persistence Across Refresh:** Safely preserves your active resume editing session in your browser if you accidentally reload the page.

## Architecture
- **Frontend:** React, Vite, Tailwind CSS. Manages complex interactive state, page-fit mathematics, and session continuity.
- **Backend:** Node.js, Express. Handles resume parsing, AI provider routing, and strictly validated PDF generation via PDFKit.
- **AI Provider Layer:** Server-side abstraction protecting API keys and providing fallback execution if a primary model fails.
- **Stateless Architecture:** 
  - **NO Database** (No MongoDB, PostgreSQL, or Redis).
  - **NO Authentication** (No logins or user accounts).
  - **NO Permanent Resume Storage** (Uploads are processed in-memory and discarded).
  - **Browser Session State:** Persistence is handled solely by the client's `sessionStorage`, disappearing when the tab is closed.

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, Lucide React (Icons).
- **Backend:** Node.js 24, Express, PDFKit, pdf-parse, Mammoth, Multer.
- **Testing:** Node.js native test runner (`node:test`), Playwright (E2E E2E testing), Supertest (HTTP assertions).

## Project Structure
```text
OFA/
├── client/              # React Frontend Workspace
│   ├── src/             # UI Components, Hooks, Utils
│   └── package.json     
├── server/              # Express Backend Workspace
│   ├── src/             # Controllers, Services, PDF Engine
│   ├── test/            # Backend and E2E Tests
│   └── package.json     
└── package.json         # Root Workspace Configuration
```

## Requirements
- **Node.js:** v18.x or higher (v24.17.0+ recommended for native test runner).
- **npm:** v9.x or higher.
- **Browser:** Modern web browser supporting ES modules and `sessionStorage`.

## Installation
1. Clone the repository: `git clone <repository-url> && cd OFA`
2. Install workspace dependencies: `npm install`
3. Configure environment variables (see below).

## Environment Variables
The application requires variables in both the `server` and `client` directories. Never commit actual API keys.

**Backend (`server/.env`):**
```env
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
TRUST_PROXY=false
AI_GLOBAL_MAX_CALLS_PER_WINDOW=1000
AI_GLOBAL_WINDOW_MS=900000
GEMINI_API_KEY=your_gemini_key_here
OPENROUTER_API_KEY=your_openrouter_key_here
```

**Frontend (`client/.env`):**
```env
VITE_API_URL=http://localhost:5000
```

## Development
To start the application locally, open two terminals or use a root command if configured:
- **Backend:** `npm run dev -w server` (Starts on http://localhost:5000)
- **Frontend:** `npm run dev -w client` (Starts on http://localhost:5173)

## Testing
The project maintains a strict 100% passing threshold for all functional and security tests.
- **Run Backend & API Tests:** `npm test -w server` (Includes native unit tests and security validations).
- **Run Playwright E2E:** Automatically included in the backend test suite via `test/playwright_e2e.mjs`.

## Production Build
1. Build the React client: `npm run build -w client`
2. The bundled static assets will be output to `client/dist/`, which can be served by a CDN or static host.
3. Start the production backend: `NODE_ENV=production node server/src/index.js`

## Security
- **Rate Limiting:** Global memory-based limits (200 requests/15m) and stricter limits for AI/Parsing routes to prevent abuse.
- **AI Cost Protection:** Global circuit breaker caps provider calls per window to prevent unexpected billing spikes.
- **Input Validation:** Strict parsing bounds, JSON schema validation for AI outputs, and 5MB upload limits handled safely in-memory.
- **URL Sanitization:** Explicit protocol allowance (`http`, `https`, `mailto`, `tel`) stripping dangerous XSS vectors (`javascript:`, `data:`).
- **Security Headers:** Strict deployment headers (CSP, HSTS, NoSniff, X-Frame-Options) applied natively without heavy dependencies.
- **Safe Error Handling:** No internal stack traces, paths, or secrets are ever leaked to the client.

## Data & Privacy
- OFA is an ephemeral processing utility.
- It contains **no database**, **no permanent resume storage**, and does not track users.
- State is preserved purely via **browser session persistence** (`sessionStorage`) to survive accidental refreshes, which clears when the tab is closed.
- Resumes uploaded to the backend are processed entirely in memory and immediately discarded via garbage collection.
- *Note:* Resume contents and job descriptions are sent to third-party AI providers (e.g., Google Gemini) during analysis.

## Deployment
OFA's stateless architecture allows horizontal scaling for the backend and CDN distribution for the frontend.
1. **Frontend:** Deploy `client/dist` to a static host (Vercel, Netlify, Cloudflare Pages). Ensure `VITE_API_URL` points to your production backend.
2. **Backend:** Deploy to a Node.js runtime (Heroku, Render, AWS Elastic Beanstalk). 
   - Set `NODE_ENV=production`.
   - Set `CORS_ORIGIN` to your exact frontend domain.
   - If behind a load balancer (AWS ALB, Nginx), set `TRUST_PROXY=true` to ensure rate limits track correct client IPs.
3. **Health Check:** Orchestrators can safely monitor backend uptime via `GET /api/health`.

## Troubleshooting
- **AI Analysis Fails:** Check `GEMINI_API_KEY` configuration and rate limits. Ensure the job description isn't empty.
- **PDF Export Blocked:** If the UI shows "Resume exceeds 1 page", you must shorten your content. The PDF exporter strictly prevents multi-page ATS failures.
- **CORS Errors:** Verify `CORS_ORIGIN` in the backend exactly matches the frontend URL (including `http/https` and port).
- **Memory/Upload Errors:** Ensure the uploaded file is a valid PDF/DOCX under 5MB.

## Development Workflow
1. Create a feature/fix branch: `git checkout -b feature/your-feature`
2. Implement your changes.
3. Ensure all tests pass: `npm test -w server`
4. Submit a Pull Request for review.
5. Merge upon approval and successful CI validation.

## License
(License not currently specified)
