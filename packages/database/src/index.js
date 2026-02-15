const knex = require('knex');
const path = require('path');

// Load knexfile config
const environment = process.env.NODE_ENV || 'development';
const knexfile = require('../knexfile.js');
const config = knexfile[environment];

// Create database instance
const db = knex(config);

// Test connection
db.raw('SELECT 1')
  .then(() => {
    console.log('Database connected successfully');
  })
  .catch((err) => {
    console.error('Database connection failed:', err.message);
  });

/**
 * Execute query with retry logic
 * @param {Function} queryFn - Query function
 * @param {number} [maxRetries=3] - Maximum retry attempts
 * @returns {Promise<*>}
 */
async function withRetry(queryFn, maxRetries = 3) {
  let lastError;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await queryFn();
    } catch (error) {
      lastError = error;

      // Check if error is retryable (deadlock, serialization failure)
      const isRetryable =
        error.code === '40P01' || // Deadlock
        error.code === '40001' || // Serialization failure
        error.message.includes('deadlock') ||
        error.message.includes('could not serialize');

      if (!isRetryable || attempt === maxRetries) {
        throw error;
      }

      // Exponential backoff
      const delay = Math.min(100 * Math.pow(2, attempt - 1), 1000);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

/**
 * Create a transaction wrapper
 * @param {Function} callback
 * @returns {Promise<*>}
 */
async function transaction(callback) {
  return withRetry(async () => {
    return db.transaction(callback);
  });
}

module.exports = db;
module.exports.withRetry = withRetry;
module.exports.transaction = transaction;
