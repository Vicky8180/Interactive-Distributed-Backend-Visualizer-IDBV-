#!/bin/bash

# Database initialization script

echo "Initializing database..."

# Wait for PostgreSQL to be ready
until PGPASSWORD=$DATABASE_PASSWORD psql -h "$DATABASE_HOST" -U "$DATABASE_USER" -d "$DATABASE_NAME" -c '\q'; do
  echo "PostgreSQL is unavailable - sleeping"
  sleep 1
done

echo "PostgreSQL is up - executing schema"

# Run schema
PGPASSWORD=$DATABASE_PASSWORD psql -h "$DATABASE_HOST" -U "$DATABASE_USER" -d "$DATABASE_NAME" -f /infrastructure/database/schema.sql

# Run seeds (optional)
if [ "$RUN_SEEDS" = "true" ]; then
  echo "Running seed data..."
  PGPASSWORD=$DATABASE_PASSWORD psql -h "$DATABASE_HOST" -U "$DATABASE_USER" -d "$DATABASE_NAME" -f /infrastructure/database/seeds/sample-data.sql
fi

echo "Database initialization complete"
