# API Specifications

## Base URLs

- **API Gateway**: `http://localhost:3000`
- **Application Service**: `http://localhost:3001`
- **Load Generator**: `http://localhost:3002`
- **Metrics Service**: `http://localhost:3004`

---

## API Gateway

### Health Check
```
GET /health
```

**Response** (200 OK):
```json
{
  "status": "healthy",
  "service": "api-gateway",
  "timestamp": "2026-02-15T10:30:00.000Z"
}
```

### Forward to Services
All routes are proxied:
- `/api/*` → Application Service
- `/load/*` → Load Generator
- `/metrics/*` → Metrics Service

---

## Application Service

### Create Resource
```
POST /resources
```

**Request Body**:
```json
{
  "userId": 1,
  "data": {
    "value": 42,
    "metadata": "example"
  }
}
```

**Response** (201 Created):
```json
{
  "id": 123,
  "user_id": 1,
  "data": "{\"value\":42,\"metadata\":\"example\"}",
  "version": 0,
  "processed": false,
  "created_at": "2026-02-15T10:30:00.000Z"
}
```

**Error Responses**:
- `409 Conflict`: Lock conflict, retry recommended
- `500 Internal Server Error`: Transaction failed

### Get Resource
```
GET /resources/:id
```

**Response** (200 OK):
```json
{
  "id": 123,
  "user_id": 1,
  "data": "{\"value\":42}",
  "version": 0,
  "processed": true,
  "created_at": "2026-02-15T10:30:00.000Z",
  "processed_at": "2026-02-15T10:30:05.000Z",
  "cached": true
}
```

**Error Responses**:
- `404 Not Found`: Resource does not exist

### Update Resource
```
PUT /resources/:id
```

**Request Body**:
```json
{
  "data": {
    "value": 100
  },
  "version": 0
}
```

**Response** (200 OK):
```json
{
  "id": 123,
  "user_id": 1,
  "data": "{\"value\":100}",
  "version": 1,
  "updated_at": "2026-02-15T10:35:00.000Z"
}
```

**Error Responses**:
- `409 Conflict`: Version mismatch (optimistic lock failure)

### Get Statistics
```
GET /stats
```

**Response** (200 OK):
```json
{
  "total": 15420
}
```

---

## Load Generator

### Start Load Generation
```
POST /start
```

**Request Body**:
```json
{
  "rps": 100,
  "concurrentUsers": 50,
  "duration": 60
}
```

**Parameters**:
- `rps` (number, required): Requests per second (1-10000)
- `concurrentUsers` (number, optional): Number of concurrent users (default: 50)
- `duration` (number, optional): Duration in seconds, 0 = infinite (default: 0)

**Response** (200 OK):
```json
{
  "message": "Load generation started",
  "rps": 100,
  "concurrentUsers": 50,
  "duration": 60
}
```

**Error Responses**:
- `400 Bad Request`: Invalid RPS value or exceeds maximum

### Stop Load Generation
```
POST /stop
```

**Response** (200 OK):
```json
{
  "message": "Load generation stopped",
  "stats": {
    "totalRequests": 6000,
    "successfulRequests": 5950,
    "failedRequests": 50,
    "totalLatency": 150000
  }
}
```

### Get Load Status
```
GET /status
```

**Response** (200 OK):
```json
{
  "isRunning": true,
  "rps": 100,
  "currentRps": 98.5,
  "concurrentUsers": 50,
  "duration": 60,
  "stats": {
    "totalRequests": 3000,
    "successfulRequests": 2980,
    "failedRequests": 20,
    "totalLatency": 75000
  }
}
```

---

## Metrics Service

### Get Current Metrics
```
GET /current
```

**Response** (200 OK):
```json
{
  "timestamp": 1708000000000,
  "requests": 1250,
  "latency": 45,
  "transactions": {
    "success": 1200,
    "failure": 50,
    "duration": 42
  },
  "cache": {
    "hits": 800,
    "misses": 400,
    "hitRatio": 66.67
  },
  "queue": {
    "jobsAdded": 500,
    "jobsProcessed": 480,
    "jobsFailed": 5,
    "length": 20
  },
  "database": {
    "connections": 8,
    "queryDuration": 15
  },
  "locks": {
    "conflicts": 12,
    "optimisticFailures": 3
  },
  "loadGenerator": {
    "success": 1180,
    "failure": 20,
    "latency": 48
  }
}
```

### Get Metrics History
```
GET /history?count=100
```

**Query Parameters**:
- `count` (number, optional): Number of historical data points (default: 100, max: 3600)

**Response** (200 OK):
```json
[
  {
    "timestamp": 1708000000000,
    "requests": 1250,
    ...
  },
  {
    "timestamp": 1708000001000,
    "requests": 1275,
    ...
  }
]
```

### Reset Metrics
```
POST /reset
```

**Response** (200 OK):
```json
{
  "message": "Metrics reset successfully"
}
```

### Get System Configuration
```
GET /config
```

**Response** (200 OK):
```json
{
  "cacheEnabled": true,
  "queueEnabled": true,
  "shardingEnabled": false,
  "replicationEnabled": false
}
```

### WebSocket Connection
```
ws://localhost:3004
```

**Events**:

#### `connect`
Emitted when client connects to server.

#### `metrics`
Real-time metrics update (every 1 second).

**Payload**:
```json
{
  "timestamp": 1708000000000,
  "requests": 1250,
  "latency": 45,
  ...
}
```

#### `metrics-history`
Historical metrics data sent on connect or on request.

**Payload**: Array of metrics objects

#### Client Events

**`request-history`**
Request historical metrics.

```javascript
socket.emit('request-history', 100);
```

---

## Error Response Format

All services follow a consistent error format:

```json
{
  "error": "Error message describing what went wrong"
}
```

**Common HTTP Status Codes**:
- `200 OK`: Request successful
- `201 Created`: Resource created
- `400 Bad Request`: Invalid input
- `404 Not Found`: Resource not found
- `409 Conflict`: Concurrency conflict
- `429 Too Many Requests`: Rate limit exceeded
- `500 Internal Server Error`: Server error

---

## Rate Limiting

API Gateway applies rate limiting:
- **Window**: 60 seconds
- **Limit**: 1000 requests per IP
- **Response**: 429 status code with `Retry-After` header

---

## CORS

All services enable CORS with:
- **Origin**: `*` (all origins)
- **Methods**: GET, POST, PUT, DELETE
- **Headers**: Content-Type, Authorization

---

## Authentication

**Note**: This is a demonstration project. Authentication is NOT implemented. In production, add:
- JWT tokens
- API keys
- OAuth 2.0
- Request signing

---

## Versioning

Currently: **v1 (implicit)**

Future: Consider URL versioning (`/v2/resources`) or header versioning.

---

## Best Practices

### Idempotency
- Use idempotency keys for critical operations
- PUT and DELETE are naturally idempotent
- POST operations should include unique identifiers

### Retry Logic
- Retry on 429, 500, 502, 503, 504
- Use exponential backoff
- Maximum 3 retry attempts
- Include jitter to prevent thundering herd

### Pagination
Not implemented yet. Future:
```
GET /resources?page=1&limit=50
```

### Filtering
Not implemented yet. Future:
```
GET /resources?userId=1&processed=true
```
