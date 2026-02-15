# Interactive Distributed Backend Visualizer (IDBV)

A real distributed backend system with live visualization demonstrating high concurrency, database contention, caching, queues, sharding, and replication.

## 🎯 Project Overview

This project showcases a production-grade distributed system with:
- **Multiple backend services** (API Gateway, Application Service, Workers, Metrics)
- **Real-time visualization dashboard** 
- **Load generation and testing**
- **Database sharding and replication**
- **Cache layer (Redis)**
- **Queue-based background processing**
- **Live metrics streaming via WebSocket**

## 🏗️ Architecture

```
User Traffic → API Gateway → Application Service → Database Cluster
                    ↓              ↓                      ↓
                Metrics ←      Cache Layer           Replication
                Service         (Redis)                  & Sharding
                    ↓              ↓
                WebSocket →   Queue System → Workers
                    ↓
              Dashboard (React)
```

## 📁 Project Structure

```
internal-visuals/
├── services/          # Independent microservices
├── packages/          # Shared libraries
├── frontend/          # React visualization dashboard
├── infrastructure/    # Docker, database configs, monitoring
├── tests/            # Integration, load, and E2E tests
├── docs/             # Documentation and diagrams
└── tools/            # Development utilities
```

## 🚀 Quick Start

### Prerequisites

- Node.js >= 18.0.0
- Docker and Docker Compose
- PostgreSQL 14+ (via Docker)
- Redis 7+ (via Docker)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repo-url>
   cd internal-visuals
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Setup environment**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Start infrastructure (Database + Redis)**
   ```bash
   npm run docker:up
   ```

5. **Run database migrations**
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

6. **Start all services**
   ```bash
   npm run dev
   ```

7. **Open dashboard**
   ```
   http://localhost:5173
   ```

## 📊 Available Services

| Service | Port | Description |
|---------|------|-------------|
| API Gateway | 3000 | HTTP entry point, routing, rate limiting |
| Application Service | 3001 | Business logic, transactions |
| Load Generator | 3002 | Traffic generation |
| Queue Worker | 3003 | Background job processing |
| Metrics Service | 3004 | Metrics aggregation + WebSocket |
| Frontend | 5173 | React visualization dashboard |

## 🧪 Testing

```bash
# Run all tests
npm test

# Run integration tests
npm run test:integration

# Run load tests
npm run test:load

# Run E2E tests
npm run test:e2e
```

## 📈 Load Testing

Generate load and observe system behavior:

```bash
# Via UI Dashboard
1. Open http://localhost:5173
2. Use Traffic Control panel
3. Adjust RPS and concurrency
4. Toggle cache/queue/sharding
5. Observe real-time metrics

# Via Command Line
cd tests/load
k6 run scenarios/high-concurrency.js
```

## 🎛️ Feature Toggles

Control system behavior via environment variables or UI:

- `CACHE_ENABLED` - Toggle Redis caching
- `QUEUE_ENABLED` - Toggle background job processing
- `SHARDING_ENABLED` - Toggle database sharding
- `REPLICATION_ENABLED` - Toggle read replicas

## 📖 Documentation

- [Architecture](docs/architecture.md)
- [API Specifications](docs/api-specs.md)
- [Database Schema](docs/database-schema.md)
- [Metrics Guide](docs/metrics.md)
- [Deployment Guide](docs/deployment.md)
- [Performance Benchmarks](docs/performance-benchmarks.md)

## 🛠️ Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Lint code
npm run lint

# Format code
npm run format

# Clean build artifacts
npm run clean
```

## 🐳 Docker Commands

```bash
# Start all services
npm run docker:up

# Stop all services
npm run docker:down

# Rebuild containers
npm run docker:build

# View logs
cd infrastructure/docker
docker-compose logs -f
```

## 📦 Shared Packages

- `@shared/types` - Common types and constants
- `@shared/database` - Database client and models
- `@shared/cache` - Redis client wrapper
- `@shared/queue` - Queue system interface
- `@shared/metrics` - Metrics collection utilities
- `@shared/logger` - Structured logging
- `@shared/config` - Configuration management

## 🎯 Success Criteria

- ✅ Handle 1000+ concurrent requests
- ✅ Demonstrate database lock conflicts and retries
- ✅ Show cache effectiveness (hit ratio)
- ✅ Visualize queue buildup and processing
- ✅ Display real-time metrics
- ✅ Support dynamic scaling
- ✅ Provide fault tolerance

## 📝 License

MIT

## 👤 Author

Your Name

---

**Note**: This is a demonstration project showcasing distributed systems concepts and architectural patterns.
