# Rati Super Admin

Next.js administration dashboard for the Rati platform, connected to `rati-backend` `/admin/*` endpoints.

## Setup & Backend Connection

By default, the `/admin/*` proxy route handler (`src/app/admin/[[...path]]/route.ts`) forwards all `/admin/*` requests at runtime to `http://127.0.0.1:3002/admin/*` so browser cookie sessions (`rati_admin_session`) work same-origin without CORS issues.

To point to a different `rati-backend` URL, copy `.env.example` to `.env.local` and set `RATI_BACKEND_URL`:

```bash
cp .env.example .env.local
```

Available environment variables:

- `RATI_BACKEND_URL` (default: `http://127.0.0.1:3002`): Runtime proxy target for `/admin/*`.
- `NEXT_PUBLIC_ADMIN_API_URL` (optional, unset by default): Direct public API base URL if bypassing the built-in `/admin/*` proxy.

## Scripts

```bash
npm run dev    # Start dev server on http://localhost:3400
npm run lint   # Run ESLint
npm run build  # Build production bundle
npm run start  # Start production server on http://localhost:3400
```
