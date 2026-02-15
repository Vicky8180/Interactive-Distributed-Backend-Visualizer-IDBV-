# System Metrics Guide

## Overview

This document describes all metrics collected by the IDBV system and how to interpret them.

---

## Metric Categories

### 1. HTTP Metrics

#### `http_request_total`
- **Type**: Counter
- **Description**: Total number of HTTP requests processed
- **Labels**: `method` (GET, POST, PUT, DELETE), `status` (200, 201, 404, 500, etc.)
- **Source**: API Gateway

#### `http_request_duration_ms`
- **Type**: Histogram
- **Description**: HTTP request duration in milliseconds
- **Labels**: `method`
- **Source**: API Gateway
- **Target**: P95 < 200ms, P99 < 500ms

---

### 2. Transaction Metrics

#### `transaction_success`
- **Type**: Counter
- **Description**: Number of successful database transactions
- **Source**: Application Service

#### `transaction_failure`
- **Type**: Counter
- **Description**: Number of failed database transactions
- **Source**: Application Service
- **Alert**: Rate > 5% of total transactions

#### `transaction_duration_ms`
- **Type**: Histogram
- **Description**: Transaction execution time in milliseconds
- **Source**: Application Service
- **Target**: P95 < 100ms

---

### 3. Cache Metrics

#### `cache_hit`
- **Type**: Counter
- **Description**: Number of successful cache hits
- **Source**: Application Service

#### `cache_miss`
- **Type**: Counter
- **Description**: Number of cache misses
- **Source**: Application Service

#### **Derived: Cache Hit Ratio**
- **Formula**: `(cache_hit / (cache_hit + cache_miss)) * 100`
- **Target**: > 70% for read-heavy workloads

---

### 4. Queue Metrics

#### `queue_job_added`
- **Type**: Counter
- **Description**: Number of jobs added to queue
- **Source**: Application Service

#### `queue_job_processed`
- **Type**: Counter
- **Description**: Number of jobs successfully processed
- **Labels**: `status` (success, failure)
- **Source**: Queue Worker

#### `queue_job_failed`
- **Type**: Counter
- **Description**: Number of failed job executions
- **Source**: Queue Worker
- **Alert**: Failure rate > 10%

#### `queue_job_stalled`
- **Type**: Counter
- **Description**: Number of stalled jobs (worker died mid-processing)
- **Source**: Queue Worker

#### `queue_job_duration_ms`
- **Type**: Histogram
- **Description**: Job processing time in milliseconds
- **Source**: Queue Worker

#### **Derived: Queue Length**
- **Formula**: Waiting + Active jobs
- **Alert**: Length > 1000 (backlog building)

---

### 5. Database Metrics

#### Active Connections
- **Query**: `SELECT count(*) FROM pg_stat_activity WHERE datname = 'idbv'`
- **Target**: < 80% of max connections

#### Query Duration
- **Source**: PostgreSQL `pg_stat_statements`
- **Target**: P95 < 50ms

---

### 6. Lock Metrics

#### `lock_conflict`
- **Type**: Counter
- **Description**: Number of deadlocks or lock conflicts detected
- **Source**: Application Service
- **Indicates**: High concurrency contention

#### `optimistic_lock_failure`
- **Type**: Counter
- **Description**: Number of optimistic locking version conflicts
- **Source**: Application Service
- **Indicates**: Concurrent updates to same resource

---

### 7. Load Generator Metrics

#### `load_generator_request_success`
- **Type**: Counter
- **Description**: Successful requests from load generator
- **Source**: Load Generator

#### `load_generator_request_failure`
- **Type**: Counter
- **Description**: Failed requests from load generator
- **Source**: Load Generator

#### `load_generator_latency_ms`
- **Type**: Histogram
- **Description**: End-to-end latency measured by load generator
- **Source**: Load Generator
- **Note**: Includes network and all processing time

#### `load_generator_batch_complete`
- **Type**: Counter
- **Description**: Number of load generation batches completed
- **Labels**: `batchSize`
- **Source**: Load Generator

#### `load_generator_started`
- **Type**: Counter
- **Description**: Number of times load generation started
- **Source**: Load Generator

#### `load_generator_stopped`
- **Type**: Counter
- **Description**: Number of times load generation stopped
- **Source**: Load Generator

---

## Real-Time Metrics Dashboard

The Metrics Service aggregates all metrics and streams them via WebSocket every 1 second.

### Metrics Payload Structure

