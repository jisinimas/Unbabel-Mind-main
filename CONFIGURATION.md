# Configuration Guide

This document explains how to properly configure the backend and frontend services for different environments.

## Environment Configuration

### Backend Configuration

The backend uses environment variables defined in `.env` file (copy from `backend/env.example`):

```bash
# For local development
DB_HOST=localhost

# For Docker development
DB_HOST=postgres
```

LLM text generation is configured through provider-neutral variables:

```bash
LLM_API_KEY=your_provider_key
LLM_API_BASE_URL=https://api.openai.com
LLM_MODEL=gpt-3.5-turbo
LLM_MAX_TOKENS=1000
```

For Xunfei MaaS/OpenAI-compatible HTTP service cards, use the HTTP protocol card values:

```bash
LLM_API_KEY=copy_the_full_http_api_key_from_console
LLM_API_BASE_URL=https://maas-api.cn-huabei-1.xf-yun.com/v2
LLM_MODEL=copy_the_model_id_from_console
LLM_MAX_TOKENS=1200
```

After editing `backend/.env`, run this provider smoke test:

```bash
cd backend
npm run test:llm
```

The frontend should keep calling `/api/reviewaiapi`; provider credentials must stay in the backend `.env`.

### Frontend Configuration

The frontend uses `NEXT_PUBLIC_API_URL` to determine the backend URL:

- **Local Development**: `http://localhost:3001/api`
- **Docker Development**: `http://backend:3001/api`
- **Production**: Set via Docker environment variables

## Docker Configuration

### Development (docker-compose.yml)
- Frontend: `NEXT_PUBLIC_API_URL=http://backend:3001/api`
- Backend: `DB_HOST=postgres`

### Production (docker-compose.prod.yml)
- Frontend: `NEXT_PUBLIC_API_URL=http://backend:3001/api`
- Backend: `DB_HOST=postgres`

## Local Development Setup

1. **Backend**: Create `backend/.env` from `backend/env.example` with `DB_HOST=localhost`
2. **Frontend**: Create `frontend/.env.local` with `NEXT_PUBLIC_API_URL=http://localhost:3001/api`

## API Route Configuration

All frontend API routes now use the centralized `getBackendUrl()` function from `@/utils/config` to ensure consistent backend URL resolution across all environments.
