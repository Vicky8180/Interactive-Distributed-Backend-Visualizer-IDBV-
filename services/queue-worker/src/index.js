const queue = require('@shared/queue');
const db = require('@shared/database');
const logger = require('@shared/logger');
const { collectMetric } = require('@shared/metrics');
const config = require('@shared/config');

/**
 * Process resource job
 */
async function processResourceJob(job) {
  const startTime = Date.now();
  const { resourceId, userId } = job.data;

  try {
    logger.info('Processing resource job', { jobId: job.id, resourceId, userId });

    // Simulate some processing work
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 100 + 50));

    // Update resource in database
    await db('resources')
      .where({ id: resourceId })
      .update({ processed: true, processed_at: new Date() });

    // Create transaction record
    await db('transactions').insert({
      resource_id: resourceId,
      user_id: userId,
      type: 'process',
      status: 'completed',
      created_at: new Date(),
    });

    const duration = Date.now() - startTime;
    collectMetric('queue_job_processed', 1, { status: 'success' });
    collectMetric('queue_job_duration_ms', duration);

    logger.info('Job completed', { jobId: job.id, resourceId, duration });
    return { success: true, duration };
  } catch (error) {
    const duration = Date.now() - startTime;
    collectMetric('queue_job_processed', 1, { status: 'failure' });
    collectMetric('queue_job_duration_ms', duration);

    logger.error('Job failed', {
      jobId: job.id,
      resourceId,
      error: error.message,
      stack: error.stack,
    });

    // Throw to trigger retry
    throw error;
  }
}

/**
 * Initialize worker
 */
async function startWorker() {
  try {
    logger.info('Starting queue worker');

    const concurrency = parseInt(config.get('QUEUE_CONCURRENCY') || 5);

    // Register job processors
    queue.registerProcessor('process-resource', concurrency, processResourceJob);

    // Handle worker events
    queue.on('completed', (job, result) => {
      logger.info('Job completed successfully', { jobId: job.id });
    });

    queue.on('failed', (job, error) => {
      logger.error('Job failed', { jobId: job.id, error: error.message });
      collectMetric('queue_job_failed', 1);
    });

    queue.on('stalled', (job) => {
      logger.warn('Job stalled', { jobId: job.id });
      collectMetric('queue_job_stalled', 1);
    });

    queue.on('error', (error) => {
      logger.error('Queue error', { error: error.message });
    });

    logger.info('Queue worker started', { concurrency });

    // Keep process running
    process.on('SIGTERM', async () => {
      logger.info('SIGTERM received, shutting down gracefully');
      await queue.close();
      process.exit(0);
    });

    process.on('SIGINT', async () => {
      logger.info('SIGINT received, shutting down gracefully');
      await queue.close();
      process.exit(0);
    });
  } catch (error) {
    logger.error('Failed to start worker', { error: error.message, stack: error.stack });
    process.exit(1);
  }
}

// Start the worker
startWorker();
