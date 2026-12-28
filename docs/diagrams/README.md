# Application Diagrams (Mermaid)

These diagrams are color-coded and presentation-ready for stakeholder reviews and portfolio walkthroughs.
Reflect the live deployed stack as of December 2026.

1. [01-system-architecture.md](./01-system-architecture.md) — Full stack map: Vercel · Neon Postgres · OpenRouter
2. [02-user-flow.md](./02-user-flow.md) — End-user paths across all 5 modules
3. [03-data-pipeline.md](./03-data-pipeline.md) — Data ingestion to analytics outputs
4. [04-api-surface.md](./04-api-surface.md) — API endpoint groups and dependencies
5. [05-chat-lifecycle.md](./05-chat-lifecycle.md) — Chat intent routing with NL-to-SQL, RFMT health, and allocation paths
6. [06-cicd-pipeline.md](./06-cicd-pipeline.md) — Original Azure deploy pipeline (manual, kept for reference)

## Deployed Infrastructure

| Layer | Service | URL |
|-------|---------|-----|
| Frontend | Vercel | Auto-deployed from `main` |
| Backend | Vercel Functions (Python) | `steeves-api.vercel.app` |
| Database | Neon Postgres, free plan (US East) | Managed through the Vercel integration `steeves-capstone-db` |
| LLM | OpenRouter | DeepSeek V3 (SQL/narration) · Llama 3.3 70B :free (intent) |
