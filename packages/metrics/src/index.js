/**
 * Simple in-memory metrics store
 */
class MetricsStore {
  constructor() {
    this.metrics = new Map();
  }

  /**
   * Collect a metric value
   * @param {string} name - Metric name
   * @param {number} value - Metric value
   * @param {Object} [labels] - Optional labels
   */
  collect(name, value, labels = {}) {
    const key = this.buildKey(name, labels);

    if (!this.metrics.has(key)) {
      this.metrics.set(key, {
        name,
        labels,
        values: [],
        sum: 0,
        count: 0,
        min: Infinity,
        max: -Infinity,
      });
    }

    const metric = this.metrics.get(key);
    metric.values.push({ value, timestamp: Date.now() });
    metric.sum += value;
    metric.count += 1;
    metric.min = Math.min(metric.min, value);
    metric.max = Math.max(metric.max, value);

    // Keep only last 1000 values to prevent memory issues
    if (metric.values.length > 1000) {
      const removed = metric.values.shift();
      metric.sum -= removed.value;
      metric.count -= 1;
    }
  }

  /**
   * Get metric value (returns sum)
   * @param {string} name
   * @param {Object} [labels]
   * @returns {number|null}
   */
  get(name, labels = {}) {
    const key = this.buildKey(name, labels);
    const metric = this.metrics.get(key);
    return metric ? metric.sum : null;
  }

  /**
   * Get metric statistics
   * @param {string} name
   * @param {Object} [labels]
   * @returns {Object|null}
   */
  getStats(name, labels = {}) {
    const key = this.buildKey(name, labels);
    const metric = this.metrics.get(key);

    if (!metric) {
      return null;
    }

    return {
      name: metric.name,
      labels: metric.labels,
      sum: metric.sum,
      count: metric.count,
      min: metric.min,
      max: metric.max,
      avg: metric.count > 0 ? metric.sum / metric.count : 0,
    };
  }

  /**
   * Get all metrics
   * @returns {Array}
   */
  getAll() {
    const result = [];
    for (const [key, metric] of this.metrics.entries()) {
      result.push({
        name: metric.name,
        labels: metric.labels,
        sum: metric.sum,
        count: metric.count,
        min: metric.min,
        max: metric.max,
        avg: metric.count > 0 ? metric.sum / metric.count : 0,
      });
    }
    return result;
  }

  /**
   * Reset all metrics
   */
  reset() {
    this.metrics.clear();
  }

  /**
   * Reset specific metric
   * @param {string} name
   * @param {Object} [labels]
   */
  resetMetric(name, labels = {}) {
    const key = this.buildKey(name, labels);
    this.metrics.delete(key);
  }

  /**
   * Build key from name and labels
   * @private
   */
  buildKey(name, labels) {
    if (Object.keys(labels).length === 0) {
      return name;
    }
    const labelStr = Object.keys(labels)
      .sort()
      .map((k) => `${k}="${labels[k]}"`)
      .join(',');
    return `${name}{${labelStr}}`;
  }
}

// Create singleton instance
const store = new MetricsStore();

/**
 * Collect a metric
 * @param {string} name
 * @param {number} value
 * @param {Object} [labels]
 */
function collectMetric(name, value, labels = {}) {
  store.collect(name, value, labels);
}

/**
 * Get metric value
 * @param {string} name
 * @param {Object} [labels]
 * @returns {number|null}
 */
function getMetrics(name, labels = {}) {
  return store.get(name, labels);
}

/**
 * Get metric statistics
 * @param {string} name
 * @param {Object} [labels]
 * @returns {Object|null}
 */
function getMetricStats(name, labels = {}) {
  return store.getStats(name, labels);
}

/**
 * Get all metrics
 * @returns {Array}
 */
function getAllMetrics() {
  return store.getAll();
}

/**
 * Reset all metrics
 */
function resetMetrics() {
  store.reset();
}

module.exports = {
  collectMetric,
  getMetrics,
  getMetricStats,
  getAllMetrics,
  resetMetrics,
};
