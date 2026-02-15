# API Gateway

HTTP entry point for the distributed system. Handles routing, rate limiting, and request forwarding.

## Features

- Request routing to downstream services
- Rate limiting per IP
- CORS support
- Request logging and metrics
- Health checks

## Environment Variables

See root `.env.example` for configuration.

## Running

```bash
npm install
npm run dev
```
