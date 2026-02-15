# Database Schema

## Overview

PostgreSQL database with 3 main tables demonstrating:
- User management
- Resource with optimistic locking
- Transaction auditing

---

## Tables

### `users`

Stores user accounts.

**Schema**:
```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
```

**Columns**:
- `id` (integer, PK): Auto-incrementing user ID
- `name` (varchar): User's full name
- `email` (varchar, unique): User's email address
- `created_at` (timestamp): Account creation time

**Indexes**:
- Primary key on `id`
- Index on `email` for fast lookups

**Sample Data**:
```sql
INSERT INTO users (name, email) VALUES
    ('Alice Johnson', 'alice@example.com'),
    ('Bob Smith', 'bob@example.com');
```

---

### `resources`

Main application resources with versioning for optimistic locking.

**Schema**:
```sql
CREATE TABLE resources (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    data TEXT NOT NULL,
    version INTEGER DEFAULT 0,
    processed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    processed_at TIMESTAMP
);

CREATE INDEX idx_resources_user_id ON resources(user_id);
CREATE INDEX idx_resources_processed ON resources(processed);
CREATE INDEX idx_resources_created_at ON resources(created_at);
```

**Columns**:
- `id` (integer, PK): Auto-incrementing resource ID
- `user_id` (integer, FK): References users.id
- `data` (text): JSON data stored as text
- `version` (integer): Version number for optimistic locking
- `processed` (boolean): Whether background job completed
- `created_at` (timestamp): Resource creation time
- `updated_at` (timestamp): Last update time
- `processed_at` (timestamp): Time when background processing completed

**Indexes**:
- Primary key on `id`
- Index on `user_id` for filtering by user
- Index on `processed` for finding unprocessed items
- Index on `created_at` for time-based queries

**Optimistic Locking Example**:
```sql
-- Read current version
SELECT id, version FROM resources WHERE id = 123;
-- Returns: { id: 123, version: 5 }

-- Update with version check
UPDATE resources 
SET data = '{"new": "data"}', version = version + 1, updated_at = NOW()
WHERE id = 123 AND version = 5
RETURNING *;

-- If 0 rows affected, version conflict occurred
```

---

### `transactions`

Audit log of all transactions for observability.

**Schema**:
```sql
CREATE TABLE transactions (
    id SERIAL PRIMARY KEY,
    resource_id INTEGER NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    status VARCHAR(50) NOT NULL,
    metadata TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_transactions_resource_id ON transactions(resource_id);
CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_created_at ON transactions(created_at);
```

**Columns**:
- `id` (integer, PK): Auto-incrementing transaction ID
- `resource_id` (integer, FK): References resources.id
- `user_id` (integer, FK): References users.id
- `type` (varchar): Transaction type (e.g., 'create', 'update', 'process')
- `status` (varchar): Transaction status ('pending', 'completed', 'failed')
- `metadata` (text): Additional JSON metadata
- `created_at` (timestamp): Transaction time

**Indexes**:
- Primary key on `id`
- Index on `resource_id` for resource history
- Index on `user_id` for user activity
- Index on `status` for filtering
- Index on `created_at` for time-based queries

**Transaction Types**:
- `create`: Resource creation
- `update`: Resource modification
- `process`: Background job processing
- `delete`: Resource deletion

**Transaction Statuses**:
- `pending`: Transaction in progress
- `completed`: Successfully completed
- `failed`: Transaction failed

---

## Entity Relationships

```
┌─────────┐
│  users  │
└────┬────┘
     │
     │ 1:N
     ├──────────────┐
     │              │
     ▼              ▼
┌────────────┐  ┌──────────────┐
│ resources  │  │ transactions │
└────┬───────┘  └──────────────┘
     │
     │ 1:N
     │
     ▼
┌──────────────┐
│ transactions │
└──────────────┘
```

- One user has many resources
- One user has many transactions
- One resource has many transactions

---

## Concurrency Patterns

### Optimistic Locking
Used for resources to handle concurrent updates:

```javascript
// Application code
const resource = await db('resources').where({ id }).first();
const currentVersion = resource.version;

// User modifies resource...

const updated = await db('resources')
  .where({ id, version: currentVersion })
  .update({ 
    data: newData, 
    version: currentVersion + 1,
    updated_at: new Date()
  });

if (updated === 0) {
  throw new Error('Version conflict - resource was modified');
}
```

### Pessimistic Locking
Used for critical sections requiring exclusive access:

```javascript
await db.transaction(async (trx) => {
  // Lock row for update
  const resource = await trx('resources')
    .where({ id })
    .forUpdate()
    .first();
  
  // Perform updates...
  await trx('resources')
    .where({ id })
    .update({ ... });
});
```

---

## Performance Considerations

### Connection Pooling
```javascript
pool: {
  min: 2,    // Minimum connections
  max: 10,   // Maximum connections
}
```

### Index Usage
All foreign keys and frequently filtered columns are indexed.

**Query Performance**:
- User lookup by email: O(log n) with index
- Resource lookup by user_id: O(log n) with index
- Transaction history: O(log n) with indexes

### Partitioning (Future)
For high-volume scenarios, partition by:
- **resources**: `created_at` (monthly partitions)
- **transactions**: `created_at` (weekly partitions)

---

## Sharding Strategy (Future)

**Shard Key**: `user_id`

**Approach**:
- Hash-based sharding: `user_id % num_shards`
- Consistent hashing for dynamic shard count
- Cross-shard queries via application layer

**Benefits**:
- Distribute load across multiple databases
- Scale horizontally
- Improve write throughput

---

## Replication Strategy (Future)

**Primary-Replica Setup**:
- 1 Primary (writes)
- N Replicas (reads)

**Read Distribution**:
- Write operations → Primary
- Read operations → Load-balanced across replicas
- Replication lag monitoring

---

## Migrations

Migrations are stored in `packages/database/src/migrations/`.

**Running Migrations**:
```bash
npm run db:migrate
```

**Creating New Migration**:
```bash
npx knex migrate:make migration_name --knexfile packages/database/knexfile.js
```

**Migration Files**:
- `001_create_users.js`
- `002_create_resources.js`
- `003_create_transactions.js`

---

## Backup & Recovery

### Backup Strategy
```bash
# Full backup
pg_dump -U postgres -d idbv > backup.sql

# Table-specific backup
pg_dump -U postgres -d idbv -t users > users_backup.sql
```

### Restore
```bash
psql -U postgres -d idbv < backup.sql
```

### Point-in-Time Recovery
Enable WAL archiving for production deployments.

---

## Security

### SQL Injection Prevention
- Always use parameterized queries
- Knex automatically escapes parameters
- Never concatenate user input into SQL

### Access Control
- Database user with minimal privileges
- Read-only user for replicas
- No direct database access in production

### Encryption
- SSL/TLS for database connections
- Encrypt sensitive data at rest (not implemented)

---

## Monitoring

### Key Metrics
- Active connections
- Query duration (P50, P95, P99)
- Lock wait time
- Deadlocks per minute
- Replication lag

### Common Queries

**Check active connections**:
```sql
SELECT count(*) 
FROM pg_stat_activity 
WHERE datname = 'idbv';
```

**Find slow queries**:
```sql
SELECT query, calls, total_time, mean_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;
```

**Check table sizes**:
```sql
SELECT 
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```
