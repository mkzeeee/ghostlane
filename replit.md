# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Live MCQ Answer App

A real-time mobile-first app that reads exam questions from a camera and broadcasts answers to all connected devices.

### Architecture

- **Frontend**: React + TypeScript + Vite (`artifacts/live-mcq/`) — served at `/`
- **Backend**: Python Flask + SocketIO (`artifacts/live-mcq/backend/`) — served at `/flask`
- **Real-time**: Flask-SocketIO with gevent, Socket.IO path `/flask/socket.io`

### Key Files

- `artifacts/live-mcq/src/App.tsx` — App entry, socket initialization
- `artifacts/live-mcq/src/context/AppContext.tsx` — Shared app state
- `artifacts/live-mcq/src/components/CameraView.tsx` — Camera UI
- `artifacts/live-mcq/src/components/AnswerView.tsx` — Answer display
- `artifacts/live-mcq/src/services/socket.ts` — Socket.IO client
- `artifacts/live-mcq/src/services/cameraController.ts` — Camera capture loop
- `artifacts/live-mcq/backend/app.py` — Flask app with routes + SocketIO
- `artifacts/live-mcq/backend/solver.py` — OpenAI vision solver
- `artifacts/live-mcq/backend/session_state.py` — In-memory session state

### API Endpoints (via /flask prefix)

- `GET /flask/api/healthz` — health check
- `GET /flask/api/latest-answer` — get latest processed answer
- `POST /flask/api/process-frame` — upload frame image for processing

### Socket.IO Events

- `latest_answer_updated` — broadcast to all clients when answer is processed

### Limitations (v1)

- Single shared global session (no rooms/auth)
- In-memory state resets on server restart
- No authentication required
