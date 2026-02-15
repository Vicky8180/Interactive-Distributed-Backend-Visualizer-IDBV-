const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { createProxyMiddleware } = require('http-proxy-middleware');
const logger = require('@shared/logger');
const { collectMetric } = require('@shared/metrics');
const config = require('@shared/config');

const app = express();
const PORT = config.get('API_GATEWAY_PORT') || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 1000, // limit each IP to 1000 requests per windowMs
  message: 'Too many requests from this IP',
});
app.use(limiter);

// Logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info('Request processed', {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration,
    });
    collectMetric('http_request_total', 1, { method: req.method, status: res.statusCode });
    collectMetric('http_request_duration_ms', duration, { method: req.method });
  });
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'api-gateway', timestamp: new Date().toISOString() });
});

// Proxy to application service
app.use(
  '/api',
  createProxyMiddleware({
    target: `http://localhost:${config.get('APPLICATION_SERVICE_PORT')}`,
    changeOrigin: true,
    pathRewrite: { '^/api': '' },
  })
);

// Proxy to load generator
app.use(
  '/load',
  createProxyMiddleware({
    target: `http://localhost:${config.get('LOAD_GENERATOR_PORT')}`,
    changeOrigin: true,
    pathRewrite: { '^/load': '' },
  })
);

// Proxy to metrics service
app.use(
  '/metrics',
  createProxyMiddleware({
    target: `http://localhost:${config.get('METRICS_SERVICE_PORT')}`,
    changeOrigin: true,
    pathRewrite: { '^/metrics': '' },
  })
);

// Error handling
app.use((err, req, res, next) => {
  logger.error('Gateway error', { error: err.message, stack: err.stack });
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  logger.info(`API Gateway listening on port ${PORT}`);
});

module.exports = app;
