# Hunter — Production Deployment Guide

**Hunter** (*Hunt Your Next Horizon.*) is packaged as a **single unified full-stack deployment**: the React + TypeScript frontend is compiled directly into the Spring Boot JAR and served from the same port (`$PORT`, default `8080`). No separate frontend server or proxy is required.

---

## Option 1: Docker Compose + MySQL 8.4 (Recommended Self-Hosted / VPS)

```bash
cd smart-travel-ai
cp .env.example .env
# Edit .env with strong values for MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD, JWT_SECRET, CORS_ALLOWED_ORIGINS
docker compose up -d --build
```

Verify health:
```bash
curl http://localhost:8080/actuator/health
# {"status":"UP"}
```

Open: `http://your-server-ip:8080`

### MySQL Backup & Restore
```bash
# Backup
docker exec hunter-mysql mysqldump -u hunter -p"$MYSQL_PASSWORD" hunter > hunter_backup_$(date +%F).sql

# Restore
docker exec -i hunter-mysql mysql -u hunter -p"$MYSQL_PASSWORD" hunter < hunter_backup_2026-12-30.sql
```

---

## Option 2: One-Click Cloud Deploy on Render.com

1. Push `smart-travel-ai/` to a GitHub repository.
2. Open [Render Dashboard](https://dashboard.render.com) → **New** → **Blueprint** → select your repository.
3. Render reads [render.yaml](render.yaml), builds the unified [Dockerfile](Dockerfile), generates a secure `JWT_SECRET`, and gives you a live HTTPS URL (`https://hunter-smart-travel.onrender.com`).
4. For persistent production storage on Render, attach a managed MySQL database (e.g., Railway / PlanetScale / Aiven / AWS RDS), switch `SPRING_PROFILES_ACTIVE=prod`, and set `DATABASE_URL`, `MYSQL_USER`, and `MYSQL_PASSWORD`.

---

## Option 3: Railway / Fly.io / Google Cloud Run

Any container platform can deploy [Dockerfile](Dockerfile) directly:
```bash
# Example: Google Cloud Run
gcloud run deploy hunter --source . --port 8080 --allow-unauthenticated \
  --set-env-vars SPRING_PROFILES_ACTIVE=prod,DATABASE_URL=...,MYSQL_USER=...,MYSQL_PASSWORD=...,JWT_SECRET=...,CORS_ALLOWED_ORIGINS=https://your-domain.com
```

---

## Enabling Live External Integrations (Optional)

| Integration | Environment Variable(s) | Default When Unset |
|---|---|---|
| Live Weather | `WEATHER_API_ENABLED=true` | Free keyless Open-Meteo API (honestly reports `UNAVAILABLE` if offline) |
| Live Currency FX | `CURRENCY_API_ENABLED=true` | Free keyless Frankfurter ECB API (falls back to labeled baseline rates) |
| Live AI LLM | `LLM_API_ENABLED=true`, `LLM_API_KEY=...`, `LLM_MODEL=gpt-4o-mini` | Grounded local RAG & scoring engine (`LOCAL_FALLBACK`) |
| Google Maps | `GOOGLE_MAPS_API_KEY=...` | Keyless Leaflet + OpenStreetMap interactive maps |
| Payments | `STRIPE_SECRET_KEY=...` | Sandbox payment mode (never charges real cards) |
| Email Alerts | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` | In-app notification center |

---

## Post-Deploy Security Checklist
1. Immediately change default passwords for seeded accounts (`sakshi.patil@voyageiq.com` and any partner accounts you retain).
2. Ensure `JWT_SECRET` is a cryptographically random 64-byte string.
3. Terminate TLS/HTTPS via Nginx, Caddy, Cloudflare, or your cloud load balancer.
4. Confirm `SPRING_PROFILES_ACTIVE=prod` so H2 console and stack traces are disabled.
5. Set `CORS_ALLOWED_ORIGINS` strictly to your deployed HTTPS origin(s).
