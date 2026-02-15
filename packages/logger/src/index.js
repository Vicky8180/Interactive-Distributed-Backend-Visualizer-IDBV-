const winston = require('winston');

// Determine log level from environment
const logLevel = process.env.LOG_LEVEL || 'info';
const logFormat = process.env.LOG_FORMAT || 'json';

// Create format based on configuration
const format =
  logFormat === 'json'
    ? winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
      )
    : winston.format.combine(
        winston.format.timestamp(),
        winston.format.colorize(),
        winston.format.errors({ stack: true }),
        winston.format.printf(({ timestamp, level, message, ...meta }) => {
          const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
          return `${timestamp} [${level}]: ${message} ${metaStr}`;
        })
      );

// Create logger instance
const logger = winston.createLogger({
  level: logLevel,
  format,
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});

/**
 * Create child logger with context
 * @param {Object} context - Context to add to all log entries
 * @returns {winston.Logger}
 */
function createChildLogger(context) {
  return logger.child(context);
}

/**
 * Add correlation ID to logger
 * @param {string} correlationId
 * @returns {winston.Logger}
 */
function withCorrelationId(correlationId) {
  return createChildLogger({ correlationId });
}

module.exports = logger;
module.exports.createChildLogger = createChildLogger;
module.exports.withCorrelationId = withCorrelationId;
