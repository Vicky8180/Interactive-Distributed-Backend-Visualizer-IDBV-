const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const Bull = require('bull');

// Get environment variables from process.env (loaded by config package or service entry)  
const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379');
const REDIS_PASSWORD = process.env.REDIS_PASSWORD || undefined;
const REDIS_DB = parseInt(process.env.REDIS_DB || '0');
const QUEUE_MAX_ATTEMPTS = parseInt(process.env.QUEUE_MAX_ATTEMPTS || '3');

// Redis connection for Bull
const redisConfig = {
  host: REDIS_HOST,
  port: REDIS_PORT,
  password: REDIS_PASSWORD,
  db: REDIS_DB,
};

// Create queue instance
const queue = new Bull('idbv-jobs', {
  redis: redisConfig,
  defaultJobOptions: {
    attempts: QUEUE_MAX_ATTEMPTS,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: true,
    removeOnFail: false,
  },
});

queue.on('error', (error) => {
  console.error('Queue error:', error.message);
});

queue.on('waiting', (jobId) => {
  console.log(`Job ${jobId} is waiting`);
});

queue.on('active', (job) => {
  console.log(`Job ${job.id} has started`);
});

queue.on('completed', (job, result) => {
  console.log(`Job ${job.id} completed with result:`, result);
});

queue.on('failed', (job, err) => {
  console.error(`Job ${job.id} failed with error:`, err.message);
});

/**
 * Add job to queue
 * @param {string} name - Job name
 * @param {Object} data - Job data
 * @param {Object} [opts] - Job options
 * @returns {Promise<Object>} Job instance
 */
async function add(name, data, opts = {}) {
  try {
    const job = await queue.add(name, data, opts);
    return job;
  } catch (error) {
    console.error('Failed to add job:', error.message);
    throw error;
  }
}

// Store original Bull queue methods before extending
const _originalGetJobCounts = queue.getJobCounts.bind(queue);
const _originalGetWaiting = queue.getWaiting.bind(queue);
const _originalGetActive = queue.getActive.bind(queue);
const _originalGetFailed = queue.getFailed.bind(queue);
const _originalClean = queue.clean.bind(queue);

/**
 * Process jobs
 * @param {string} name - Job name
 * @param {number} [concurrency=5] - Number of concurrent jobs
 * @param {Function} processor - Job processor function
 */
function registerProcessor(name, concurrency, processor) {
  if (typeof concurrency === 'function') {
    processor = concurrency;
    concurrency = 5;
  }

  queue.process(name, concurrency, processor);
}

/**
 * Get job counts
 * @returns {Promise<Object>}
 */
async function getJobCounts() {
  try {
    return await _originalGetJobCounts();
  } catch (error) {
    console.error('Failed to get job counts:', error.message);
    return { waiting: 0, active: 0, completed: 0, failed: 0, delayed: 0 };
  }
}

/**
 * Get waiting jobs
 * @param {number} [start=0]
 * @param {number} [end=10]
 * @returns {Promise<Array>}
 */
async function getWaiting(start = 0, end = 10) {
  try {
    return await _originalGetWaiting(start, end);
  } catch (error) {
    console.error('Failed to get waiting jobs:', error.message);
    return [];
  }
}

/**
 * Get active jobs
 * @param {number} [start=0]
 * @param {number} [end=10]
 * @returns {Promise<Array>}
 */
async function getActive(start = 0, end = 10) {
  try {
    return await _originalGetActive(start, end);
  } catch (error) {
    console.error('Failed to get active jobs:', error.message);
    return [];
  }
}

/**
 * Get failed jobs
 * @param {number} [start=0]
 * @param {number} [end=10]
 * @returns {Promise<Array>}
 */
async function getFailed(start = 0, end = 10) {
  try {
    return await _originalGetFailed(start, end);
  } catch (error) {
    console.error('Failed to get failed jobs:', error.message);
    return [];
  }
}

/**
 * Clean old jobs
 * @param {number} grace - Grace period in ms
 * @param {string} [status='completed'] - Job status to clean
 * @returns {Promise<Array>}
 */
async function clean(grace, status = 'completed') {
  try {
    return await _originalClean(grace, status);
  } catch (error) {
    console.error('Failed to clean jobs:', error.message);
    return [];
  }
}

/**
 * Pause queue
 * @returns {Promise<void>}
 */
async function pause() {
  await queue.pause();
}

/**
 * Resume queue
 * @returns {Promise<void>}
 */
async function resume() {
  await queue.resume();
}

/**
 * Close queue connection
 * @returns {Promise<void>}
 */
async function close() {
  await queue.close();
}

// Export queue and utility functions
module.exports = queue;
module.exports.add = add;
module.exports.registerProcessor = registerProcessor;
module.exports.getJobCounts = getJobCounts;
module.exports.getWaiting = getWaiting;
module.exports.getActive = getActive;
module.exports.getFailed = getFailed;
module.exports.clean = clean;
module.exports.pause = pause;
module.exports.resume = resume;
module.exports.close = close;
module.exports.on = queue.on.bind(queue);
