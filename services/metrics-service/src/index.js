const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const logger = require('@shared/logger');
const { getMetrics, resetMetrics } = require('@shared/metrics');
const config = require('@shared/config');
const db = require('@shared/database');
const cache = require('@shared/cache');
const queue = require('@shared/queue');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const PORT = config.get('METRICS_SERVICE_PORT') || 3004;
const COLLECT_INTERVAL = parseInt(config.get('METRICS_COLLECT_INTERVAL') || 1000);

app.use(express.json());

// Store aggregated metrics
let metricsHistory = [];
const MAX_HISTORY = 3600; // Keep 1 hour of metrics at 1s intervals

/**
 * Collect system metrics from all sources
 */
async function collectSystemMetrics() {
  try {
    const metrics = {
      timestamp: Date.now(),
      requests: getMetrics('http_request_total') || 0,
      latency: getMetrics('http_request_duration_ms') || 0,
      transactions: {
        success: getMetrics('transaction_success') || 0,
        failure: getMetrics('transaction_failure') || 0,
        duration: getMetrics('transaction_duration_ms') || 0,
      },
      cache: {
        hits: getMetrics('cache_hit') || 0,
        misses: getMetrics('cache_miss') || 0,
        hitRatio: calculateHitRatio(),
      },
      queue: {
        jobsAdded: getMetrics('queue_job_added') || 0,
        jobsProcessed: getMetrics('queue_job_processed') || 0,
        jobsFailed: getMetrics('queue_job_failed') || 0,
        length: await getQueueLength(),
      },
      database: {
        connections: await getDbConnections(),
        queryDuration: 0, // TODO: Implement query timing
      },
      locks: {
        conflicts: getMetrics('lock_conflict') || 0,
        optimisticFailures: getMetrics('optimistic_lock_failure') || 0,
      },
      loadGenerator: {
        success: getMetrics('load_generator_request_success') || 0,
        failure: getMetrics('load_generator_request_failure') || 0,
        latency: getMetrics('load_generator_latency_ms') || 0,
      },
    };

    // Add to history
    metricsHistory.push(metrics);
    if (metricsHistory.length > MAX_HISTORY) {
      metricsHistory.shift();
    }

    return metrics;
  } catch (error) {
    logger.error('Failed to collect metrics', { error: error.message });
    return null;
  }
}

/**
 * Calculate cache hit ratio
 */
function calculateHitRatio() {
  const hits = getMetrics('cache_hit') || 0;
  const misses = getMetrics('cache_miss') || 0;
  const total = hits + misses;
  return total > 0 ? ((hits / total) * 100).toFixed(2) : 0;
}

/**
 * Get queue length
 */
async function getQueueLength() {
  try {
    const counts = await queue.getJobCounts();
    return counts.waiting + counts.active;
  } catch (error) {
    return 0;
  }
}

/**
 * Get database connections
 */
async function getDbConnections() {
  try {
    const result = await db.raw(`
      SELECT count(*) as total 
      FROM pg_stat_activity 
      WHERE datname = current_database()
    `);
    return parseInt(result.rows[0].total);
  } catch (error) {
    return 0;
  }
}

/**
 * Start metrics collection and broadcasting
 */
function startMetricsCollection() {
  setInterval(async () => {
    const metrics = await collectSystemMetrics();
    if (metrics) {
      // Broadcast to all connected clients
      io.emit('metrics', metrics);
    }
  }, COLLECT_INTERVAL);

  logger.info('Metrics collection started', { interval: COLLECT_INTERVAL });
}

// Socket.IO connection handler
io.on('connection', (socket) => {
  logger.info('Client connected', { socketId: socket.id });

  // Send initial metrics history
  socket.emit('metrics-history', metricsHistory.slice(-100)); // Last 100 data points

  socket.on('disconnect', () => {
    logger.info('Client disconnected', { socketId: socket.id });
  });

  socket.on('request-history', (count) => {
    const historyCount = Math.min(count || 100, metricsHistory.length);
    socket.emit('metrics-history', metricsHistory.slice(-historyCount));
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'metrics-service',
    timestamp: new Date().toISOString(),
    connectedClients: io.engine.clientsCount,
  });
});

// Get current metrics (HTTP endpoint)
app.get('/current', async (req, res) => {
  try {
    const metrics = await collectSystemMetrics();
    res.json(metrics);
  } catch (error) {
    logger.error('Failed to get metrics', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve metrics' });
  }
});

// Get metrics history
app.get('/history', (req, res) => {
  const count = parseInt(req.query.count) || 100;
  const historyCount = Math.min(count, metricsHistory.length);
  res.json(metricsHistory.slice(-historyCount));
});

// Reset metrics
app.post('/reset', (req, res) => {
  resetMetrics();
  metricsHistory = [];
  logger.info('Metrics reset');
  res.json({ message: 'Metrics reset successfully' });
});

// Get system configuration
app.get('/config', (req, res) => {
  res.json({
    cacheEnabled: config.get('CACHE_ENABLED') === 'true',
    queueEnabled: config.get('QUEUE_ENABLED') === 'true',
    shardingEnabled: config.get('SHARDING_ENABLED') === 'true',
    replicationEnabled: config.get('REPLICATION_ENABLED') === 'true',
  });
});

// Start server
server.listen(PORT, () => {
  logger.info(`Metrics Service listening on port ${PORT}`);
  startMetricsCollection();
});

module.exports = { app, io };
