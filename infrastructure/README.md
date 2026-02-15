# Infrastructure

This directory contains all infrastructure configuration files.

## Structure

- `docker/` - Docker Compose configuration for containerized deployment
- `database/` - Database schema, migrations, and seed data
- `scripts/` - Setup and utility scripts
- `monitoring/` - Monitoring configuration (Prometheus, Grafana)

## Quick Start

### Using Docker Compose

```bash
# Start all services
cd docker
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Database Setup

```bash
# Run migration
npm run db:migrate

# Seed data
npm run db:seed
```

## Services

All services are defined in `docker/docker-compose.yml`:

- PostgreSQL (port 5432)
- Redis (port 6379)
- API Gateway (port 3000)
- Application Service (port 3001)
- Load Generator (port 3002)
- Metrics Service (port 3004)
- Queue Worker (no exposed port)
