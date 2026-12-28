# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Business Intelligence dashboard for **Steeves and Associates**, a 21-person Microsoft consulting firm. Three-layer architecture: Next.js frontend → Flask API → PostgreSQL, with OpenRouter LLM integration for a natural language chat assistant.

## Commands

### Backend
```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # fill in required values
python app.py               # http://localhost:5000
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env.local  # set NEXT_PUBLIC_API_URL=http://localhost:5000
npm run dev                 # http://localhost:3000
npm run build               # production build
```

### Database
```bash
# Creates tables if missing, then TRUNCATES and reloads all tables (including chat_history)
DATABASE_URL='postgresql://...' python database/seed.py
```

### Docker (backend only)
```bash
cd backend
# Local test
docker build -t steeves-api:latest .
docker run -p 5000:5000 -e DATABASE_URL="postgresql://..." steeves-api:latest
```

## Architecture

### Data Flow
```
Next.js (Vercel) ──NEXT_PUBLIC_API_URL──► Flask (Vercel Functions)
                                               │
                              ┌────────────────┼────────────────┐
                              ▼                ▼                ▼
                         PostgreSQL        OpenRouter       psycopg2
                      (Neon free,       (DeepSeek V3 +    connection
                      US East)          Llama 3.3 70B)      pool
```

### Deployed Infrastructure

| Resource | Name | Notes |
|----------|------|-------|
| Frontend | Vercel (Hobby) | Auto-deploys from `main` |
| Backend | Vercel (Hobby) — `steeves-api` | Root directory `backend`, `https://steeves-api.vercel.app` |
| Database | Neon free plan — `steeves-capstone-db` | Vercel integration, US East; 17,792 time entries, 50 competitors |
| LLM | OpenRouter | `OPENROUTER_API_KEY` env var |

### Backend Structure (`backend/`)
- **`app.py`** — Creates Flask app, registers all blueprints, sets up CORS
- **`routes/`** — Thin Flask blueprints; each file owns one API group (`/api/overview`, `/api/competitors`, `/api/chat`, `/api/client-health`, `/api/allocation`)
- **`services/`** — Business logic:
  - `database.py` — `psycopg2` connection pool; use `query()`, `query_one()`, `execute()` helpers throughout
  - `gemini_chat.py` — Central chat orchestrator: classifies intent → routes to SQL generator, health scorer, or resource allocator → returns response with `data_source` attribution
  - `sql_generator.py` — NL-to-SQL using LLM with schema context; executes read-only against `time_entries`
  - `client_health.py` — RFMT scoring (Recency, Frequency, Monetary, Tenure) → risk category
  - `resource_allocator.py` — Matches consultants to projects using historical patterns

### Frontend Structure (`frontend/`)
- **`app/`** — One `page.tsx` per dashboard module; route = module
- **`components/ui/`** — Reusable chart and card components (Recharts-based)
- **`lib/`** — Typed API helper functions that call `/api/*`
- **`next.config.js`** — Rewrites `/api/*` → `http://127.0.0.1:5000/api/*` in dev; production uses `NEXT_PUBLIC_API_URL` directly

### Database Schema
- **`time_entries`** — Operational data (17,792 rows, 2020–2025): `customer_name`, `resource_name`, `project`, `worked_date`, `billable_hours`, `hourly_billing_rate`, `extended_price`
- **`competitors`** — 50 Canadian Microsoft Azure partners with certifications and revenue data
- **`chat_history`** — Session-scoped conversation log

### LLM Provider Configuration
Controlled by `LLM_PROVIDER` env var (`ollama` | `openrouter` | `gemini`). Production uses `openrouter`. `gemini_chat.py` handles provider selection.

| Task | Model | Cost |
|------|-------|------|
| Intent classification | `meta-llama/llama-3.3-70b-instruct:free` | $0 |
| SQL generation + narration | `deepseek/deepseek-chat-v3-0324` | ~$0.0004/conversation |
| Health + allocation narration | `deepseek/deepseek-chat-v3-0324` | Same |

For local dev, set `LLM_PROVIDER=ollama` with `ollama pull llama3.1:8b` to avoid API costs.

## Key Conventions

- Python: PEP 8, `snake_case`; TypeScript: strict mode, `PascalCase` components, `camelCase` hooks/functions
- API route groups: `/api/overview`, `/api/competitors`, `/api/chat`, `/api/client-health`, `/api/allocation` — no `/api/powerbi`
- Commit style: Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`) scoped by layer
- Brand colors are defined in `tailwind.config.js` — use them (`navy`, `blue`, `gold`, `teal`) rather than raw hex values
- No automated test suite; validate with `npm run build` + manual endpoint testing (`GET /api/health`)

## Deployment

Both halves run on the Vercel Hobby plan as two projects from this repo, with the database on Neon's free plan.

| Project | Root directory | URL |
|---------|----------------|-----|
| `steeves-and-associates` | `frontend` | `https://steeves-and-associates.vercel.app` |
| `steeves-api` | `backend` | `https://steeves-api.vercel.app` |

- **Frontend:** auto-deploys from `main`. Needs `NEXT_PUBLIC_API_URL=https://steeves-api.vercel.app`.
- **Backend:** connect the repo in the project's Git settings (root directory `backend`) to auto-deploy from `main`, or run `vercel deploy --prod` from `backend/`. Needs `OPENROUTER_API_KEY`, `LLM_PROVIDER=openrouter`, `FLASK_ENV=production` and `CORS_ORIGINS`.
- **Database:** Neon sets `DATABASE_URL` on `steeves-api` through the Vercel integration. It sleeps after 5 idle minutes and wakes on the next request.

### Notes
- `backend/app.py` must keep its module-level `app`: Vercel's Python runtime loads it.
- Don't set hop-by-hop headers such as `Connection` on Flask responses. On Vercel this left streaming responses open after they finished.
- `services/database.py` checks each pooled connection before use, because Neon closes idle ones when it sleeps.
- `.github/workflows/deploy-backend.yml` is the old Azure pipeline: manual only, and its Azure resources no longer resolve.
