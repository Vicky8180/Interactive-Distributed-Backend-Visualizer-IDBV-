#!/bin/bash

# Setup development environment

echo "Setting up development environment..."

# Check if .env exists
if [ ! -f ".env" ]; then
  echo "Creating .env from .env.example..."
  cp .env.example .env
  echo ".env file created"
else
  echo ".env file already exists"
fi

# Install root dependencies
echo "Installing root dependencies..."
npm install

# Install dependencies for all packages
echo "Installing workspace dependencies..."
npm install --workspaces

# Start Docker services
echo "Starting Docker services (PostgreSQL and Redis)..."
cd infrastructure/docker
docker-compose up -d postgres redis

# Wait for services to be healthy
echo "Waiting for services to be ready..."
sleep 5

# Run database migrations
echo "Running database migrations..."
cd ../..
npm run db:migrate

echo ""
echo "✅ Development environment setup complete!"
echo ""
echo "To start the services:"
echo "  npm run dev"
echo ""
echo "To start with Docker:"
echo "  npm run docker:up"
echo ""