```javascript
{
  timestamp: 1708000000000,
  
  requests: 1250,              // Total HTTP requests/sec
  latency: 45,                 // Average HTTP latency (ms)
  
  transactions: {
    success: 1200,             // Successful transactions
    failure: 50,               // Failed transactions
    duration: 42               // Avg transaction time (ms)
  },
  
  cache: {
    hits: 800,                 // Cache hits
    misses: 400,               // Cache misses
    hitRatio: 66.67           // Hit ratio percentage
  },
  
  queue: {
    jobsAdded: 500,            // Jobs added to queue
    jobsProcessed: 480,        // Jobs completed
    jobsFailed: 5,             // Jobs failed
    length: 20                 // Current queue length
  },
  
  database: {
    connections: 8,            // Active DB connections
    queryDuration: 15          // Avg query time (ms)
  },
  
  locks: {
    conflicts: 12,             // Lock conflicts
    optimisticFailures: 3      // Optimistic lock failures
  },
  
  loadGenerator: {
    success: 1180,             // Successful load requests
    failure: 20,               // Failed load requests
    latency: 48                // Avg load latency (ms)
  }
}
```

---

## Metric Analysis

### Performance Indicators

#### Healthy System
```
requests: > 0
latency: < 100ms
transactions.failure: < 5% of success
cache.hitRatio: > 70%
queue.length: < 100
locks.conflicts: < 10/sec
```

#### System Under Load
```
requests: 1000-5000
latency: 100-300ms
transactions.failure: 5-10% of success
cache.hitRatio: 50-70%
queue.length: 100-500
locks.conflicts: 10-50/sec
```

#### System Overloaded
```
requests: > 5000
latency: > 500ms
transactions.failure: > 10% of success
cache.hitRatio: < 50%
queue.length: > 1000
locks.conflicts: > 100/sec
```

---

## Alerting Thresholds

### Critical Alerts

1. **Error Rate > 10%**
   ```
   (transaction_failure / transaction_success) > 0.1
   ```

2. **High Latency**
   ```
   P95(http_request_duration_ms) > 1000
   ```

3. **Queue Backlog**
   ```
   queue.length > 5000
   ```

4. **Database Connections Exhausted**
   ```
   database.connections >= max_connections * 0.95
   ```

### Warning Alerts

1. **Degraded Performance**
   ```
   P95(http_request_duration_ms) > 500
   ```

2. **Low Cache Hit Ratio**
   ```
   cache.hitRatio < 50%
   ```

3. **High Lock Contention**
   ```
   locks.conflicts > 50/sec
   ```

---

## Metric Collection Implementation

### In-Memory Store
- Metrics stored in Map structure
- Sliding window (last 1000 values per metric)
- Automatic aggregation (sum, avg, min, max)

### Collection Interval
- Default: 1000ms (1 second)
- Configurable via `METRICS_COLLECT_INTERVAL`

### Retention
- In-memory: Last 3600 data points (1 hour at 1s interval)
- For long-term storage, integrate with Prometheus or InfluxDB

---

## Best Practices

### Metric Naming
- Use lowercase with underscores
- Include units in name (e.g., `_ms`, `_bytes`)
- Use consistent labels

### Cardinality
- Avoid high-cardinality labels (user IDs, timestamps)
- Use bounded label values

### Aggregation
- Pre-aggregate where possible
- Use histograms for latency
- Use counters for totals

---

## Monitoring Tools Integration

### Prometheus
Export metrics in Prometheus format:
```javascript
// Example metric export
http_requests_total{method="GET",status="200"} 1250
```

### Grafana
Create dashboards with panels for:
- Request rate (requests/sec)
- Latency percentiles (P50, P95, P99)
- Error rate
- Cache hit ratio
- Queue length
- Database connections

### Datadog / New Relic
Use agent to forward metrics to cloud monitoring platforms.

---

## Troubleshooting with Metrics

### High Latency Investigation

1. Check `http_request_duration_ms` - Is gateway slow?
2. Check `transaction_duration_ms` - Is database slow?
3. Check `cache.hitRatio` - Are we missing cache?
4. Check `database.queryDuration` - Are queries slow?
5. Check `locks.conflicts` - Is there contention?

### High Error Rate Investigation

1. Check `transaction_failure` - Database issues?
2. Check `queue_job_failed` - Worker issues?
3. Check `load_generator_failure` - Client issues?
4. Review error logs for details

### Queue Backlog Investigation

1. Check `queue.length` - How big is backlog?
2. Check `queue_job_duration_ms` - Are jobs slow?
3. Check worker count - Need more workers?
4. Check `queue_job_failed` - Are jobs failing?

---

## Future Enhancements

- [ ] Distributed tracing integration (Jaeger, Zipkin)
- [ ] Custom business metrics
- [ ] SLA tracking
- [ ] Anomaly detection
- [ ] Automated alerting
- [ ] Metric correlation analysis
