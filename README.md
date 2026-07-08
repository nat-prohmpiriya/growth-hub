# growth-hub

Multi-product **marketing automation dashboard** (internal tool).
Finds keyword/trend opportunities and drives content → distribution for every
product we market (MuBazi, TaleLingo, and future ones).

- **Internal only** — single-admin, meant to run behind Tailscale, not public.
- **Multi-product by design** — everything is scoped by `productId`. Adding a
  product is an insert (via `/settings/products`), never a code change.
- **Next.js only** — no FastAPI. Every integration (GSC, Trends, LLM, Discord)
  has a Node path.

## Structure (mirrors mubazi-app)

```
app/         Next.js routes (thin) + API route handlers
backend/     db/ (mongoose connection) · models/ · repositories/ · schemas/ · lib/
frontend/    components/ · lib/
shared/      types/ · constants/
proxy.ts     auth gate (Next 16 renamed middleware → proxy)
```

## Run (dev)

```bash
cp .env.example .env.local   # fill MONGODB_URI, ADMIN_PASSWORD, SESSION_SECRET
npm run dev                  # http://localhost:5000
```

## Env

| Var | Purpose |
|-----|---------|
| `MONGODB_URI` | SG1 cluster connection (no db in path) |
| `MONGODB_DB_NAME` | `growth_hub` — separate DB, never mubazi/mubazi_dev |
| `ADMIN_PASSWORD` | password typed on `/login` |
| `SESSION_SECRET` | long random string; login cookie holds this value |

## Roadmap (phases)

- **Phase 0 ✅** — scaffold, Mongo, auth, `/settings/products`, overview
- **Phase 1** — GSC keyword radar (`/keywords`) + Discord alert
- **Phase 2** — Google Trends watcher (`/trends`)
- **Phase 3** — LLM content pipeline (`/content`)
- **Phase 4** — distribute (post queue → FB / LINE / Discord)

## Deploy (prod)

SG2 (automation node), Docker/pm2, cron → `POST /api/jobs/*` (Phase 1+).
Reached over Tailscale + `ADMIN_PASSWORD`.
