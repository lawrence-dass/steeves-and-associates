# Steeves & Associates Analytics Dashboard

End-to-end analytics dashboard for Steeves and Associates, a Microsoft consulting firm in Canada. The platform combines operational reporting, market benchmarking, client health scoring, resource allocation insights, and an AI-powered natural language chat experience.

**Independently built and maintained by Lawrence Dass as a portfolio project**

Built with Next.js, Flask, PostgreSQL, and Vercel. Originally deployed on Azure Container Apps.

---

## Screenshots

![Steeves & Associates dashboard screenshot 1](frontend/public/Steeves&Associates1.png)

![Steeves & Associates dashboard screenshot 2](frontend/public/Steeves&Associates2.png)

---

## Live Deployment

| Layer | URL |
|-------|-----|
| Frontend | `https://steeves-and-associates.vercel.app` |
| Backend | `https://steeves-api.vercel.app` |
| Health check | `GET /api/health` |

---

## Architecture

```
Next.js (Vercel)
     │
     │  NEXT_PUBLIC_API_URL (production)
     │  /api/* rewrite to localhost:5000 (dev)
     ▼
Flask API (Vercel Functions)
     │
     ├──► Neon Postgres (US East)
     │    17,792 time entries · 50 competitors
     │
     └──► OpenRouter
          ├── Llama 3.3 70B :free  (intent classification)
          └── DeepSeek V3          (SQL generation · narration · health · allocation)
```

---

## Pages

| Page | Route | Data Source | Purpose |
|------|-------|-------------|---------|
| Overview | `/` | PostgreSQL | KPIs, revenue trends, top clients and resources |
| Market Position | `/market` | PostgreSQL (competitors) | Steeves vs. 50 Canadian Microsoft partners |
| Client Health | `/client-health` | PostgreSQL | RFMT risk scoring for 119 active customers |
| Allocation | `/allocation` | PostgreSQL | Consultant recommendations based on historical patterns |
| AI Chat | `/chat` | PostgreSQL + OpenRouter | Natural language Q&A with NL-to-SQL and intent routing |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router) · Tailwind CSS · Recharts |
| Backend | Python Flask · Gunicorn |
| Database | PostgreSQL (Neon) |
| LLM | OpenRouter - DeepSeek V3 + Llama 3.3 70B :free |
| Hosting | Vercel (frontend and backend) · Neon (database) |
| Data | 17,792-row operational dataset (2020–2025) · 50-company competitor dataset |

---

## Architecture Diagrams

See [`docs/diagrams/`](./docs/diagrams/) for full Mermaid diagrams:

1. [System Architecture](./docs/diagrams/01-system-architecture.md) - Full stack map
2. [User Flow](./docs/diagrams/02-user-flow.md) - End-user paths across all 5 modules
3. [Data Pipeline](./docs/diagrams/03-data-pipeline.md) - Ingestion to analytics outputs
4. [API Surface](./docs/diagrams/04-api-surface.md) - All endpoint groups and dependencies
5. [Chat Lifecycle](./docs/diagrams/05-chat-lifecycle.md) - Intent routing, NL-to-SQL, RFMT, allocation paths

> Diagrams render in GitHub and in VS Code / Cursor with the [Markdown Preview Mermaid Support](https://marketplace.visualstudio.com/items?itemName=bierner.markdown-mermaid) extension.

---

## Quick Start

### Backend
```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env      # fill in DATABASE_URL, OPENROUTER_API_KEY, LLM_PROVIDER
python app.py             # http://localhost:5000
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env.local  # set NEXT_PUBLIC_API_URL=http://localhost:5000
npm run dev                  # http://localhost:3000
```

### Database
```bash
# Creates the tables, then reloads all data. Clears existing rows first, including chat history.
DATABASE_URL='postgresql://...' python database/seed.py
```

---

## Environment Variables

### Backend (`backend/.env`)
```
DATABASE_URL=postgresql://user:pass@host:5432/steeves_capstone?sslmode=require
LLM_PROVIDER=openrouter          # ollama | openrouter | gemini
OPENROUTER_API_KEY=sk-or-v1-...
GEMINI_API_KEY=                  # optional, only if LLM_PROVIDER=gemini
CORS_ORIGINS=https://your-app.vercel.app,http://localhost:3000
```

### Frontend (`frontend/.env.local`)
```
NEXT_PUBLIC_API_URL=http://localhost:5000
```

---

## Deployment

Both halves run on the Vercel Hobby plan as two projects from this repo, with the database on Neon's free plan.

| Project | Root directory | URL |
|---------|----------------|-----|
| `steeves-and-associates` | `frontend` | `https://steeves-and-associates.vercel.app` |
| `steeves-api` | `backend` | `https://steeves-api.vercel.app` |

- **Frontend:** auto-deploys from `main`. Needs `NEXT_PUBLIC_API_URL=https://steeves-api.vercel.app`.
- **Backend:** connect the repo in the project's Git settings (root directory `backend`) to auto-deploy from `main`, or run `vercel deploy --prod` from `backend/`. Needs `OPENROUTER_API_KEY`, `LLM_PROVIDER=openrouter`, `FLASK_ENV=production` and `CORS_ORIGINS`.
- **Database:** Neon sets `DATABASE_URL` on `steeves-api` through the Vercel integration. It sleeps after 5 idle minutes and wakes on the next request.

### Original Azure deployment

The backend first ran on Azure Container Apps, deployed by GitHub Actions. The workflow is kept for reference and only runs manually; see [`docs/diagrams/06-cicd-pipeline.md`](./docs/diagrams/06-cicd-pipeline.md).
