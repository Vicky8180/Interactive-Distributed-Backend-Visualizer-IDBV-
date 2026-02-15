const express = require('express');
const logger = require('@shared/logger');
const { collectMetric } = require('@shared/metrics');
const config = require('@shared/config');
const db = require('@shared/database');
const cache = require('@shared/cache');
const queue = require('@shared/queue');

const app = express();
const PORT = config.get('APPLICATION_SERVICE_PORT') || 3001;

app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'application-service',
    timestamp: new Date().toISOString(),
  });
});

// Create resource with transaction
app.post('/resources', async (req, res) => {
  const startTime = Date.now();
  try {
    const { userId, data } = req.body;

    // Check cache first if enabled
    const cacheEnabled = config.get('CACHE_ENABLED') === 'true';
    if (cacheEnabled) {
      const cached = await cache.get(`resource:${userId}`);
      if (cached) {
        collectMetric('cache_hit', 1);
        return res.json({ cached: true, data: cached });
      }
      collectMetric('cache_miss', 1);
    }

    // Begin database transaction
    const result = await db.transaction(async (trx) => {
      // Simulate lock contention by updating same resource
      const resource = await trx('resources')
        .insert({ user_id: userId, data: JSON.stringify(data), created_at: new Date() })
        .returning('*');

      // Queue background job if enabled
      const queueEnabled = config.get('QUEUE_ENABLED') === 'true';
      if (queueEnabled) {
        await queue.add('process-resource', { resourceId: resource[0].id, userId });
        collectMetric('queue_job_added', 1);
      }

      return resource[0];
    });

    // Update cache
    if (cacheEnabled) {
      await cache.set(`resource:${userId}`, result, 300); // 5 min TTL
    }

    const duration = Date.now() - startTime;
    collectMetric('transaction_duration_ms', duration);
    collectMetric('transaction_success', 1);

    logger.info('Resource created', { userId, resourceId: result.id, duration });
    res.status(201).json(result);
  } catch (error) {
    const duration = Date.now() - startTime;
    collectMetric('transaction_duration_ms', duration);
    collectMetric('transaction_failure', 1);

    // Check if it's a lock conflict
    if (error.code === '40P01' || error.message.includes('deadlock')) {
      collectMetric('lock_conflict', 1);
      logger.warn('Lock conflict detected', { error: error.message });
      return res.status(409).json({ error: 'Resource conflict, please retry' });
    }

    logger.error('Transaction failed', { error: error.message, stack: error.stack });
    res.status(500).json({ error: 'Transaction failed' });
  }
});

// Get resource
app.get('/resources/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Check cache
    const cacheEnabled = config.get('CACHE_ENABLED') === 'true';
    if (cacheEnabled) {
      const cached = await cache.get(`resource:${id}`);
      if (cached) {
        collectMetric('cache_hit', 1);
        return res.json({ cached: true, data: cached });
      }
      collectMetric('cache_miss', 1);
    }

    // Query database
    const resource = await db('resources').where({ id }).first();

    if (!resource) {
      return res.status(404).json({ error: 'Resource not found' });
    }

    // Update cache
    if (cacheEnabled) {
      await cache.set(`resource:${id}`, resource, 300);
    }

    res.json(resource);
  } catch (error) {
    logger.error('Failed to get resource', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve resource' });
  }
});

// Update resource with optimistic locking
app.put('/resources/:id', async (req, res) => {
  const startTime = Date.now();
  try {
    const { id } = req.params;
    const { data, version } = req.body;

    const result = await db.transaction(async (trx) => {
      // Lock row for update
      const current = await trx('resources').where({ id }).forUpdate().first();

      if (!current) {
        throw new Error('Resource not found');
      }

      // Check version for optimistic locking
      if (version && current.version !== version) {
        collectMetric('optimistic_lock_failure', 1);
        throw new Error('Version conflict');
      }

      // Update resource
      const updated = await trx('resources')
        .where({ id })
        .update({
          data: JSON.stringify(data),
          version: (current.version || 0) + 1,
          updated_at: new Date(),
        })
        .returning('*');

      return updated[0];
    });

    // Invalidate cache
    const cacheEnabled = config.get('CACHE_ENABLED') === 'true';
    if (cacheEnabled) {
      await cache.del(`resource:${id}`);
    }

    const duration = Date.now() - startTime;
    collectMetric('transaction_duration_ms', duration);
    collectMetric('transaction_success', 1);

    res.json(result);
  } catch (error) {
    const duration = Date.now() - startTime;
    collectMetric('transaction_duration_ms', duration);

    if (error.message === 'Version conflict') {
      return res.status(409).json({ error: 'Resource was modified, please retry' });
    }

    logger.error('Update failed', { error: error.message });
    res.status(500).json({ error: 'Update failed' });
  }
});

// Stats endpoint
app.get('/stats', async (req, res) => {
  try {
    const stats = await db('resources').count('* as total').first();
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get stats', { error: error.message });
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

// Start server
app.listen(PORT, () => {
  logger.info(`Application Service listening on port ${PORT}`);
});

module.exports = app;
