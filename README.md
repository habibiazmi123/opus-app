# ViralClip AI

AI-powered video repurposing platform that automatically converts long-form videos into viral-ready short clips.

## 🏗️ Project Structure

```
viralclip-ai/
├── apps/
│   ├── web/              # Next.js frontend
│   ├── api/              # NestJS backend
│   └── ai-service/       # FastAPI AI service
├── packages/
│   ├── shared/           # Shared TypeScript types
│   ├── ui/               # Shared UI components
│   └── config/           # Shared configurations
└── docker-compose.yml    # Local development services
```

## 🚀 Quick Start

### Prerequisites

- Node.js >= 20.0.0
- pnpm >= 9.0.0
- Docker & Docker Compose
- Python 3.11+ (for AI service)

### Installation

```bash
# Install dependencies
pnpm install

# Start Docker services (PostgreSQL, Redis, MinIO)
pnpm docker:up

# Start all apps in development mode
pnpm dev
```

### Available Scripts

- `pnpm dev` - Start all apps in development mode
- `pnpm build` - Build all apps
- `pnpm lint` - Lint all apps
- `pnpm test` - Run tests
- `pnpm docker:up` - Start Docker services
- `pnpm docker:down` - Stop Docker services
- `pnpm docker:logs` - View Docker logs

## 📦 Apps

### Web (Next.js)
- **Port:** 3000
- **URL:** http://localhost:3000
- Frontend application with Tailwind CSS v4

### API (NestJS)
- **Port:** 4000
- **URL:** http://localhost:4000
- Backend REST API with WebSocket support

### AI Service (FastAPI)
- **Port:** 8000
- **URL:** http://localhost:8000
- AI processing service for video analysis

## 🐳 Docker Services

- **PostgreSQL:** localhost:5432
- **Redis:** localhost:6379
- **MinIO:** localhost:9000 (API), localhost:9001 (Console)

## 📚 Documentation

See the [implementation plan](../brain/4a788c1e-aca7-449c-82ac-05d3a89e6e7e/implementation_plan.md) for detailed architecture and technical specifications.

## 🔧 Development

This is a Turborepo monorepo. Each app can be developed independently:

```bash
# Work on specific app
cd apps/web
pnpm dev

# Or use Turbo filters
pnpm dev --filter=web
```

## 📝 License

MIT
