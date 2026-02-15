# System Architecture

## Overview

The Interactive Distributed Backend Visualizer (IDBV) is a distributed system demonstrating real-world backend architecture patterns including high concurrency handling, database contention, caching, queueing, and real-time visualization.

## Architecture Diagram

```
┌─────────────┐
│   Browser   │
│  Dashboard  │
└──────┬──────┘
       │ WebSocket (metrics)
       │ HTTP (control)
       ▼
┌─────────────────────────────────────────────────────────┐
│                     API Gateway                          │
│  - Rate Limiting                                         │
│  - Request Routing                                       │
│  - Logging & Metrics                                     │
└────┬────────────────────┬────────────────┬─────────────┘
     │                    │                │
     ▼                    ▼                ▼
┌────────────┐   ┌──────────────┐   ┌─────────────┐
│   Load     │   │ Application  │   │  Metrics    │
│ Generator  │   │   Service    │   │  Service    │
└────────────┘   └──────┬───────┘   └─────────────┘
                        │
         ┌──────────────┼──────────────┐
         │              │              │
         ▼              ▼              ▼
    ┌────────┐    ┌─────────┐    ┌─────────┐
    │ Cache  │    │  Queue  │    │Database │
    │(Redis) │    │ System  │    │Cluster  │
    └────────┘    └────┬────┘    └─────────┘
                       │
                       ▼
                  ┌─────────┐
                  │ Queue   │
                  │ Workers │
                  └─────────┘
```

## Components

### Frontend (React Dashboard)
- **Technology**: React, Vite, Socket.io-client
- **Purpose**: Real-time visualization of system behavior
- **Features**:
  - Traffic control panel
  - Live metrics display
  - System architecture visualization
  - Configuration status

### API Gateway
- **Technology**: Node.js, Express
- **Port**: 3000
- **Responsibilities**:
  - HTTP request routing
  - Rate limiting
  - CORS handling
  - Request/response logging
  - Metrics collection

### Application Service
- **Technology**: Node.js, Express
- **Port**: 3001
- **Responsibilities**:
  - Business logic execution
  - Database transactions
  - Cache management
  - Queue job creation
  - Lock conflict demonstration

### Load Generator
- **Technology**: Node.js, Express, Axios
- **Port**: 3002
- **Responsibilities**:
  - Configurable traffic generation
  - RPS control
  - Concurrent user simulation
  - Load statistics collection

### Queue Worker
- **Technology**: Node.js, Bull
- **Responsibilities**:
  - Background job processing
  - Retry logic with exponential backoff
  - Job failure handling
  - Worker concurrency management

### Metrics Service
- **Technology**: Node.js, Express, Socket.io
- **Port**: 3004
- **Responsibilities**:
  - Metrics aggregation from all services
  - Real-time metrics streaming via WebSocket
  - Metrics history management
  - System configuration exposure

### Database (PostgreSQL)
- **Port**: 5432
- **Tables**:
  - `users` - User accounts
  - `resources` - Application resources with versioning
  - `transactions` - Transaction audit log
- **Features**:
  - ACID transactions
  - Optimistic locking (version field)
  - Deadlock detection
  - Connection pooling

### Cache (Redis)
- **Port**: 6379
- **Purpose**: 
  - Reduce database load
  - Improve response times
  - Demonstrate cache effectiveness
- **Features**:
  - TTL-based expiration
  - Hit/miss tracking

### Queue System (Bull/Redis)
- **Technology**: Bull (Redis-based queue)
- **Purpose**:
  - Async job processing
  - Load distribution
  - Retry mechanisms
- **Features**:
  - Job priorities
  - Delayed jobs
  - Job progress tracking

## Data Flow

### Request Flow (Synchronous)
1. User sends HTTP request to API Gateway
2. Gateway routes to Application Service
3. Application Service checks Cache
4. If cache miss, query Database
5. Update Cache with result
6. Return response to user
7. Log metrics

