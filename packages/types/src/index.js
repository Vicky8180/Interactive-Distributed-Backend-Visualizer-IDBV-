/**
 * @typedef {Object} Resource
 * @property {number} id
 * @property {number} user_id
 * @property {string} data
 * @property {number} [version]
 * @property {boolean} [processed]
 * @property {Date} created_at
 * @property {Date} [updated_at]
 * @property {Date} [processed_at]
 */

/**
 * @typedef {Object} Transaction
 * @property {number} id
 * @property {number} resource_id
 * @property {number} user_id
 * @property {string} type
 * @property {string} status
 * @property {Date} created_at
 */

/**
 * @typedef {Object} User
 * @property {number} id
 * @property {string} name
 * @property {string} email
 * @property {Date} created_at
 */

/**
 * @typedef {Object} MetricData
 * @property {string} name
 * @property {number} value
 * @property {Object.<string, string>} [labels]
 * @property {number} timestamp
 */

/**
 * @typedef {Object} LoadConfig
 * @property {number} rps - Requests per second
 * @property {number} concurrentUsers - Number of concurrent users
 * @property {number} duration - Duration in seconds (0 = infinite)
 */

/**
 * @typedef {Object} QueueJob
 * @property {string} id
 * @property {string} name
 * @property {Object} data
 * @property {number} attempts
 * @property {Date} timestamp
 */

/**
 * @typedef {Object} SystemMetrics
 * @property {number} timestamp
 * @property {number} requests
 * @property {number} latency
 * @property {TransactionMetrics} transactions
 * @property {CacheMetrics} cache
 * @property {QueueMetrics} queue
 * @property {DatabaseMetrics} database
 * @property {LockMetrics} locks
 */

/**
 * @typedef {Object} TransactionMetrics
 * @property {number} success
 * @property {number} failure
 * @property {number} duration
 */

/**
 * @typedef {Object} CacheMetrics
 * @property {number} hits
 * @property {number} misses
 * @property {number} hitRatio
 */

/**
 * @typedef {Object} QueueMetrics
 * @property {number} jobsAdded
 * @property {number} jobsProcessed
 * @property {number} jobsFailed
 * @property {number} length
 */

/**
 * @typedef {Object} DatabaseMetrics
 * @property {number} connections
 * @property {number} queryDuration
 */

/**
 * @typedef {Object} LockMetrics
 * @property {number} conflicts
 * @property {number} optimisticFailures
 */

// Constants
const MetricTypes = {
  COUNTER: 'counter',
  GAUGE: 'gauge',
  HISTOGRAM: 'histogram',
};

const TransactionStatus = {
  PENDING: 'pending',
  COMPLETED: 'completed',
  FAILED: 'failed',
};

const JobStatus = {
  WAITING: 'waiting',
  ACTIVE: 'active',
  COMPLETED: 'completed',
  FAILED: 'failed',
  DELAYED: 'delayed',
};

const ServiceNames = {
  API_GATEWAY: 'api-gateway',
  APPLICATION_SERVICE: 'application-service',
  LOAD_GENERATOR: 'load-generator',
  QUEUE_WORKER: 'queue-worker',
  METRICS_SERVICE: 'metrics-service',
};

module.exports = {
  MetricTypes,
  TransactionStatus,
  JobStatus,
  ServiceNames,
};
