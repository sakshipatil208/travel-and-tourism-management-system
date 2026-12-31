<p align="center">
  <img src="hunter-logo.jpg" alt="Hunter — Hunt Your Next Horizon." width="220" />
</p>

# Hunter — Hunt Your Next Horizon.

**Production-ready, full-stack AI-Powered Smart Travel & Tourism Management System.**  
Unified single-server architecture: **React 19 + TypeScript + Tailwind CSS + Recharts + Leaflet + Framer Motion** bundled directly into **Java 21 + Spring Boot 3.4 + Spring Security + JWT + Flyway + MySQL 8.4**.

## Key Features
- **6 Role-Based Dashboards** (RBAC-protected on backend & frontend):
  - **Super Admin (`/admin`)**: Global KPIs, revenue trends & 3-month demand forecast, user governance & partner approvals, platform settings toggles, audit trail, AI decision approvals, sync triggers, PDF & Excel exports.
  - **Customer (`/customer`)**: Cinematic destination carousel, embedded AI trip prompt bar, mood-based discovery, boarding-pass next journey card with PDF voucher download, travel readiness ring, spending breakdown donut, wishlist sync.
  - **Travel Agency (`/agency`)**: Domestic/international package CRUD, seasonal offers (with automatic expiry job), commission tracking, AI recommendations.
  - **Hotel & Service Provider (`/hotel`)**: Property & room status board, dynamic pricing, check-in / check-out workflow, occupancy charts, AI yield insights.
  - **Tour Operator (`/operator`)**: Schedules, guide & fleet assignments, capacity meters, automated traveler alerts.
  - **Government Tourism (`/government`)**: Complete **28 States + 8 Union Territories of India** dataset, growth vs infrastructure analytics, travel advisories CRUD, AI policy recommendations.
- **Global Geography Database (Flyway `V1`–`V3`)**: **195 UN-recognized countries** (193 members + 2 observers), **36 India states/UTs**, **36 international regions**, and **42 curated global destinations**.
- **Interactive World Map (`/map`)**: Keyless OpenStreetMap + Leaflet map with category filtering and multi-country route polyline builder.
- **AI Travel Agent & Decision Intelligence (`/ai`, `/planner`)**: RAG-grounded assistant with authorized tool calling, smart day-by-day Itinerary Generator, group trip expense splitting, Digital Travel Wallet & emergency numbers.
- **Reporting & Security**: OpenPDF reports, Apache POI `.xlsx` workbooks, booking PDF vouchers, BCrypt password hashing, JWT access + rotating refresh tokens, rate limiting, audit logs, and Swagger UI (`/swagger-ui.html`).

## Run Locally (One Single Link: `http://localhost:8080`)
Double-click **[start-hunter.bat](start-hunter.bat)** or run:
```powershell
cd backend
java -jar target/smart-travel-backend-1.0.0.jar
```
- **App:** `http://localhost:8080`
- **API Docs:** `http://localhost:8080/swagger-ui.html`
- **Health:** `http://localhost:8080/actuator/health`

## Production Deployment
See **[DEPLOYMENT.md](DEPLOYMENT.md)** for Docker Compose + MySQL 8.4, Render.com ([render.yaml](render.yaml)), Google Cloud Run, and VPS deployment instructions.

```bash
cp .env.example .env
docker compose up -d --build
```