### Job Flow (Asynchronous)
1. Application Service creates job
2. Job added to Queue
3. Worker picks up job
4. Worker processes job (database update)
5. On success: job marked complete
6. On failure: job retried with backoff
7. Metrics updated

### Metrics Flow
1. All services collect metrics in-memory
2. Metrics Service polls services every 1s
3. Aggregated metrics sent via WebSocket
4. Dashboard updates in real-time
5. Metrics history maintained (1 hour)

## Scaling Patterns

### Horizontal Scaling
- Multiple instances of Application Service
- Multiple Queue Workers
- Load balancing via API Gateway

### Database Scaling (Demonstrated)
- **Sharding**: Partition data by user_id
- **Replication**: Read replicas for query distribution
- **Connection Pooling**: Efficient connection reuse

### Cache Scaling
- Redis Cluster (for production)
- Cache-aside pattern
- TTL management to prevent stale data

## Concurrency Handling

### Optimistic Locking
- Version field in resources table
- Compare-and-swap on updates
- Conflict detection and retry

### Pessimistic Locking
- `SELECT ... FOR UPDATE`
- Row-level locks
- Deadlock detection

### Transaction Isolation
- Read Committed (default)
- Serializable (for critical operations)
- Retry logic for serialization failures

## Monitoring & Observability

### Metrics Collected
- **System**: CPU, Memory, Connections
- **Application**: RPS, Latency, Errors
- **Database**: Query time, Lock conflicts
- **Cache**: Hit ratio, Memory usage
- **Queue**: Job rate, Failures, Queue length

### Logging
- Structured JSON logs
- Correlation IDs for request tracing
- Log levels: debug, info, warn, error
- Centralized via Winston

### Health Checks
- `/health` endpoint on all services
- Database connectivity check
- Redis connectivity check
- Service readiness indicators

## Failure Scenarios

### Service Failure
- API Gateway: Frontend cannot send requests
- Application Service: Gateway routes fail
- Worker: Jobs accumulate in queue
- Database: All writes fail
- Redis: Cache misses, direct DB queries

### Recovery Mechanisms
- Service restart (Docker/Kubernetes)
- Circuit breakers (prevent cascade failures)
- Graceful degradation (disable cache/queue)
- Retry logic with exponential backoff
- Health check based routing

## Performance Characteristics

### Expected Throughput
- **Local Development**: 1,000-5,000 RPS
- **Containerized**: 5,000-10,000 RPS
- **With Cache**: 2-3x improvement
- **With Queue**: Async processing offload

### Latency Targets
- **P50**: < 50ms
- **P95**: < 200ms
- **P99**: < 500ms

### Resource Usage
- **CPU**: Moderate (Node.js event loop)
- **Memory**: ~200MB per service
- **Database**: 10-50 connections
- **Redis**: < 100MB

## Technology Decisions

### Why Node.js?
- Excellent async I/O handling
- Fast development velocity
- Rich ecosystem for distributed systems
- Natural fit for WebSocket

### Why PostgreSQL?
- ACID compliance
- Advanced locking mechanisms
- Excellent sharding support
- Good performance at scale

### Why Redis?
- Fast in-memory cache
- Persistence options
- Built-in data structures
- Queue support via Bull

### Why Monorepo?
- Shared code across services
- Atomic changes
- Simplified local development
- Single source of truth

## Security Considerations

### Production Requirements
- Rate limiting (implemented)
- Input validation (required)
- SQL injection prevention (parameterized queries)
- Authentication/Authorization (not implemented - demo)
- HTTPS (configure in production)
- Secrets management (environment variables)

## Future Enhancements

- Kafka for event streaming
- Elasticsearch for log aggregation
- Grafana dashboards
- Kubernetes deployment
- Service mesh (Istio)
- Distributed tracing (Jaeger)
- API versioning
- Feature flags service
