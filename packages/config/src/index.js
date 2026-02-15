const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

// Find the .env file - search up the directory tree
let envPath = path.resolve(__dirname, '../../../.env');
if (!fs.existsSync(envPath)) {
  // Try current working directory
  envPath = path.resolve(process.cwd(), '.env');
}

// Load environment variables
const result = dotenv.config({ path: envPath });

if (result.error) {
  console.warn('Warning: .env file not found, using process environment variables only');
}

/**
 * Configuration manager
 */
class Config {
  constructor() {
    this.config = process.env;
  }

  /**
   * Get configuration value
   * @param {string} key
   * @param {*} [defaultValue]
   * @returns {string|undefined}
   */
  get(key, defaultValue = undefined) {
    return this.config[key] !== undefined ? this.config[key] : defaultValue;
  }

  /**
   * Get configuration value as integer
   * @param {string} key
   * @param {number} [defaultValue]
   * @returns {number}
   */
  getInt(key, defaultValue = 0) {
    const value = this.get(key);
    return value !== undefined ? parseInt(value, 10) : defaultValue;
  }

  /**
   * Get configuration value as boolean
   * @param {string} key
   * @param {boolean} [defaultValue]
   * @returns {boolean}
   */
  getBool(key, defaultValue = false) {
    const value = this.get(key);
    if (value === undefined) return defaultValue;
    return value === 'true' || value === '1' || value === 'yes';
  }

  /**
   * Check if key exists
   * @param {string} key
   * @returns {boolean}
   */
  has(key) {
    return this.config[key] !== undefined;
  }

  /**
   * Set configuration value (for testing)
   * @param {string} key
   * @param {string} value
   */
  set(key, value) {
    this.config[key] = value;
  }

  /**
   * Get all configuration
   * @returns {Object}
   */
  getAll() {
    return { ...this.config };
  }
}

// Export singleton instance
module.exports = new Config();
