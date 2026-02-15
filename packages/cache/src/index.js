const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const Redis = require('ioredis');

// Get environment variables from process.env
const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379');
const REDIS_PASSWORD = process.env.REDIS_PASSWORD || undefined;
const REDIS_DB = parseInt(process.env.REDIS_DB || '0');

// Redis configuration
const redisConfig = {
  host: REDIS_HOST,
  port: REDIS_PORT,
  password: REDIS_PASSWORD,
  db: REDIS_DB,
  retryStrategy(times) {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  maxRetriesPerRequest: 3,
};

// Create Redis client
const redis = new Redis(redisConfig);

redis.on('connect', () => {
  console.log('Redis connected successfully');
});

redis.on('error', (err) => {
  console.error('Redis connection error:', err.message);
});

/**
 * Get value from cache
 * @param {string} key
 * @returns {Promise<any|null>}
 */
async function get(key) {
  try {
    const value = await redis.get(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error('Cache get error:', error.message);
    return null;
  }
}

/**
 * Set value in cache
 * @param {string} key
 * @param {*} value
 * @param {number} [ttl] - Time to live in seconds
 * @returns {Promise<boolean>}
 */
async function set(key, value, ttl = 300) {
  try {
    const serialized = JSON.stringify(value);
    if (ttl) {
      await redis.setex(key, ttl, serialized);
    } else {
      await redis.set(key, serialized);
    }
    return true;
  } catch (error) {
    console.error('Cache set error:', error.message);
    return false;
  }
}

/**
 * Delete key from cache
 * @param {string} key
 * @returns {Promise<boolean>}
 */
async function del(key) {
  try {
    await redis.del(key);
    return true;
  } catch (error) {
    console.error('Cache delete error:', error.message);
    return false;
  }
}

/**
 * Check if key exists
 * @param {string} key
 * @returns {Promise<boolean>}
 */
async function exists(key) {
  try {
    const result = await redis.exists(key);
    return result === 1;
  } catch (error) {
    console.error('Cache exists error:', error.message);
    return false;
  }
}

/**
 * Set expiration on key
 * @param {string} key
 * @param {number} seconds
 * @returns {Promise<boolean>}
 */
async function expire(key, seconds) {
  try {
    await redis.expire(key, seconds);
    return true;
  } catch (error) {
    console.error('Cache expire error:', error.message);
    return false;
  }
}

/**
 * Increment counter
 * @param {string} key
 * @param {number} [amount=1]
 * @returns {Promise<number>}
 */
async function incr(key, amount = 1) {
  try {
    return await redis.incrby(key, amount);
  } catch (error) {
    console.error('Cache incr error:', error.message);
    return 0;
  }
}

/**
 * Get multiple keys
 * @param {string[]} keys
 * @returns {Promise<Object>}
 */
async function mget(keys) {
  try {
    const values = await redis.mget(keys);
    const result = {};
    keys.forEach((key, index) => {
      result[key] = values[index] ? JSON.parse(values[index]) : null;
    });
    return result;
  } catch (error) {
    console.error('Cache mget error:', error.message);
    return {};
  }
}

/**
 * Flush all cache
 * @returns {Promise<boolean>}
 */
async function flush() {
  try {
    await redis.flushdb();
    return true;
  } catch (error) {
    console.error('Cache flush error:', error.message);
    return false;
  }
}

module.exports = {
  redis,
  get,
  set,
  del,
  exists,
  expire,
  incr,
  mget,
  flush,
};
