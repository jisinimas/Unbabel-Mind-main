# Windows / macOS Deployment Notes

This project is designed to run on both Windows and macOS without changing source code.

## Recommended: Docker Desktop

Use the same command on Windows PowerShell, Windows Terminal, macOS Terminal, or Linux:

```bash
docker compose up -d --build
```

Open:

- Frontend: http://localhost:3000
- Backend health: http://localhost:3001/api/health

Docker uses `NEXT_PUBLIC_API_URL=http://backend:3001/api` internally. The frontend rewrites the Docker-only host `backend` to the browser host at runtime, so the same build works when opened from `localhost` or from a LAN IP.

## Manual Local Run

Start PostgreSQL first, then start the backend:

```bash
cd backend
npm ci
cp env.example .env
npm run build
npm start
```

On Windows PowerShell or CMD, use this copy command instead:

```bat
copy env.example .env
```

Start the frontend in another terminal:

```bash
cd frontend
npm ci
cp env.example .env.local
npm run build
npm start
```

On Windows PowerShell or CMD, use this copy command instead:

```bat
copy env.example .env.local
```

## Environment Rules

- Backend default port: `3001`
- Frontend default port: `3000`
- Frontend API variable: `NEXT_PUBLIC_API_URL=http://localhost:3001/api`
- Docker API variable: `NEXT_PUBLIC_API_URL=http://backend:3001/api`

When opening the frontend from another device on the same network, use the host machine IP, for example:

```text
http://192.168.1.10:3000
```

The frontend will send API requests to:

```text
http://192.168.1.10:3001/api
```

This avoids the common Windows/macOS problem where a browser on another device tries to call its own `localhost`.

## Cross-Platform Guardrails

- Do not hardcode absolute paths like `/Users/...` or `C:\...` in source code.
- Keep public assets under `frontend/public/static`.
- Keep backend answer assets under `backend/public/static`.
- Use `/` in public URLs, for example `/static/ielts-mini/manifest.json`.
- Use Node `path.join` only for filesystem paths.
- Keep `.env` files local and avoid committing real API keys.

## Verification

Run these before packaging or moving to another machine:

```bash
cd frontend
npm run build
npm run test:ai-content
```

```bash
cd backend
npm run build
```

All three commands should pass on both Windows and macOS.
