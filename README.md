# Aeternus Admin

A full-stack solar fleet monitoring and administration dashboard for managing solar plants, site assets, performance analytics, maintenance logs, alerts, and live power output.

## Live URL

- Frontend (Vercel): `https://your-app.vercel.app` *(update after deploying)*
- Backend API (Render): `https://your-api.onrender.com` *(update after deploying)*

## Test Login Credentials

| Role | Email | Password | Permissions |
| --- | --- | --- | --- |
| Admin | `admin@aeternus.com` | `admin123` | Full access (`GET`, `POST`, `PUT`, `DELETE`) |
| Viewer | `viewer@aeternus.com` | `viewer123` | Read-only (`GET` only; Add buttons hidden) |

## Tech Stack

- **Frontend:** React (Vite), Tailwind CSS v4, `react-router-dom`, `axios`, `recharts`, `react-leaflet` + `leaflet`
- **Backend:** Node.js, Express, `pg` (plain parameterized SQL), `ws` (WebSockets), `bcrypt`, `jsonwebtoken`, `cors`, `dotenv`
- **Database:** PostgreSQL (Neon)

## Features

- **JWT Authentication & RBAC:** Login with `bcrypt` password verification, JWT bearer tokens stored in `localStorage`, Axios 401 redirect, and admin-only write enforcement.
- **Solar Plant List (`/plants`):** Server-side search (`name` / `location`), status filter, pagination, status badges, and an admin-only `"Add New Plant"` modal.
- **Plant Detail (`/plants/:id`):**
  - **Overview:** Plant metadata, Leaflet OpenStreetMap marker at plant coordinates, and a **Live Current Power Output** card updated every 5 seconds via WebSocket.
  - **Performance:** Plant daily energy line chart.
  - **Assets:** Server-side search, status & type filters, 3-column card grid, pagination, asset details modal, and admin-only `"Add Asset"` modal.
  - **Maintenance Logs & Alerts:** Tabular views fetched from PostgreSQL.
- **Performance Analytics (`/performance`):** Date range, plant, and metric filters, 4 KPI cards, daily production/efficiency line chart, plant efficiency bar chart, and paginated performance logs with `Optimal` / `Suboptimal` badges.

## Folder Structure

```text
aeternus-admin/
├── .gitignore
├── README.md
├── server/
│   ├── controllers/
│   │   ├── assetController.js
│   │   ├── authController.js
│   │   ├── healthController.js
│   │   ├── helpers.js
│   │   ├── performanceController.js
│   │   └── plantController.js
│   ├── routes/
│   │   ├── assetRoutes.js
│   │   ├── authRoutes.js
│   │   ├── healthRoutes.js
│   │   ├── performanceRoutes.js
│   │   └── plantRoutes.js
│   ├── db.js
│   ├── index.js
│   ├── initDb.js
│   ├── schema.sql
│   ├── seed.js
│   ├── simulator.js
│   └── .env.example
└── client/
    ├── src/
    │   ├── components/
    │   ├── pages/
    │   ├── api.js
    │   ├── auth.js
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    ├── vite.config.js
    ├── vercel.json
    └── .env.example
```

## Environment Variables

### Server (`server/.env`)

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | HTTP/WS port (Render sets this automatically) | `5000` |
| `DATABASE_URL` | PostgreSQL connection string | `postgres://user:pass@ep-example.neon.tech/neondb?sslmode=require` |
| `JWT_SECRET` | Secret key used to sign/verify JWTs | `long-random-secret` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |

### Client (`client/.env`)

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Backend base URL (also used to derive `ws://` / `wss://`) | `http://localhost:5000` |

## Local Setup

1. **Configure env files:**
   - Copy `server/.env.example` to `server/.env` and set `DATABASE_URL` and `JWT_SECRET`.
   - Copy `client/.env.example` to `client/.env`.

2. **Initialize and seed the database:**
   ```bash
   cd server
   npm install
   npm run db:init
   npm run db:seed
   ```

3. **Start the server:**
   ```bash
   cd server
   npm run dev
   ```

4. **Start the client:**
   ```bash
   cd client
   npm install
   npm run dev
   ```

## API Endpoints

All routes except `POST /api/auth/login` and `GET /api/health` require `Authorization: Bearer <token>`. Only `admin` users can call `POST`, `PUT`, or `DELETE`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Authenticate user and return JWT |
| `GET` | `/api/health` | Check server and database connectivity |
| `GET` | `/api/plants` | List plants (`search`, `status`, `page`, `limit`) |
| `GET` | `/api/plants/:id` | Get single plant details |
| `POST` | `/api/plants` | Create a plant (admin) |
| `PUT` | `/api/plants/:id` | Update a plant (admin) |
| `DELETE` | `/api/plants/:id` | Delete a plant (admin) |
| `GET` | `/api/plants/:id/assets` | List plant assets (`search`, `status`, `type`, `page`, `limit`) |
| `POST` | `/api/plants/:id/assets` | Create an asset for a plant (admin) |
| `PUT` | `/api/assets/:id` | Update an asset (admin) |
| `DELETE` | `/api/assets/:id` | Delete an asset (admin) |
| `GET` | `/api/plants/:id/maintenance-logs` | List maintenance logs for a plant |
| `GET` | `/api/plants/:id/alerts` | List alerts for a plant |
| `GET` | `/api/performance` | Aggregated KPIs, chart series, and logs (`plantId`, `from`, `to`) |

## Design Decisions

- **Plain SQL over ORM:** Queries live directly in controllers using parameterized `pg` queries (`$1, $2...`) so aggregations, pagination, and `ILIKE` filters stay transparent and easy to debug.
- **Optimal / Suboptimal Rule:** Computed directly in SQL (`CASE WHEN efficiency_pct >= 80 THEN 'Optimal' ELSE 'Suboptimal' END`) so the API and UI always agree on threshold classification without duplicating business logic.
- **Simulator vs. Production MQTT:** `server/simulator.js` updates `current_output_mw` on a 5-second interval and pushes changes to connected browsers via `ws`. In production, an IoT gateway on each solar site would publish inverter telemetry over **MQTT** to a broker (e.g. EMQX / HiveMQ); a lightweight backend subscriber would consume those topics, persist readings to PostgreSQL, and forward them to browsers over the same WebSocket channel.
