const express = require('express');
const axios = require('axios');
const logger = require('@shared/logger');
const { collectMetric } = require('@shared/metrics');
const config = require('@shared/config');

const app = express();
const PORT = config.get('LOAD_GENERATOR_PORT') || 3002;

app.use(express.json());

// Load generation state
let loadState = {
  isRunning: false,
  rps: 0,
  concurrentUsers: 0,
  duration: 0,
  startTime: null,
  intervalId: null,
  stats: {
    totalRequests: 0,
    successfulRequests: 0,
    failedRequests: 0,
    totalLatency: 0,
  },
};

/**
 * Generate a single request to the application service
 */
async function generateRequest() {
  const startTime = Date.now();
  try {
    const userId = Math.floor(Math.random() * 1000) + 1;
    const data = { value: Math.random(), timestamp: Date.now() };

    const response = await axios.post(
      `http://localhost:${config.get('API_GATEWAY_PORT')}/api/resources`,
      { userId, data },
      { timeout: 5000 }
    );

    const latency = Date.now() - startTime;
    loadState.stats.successfulRequests++;
    loadState.stats.totalLatency += latency;

    collectMetric('load_generator_request_success', 1);
    collectMetric('load_generator_latency_ms', latency);

    return { success: true, latency, status: response.status };
  } catch (error) {
    const latency = Date.now() - startTime;
    loadState.stats.failedRequests++;

    collectMetric('load_generator_request_failure', 1);
    collectMetric('load_generator_latency_ms', latency);

    logger.warn('Request failed', { error: error.message, latency });
    return { success: false, latency, error: error.message };
  }
}

/**
 * Generate load based on RPS and concurrent users
 */
function startLoadGeneration() {
  if (loadState.isRunning) {
    return;
  }

  loadState.isRunning = true;
  loadState.startTime = Date.now();
  loadState.stats = {
    totalRequests: 0,
    successfulRequests: 0,
    failedRequests: 0,
    totalLatency: 0,
  };

  logger.info('Starting load generation', {
    rps: loadState.rps,
    concurrentUsers: loadState.concurrentUsers,
    duration: loadState.duration,
  });

  // Calculate interval between batches (in ms)
  const intervalMs = 1000; // Generate load every second
  const requestsPerInterval = loadState.rps;

  loadState.intervalId = setInterval(async () => {
    // Check if duration exceeded
    if (loadState.duration > 0) {
      const elapsed = (Date.now() - loadState.startTime) / 1000;
      if (elapsed >= loadState.duration) {
        stopLoadGeneration();
        return;
      }
    }

    // Generate batch of requests
    const promises = [];
    for (let i = 0; i < requestsPerInterval; i++) {
      promises.push(generateRequest());
      loadState.stats.totalRequests++;

      // Add small delay between requests to simulate concurrent users
      if (i < requestsPerInterval - 1) {
        await new Promise((resolve) => setTimeout(resolve, intervalMs / requestsPerInterval));
      }
    }

    // Wait for all requests in batch
    await Promise.allSettled(promises);

    collectMetric('load_generator_batch_complete', 1, { batchSize: requestsPerInterval });
  }, intervalMs);

  collectMetric('load_generator_started', 1);
}

/**
 * Stop load generation
 */
function stopLoadGeneration() {
  if (!loadState.isRunning) {
    return;
  }

  if (loadState.intervalId) {
    clearInterval(loadState.intervalId);
    loadState.intervalId = null;
  }

  const duration = (Date.now() - loadState.startTime) / 1000;
  const avgLatency =
    loadState.stats.totalRequests > 0
      ? loadState.stats.totalLatency / loadState.stats.totalRequests
      : 0;

  logger.info('Stopped load generation', {
    duration,
    totalRequests: loadState.stats.totalRequests,
    successful: loadState.stats.successfulRequests,
    failed: loadState.stats.failedRequests,
    avgLatency: avgLatency.toFixed(2),
  });

  loadState.isRunning = false;
  collectMetric('load_generator_stopped', 1);
}

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'load-generator',
    timestamp: new Date().toISOString(),
  });
});

// Start load generation
app.post('/start', (req, res) => {
  try {
    const { rps, concurrentUsers, duration } = req.body;

    if (!rps || rps <= 0) {
      return res.status(400).json({ error: 'Invalid RPS value' });
    }

    const maxRps = parseInt(config.get('MAX_RPS') || 10000);
    if (rps > maxRps) {
      return res.status(400).json({ error: `RPS exceeds maximum of ${maxRps}` });
    }

    loadState.rps = rps;
    loadState.concurrentUsers = concurrentUsers || 50;
    loadState.duration = duration || 0; // 0 = infinite

    startLoadGeneration();

    res.json({
      message: 'Load generation started',
      rps,
      concurrentUsers: loadState.concurrentUsers,
      duration: loadState.duration,
    });
  } catch (error) {
    logger.error('Failed to start load generation', { error: error.message });
    res.status(500).json({ error: 'Failed to start load generation' });
  }
});

// Stop load generation
app.post('/stop', (req, res) => {
  try {
    stopLoadGeneration();
    res.json({
      message: 'Load generation stopped',
      stats: loadState.stats,
    });
  } catch (error) {
    logger.error('Failed to stop load generation', { error: error.message });
    res.status(500).json({ error: 'Failed to stop load generation' });
  }
});

// Get current status
app.get('/status', (req, res) => {
  const currentRps =
    loadState.isRunning && loadState.startTime
      ? loadState.stats.totalRequests / ((Date.now() - loadState.startTime) / 1000)
      : 0;

  res.json({
    isRunning: loadState.isRunning,
    rps: loadState.rps,
    currentRps: currentRps.toFixed(2),
    concurrentUsers: loadState.concurrentUsers,
    duration: loadState.duration,
    stats: loadState.stats,
  });
});

// Start server
app.listen(PORT, () => {
  logger.info(`Load Generator listening on port ${PORT}`);
});

module.exports = app;
