# Deployment Guide

## Local Development

### Prerequisites
- Node.js >= 18.0.0
- Docker Desktop
- PostgreSQL 14+ (via Docker)
- Redis 7+ (via Docker)

### Setup Steps

1. **Clone and Install**
   ```bash
   git clone <repository-url>
   cd internal-visuals
   npm install
   ```

2. **Configure Environment**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Start Infrastructure**
   ```bash
   cd infrastructure/docker
   docker-compose up -d postgres redis
   ```

4. **Initialize Database**
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

5. **Start Services**
   ```bash
   # Development mode (all services with hot reload)
   npm run dev

   # Or start individual services
   cd services/api-gateway && npm run dev
   cd services/application-service && npm run dev
   # etc.
   ```

6. **Access Dashboard**
   ```
   http://localhost:5173
   ```

---

## Docker Deployment

### Full Stack with Docker Compose

```bash
cd infrastructure/docker
docker-compose up -d
```

This starts:
- PostgreSQL
- Redis
- All microservices
- Frontend (production build)

**Viewing Logs**:
```bash
docker-compose logs -f [service-name]
```

**Stopping Services**:
```bash
docker-compose down
```

**Rebuilding Images**:
```bash
docker-compose build
docker-compose up -d
```

---

## Production Deployment

### Environment Variables

Production `.env`:
```bash
# Database
DATABASE_HOST=prod-db-host.com
DATABASE_PORT=5432
DATABASE_NAME=idbv_prod
DATABASE_USER=idbv_user
DATABASE_PASSWORD=<strong-password>
DATABASE_POOL_MIN=5
DATABASE_POOL_MAX=20

# Redis
REDIS_HOST=prod-redis-host.com
REDIS_PORT=6379
REDIS_PASSWORD=<strong-password>

# Feature Flags
CACHE_ENABLED=true
QUEUE_ENABLED=true
SHARDING_ENABLED=true
REPLICATION_ENABLED=true

# Monitoring
LOG_LEVEL=warn
LOG_FORMAT=json

# Environment
NODE_ENV=production
```

### Build Steps

1. **Build Services**
   ```bash
   npm run build
   ```

2. **Build Docker Images**
   ```bash
   docker-compose -f infrastructure/docker/docker-compose.prod.yml build
   ```

3. **Push to Registry**
   ```bash
   docker tag idbv-api-gateway:latest your-registry/idbv-api-gateway:v1.0.0
   docker push your-registry/idbv-api-gateway:v1.0.0
   # Repeat for all services
   ```

### Kubernetes Deployment

**Prerequisites**:
- Kubernetes cluster
- kubectl configured
- Helm (optional)

**Deploy Steps**:

1. **Create Namespace**
   ```bash
   kubectl create namespace idbv
   ```

2. **Deploy Database (External)**
   Use managed PostgreSQL (AWS RDS, Google Cloud SQL, etc.)

3. **Deploy Redis (Helm)**
   ```bash
   helm repo add bitnami https://charts.bitnami.com/bitnami
   helm install redis bitnami/redis --namespace idbv
   ```

4. **Deploy Services**
   ```bash
   kubectl apply -f infrastructure/k8s/
   ```

5. **Verify Deployment**
   ```bash
   kubectl get pods -n idbv
   kubectl get services -n idbv
   ```

---

## Cloud Platforms

### AWS Deployment

**Option 1: ECS (Elastic Container Service)**

1. Create ECR repositories
2. Push Docker images to ECR
3. Create ECS cluster
4. Define task definitions
5. Create services
6. Configure load balancer

**Option 2: EKS (Kubernetes)**

1. Create EKS cluster
2. Follow Kubernetes deployment steps above

**Database**: Amazon RDS PostgreSQL
**Cache**: Amazon ElastiCache Redis
**Load Balancer**: Application Load Balancer

---

### Google Cloud Platform

**Option: Google Kubernetes Engine (GKE)**

1. Create GKE cluster
2. Deploy services via kubectl
3. Use Cloud SQL for PostgreSQL
4. Use Memorystore for Redis

---

### Azure Deployment

**Option: Azure Kubernetes Service (AKS)**

1. Create AKS cluster
2. Deploy services
3. Use Azure Database for PostgreSQL
4. Use Azure Cache for Redis

---

## CI/CD Pipeline

### GitHub Actions Example

`.github/workflows/deploy.yml`:
```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: 18
      
      - name: Install dependencies
        run: npm install
      
      - name: Run tests
        run: npm test
      
      - name: Build services
        run: npm run build
      
      - name: Build Docker images
        run: docker-compose build
      
      - name: Push to registry
        run: |
          echo ${{ secrets.DOCKER_PASSWORD }} | docker login -u ${{ secrets.DOCKER_USERNAME }} --password-stdin
          docker-compose push
      
      - name: Deploy to Kubernetes
        run: kubectl apply -f infrastructure/k8s/
```

---

## Monitoring & Observability

### Prometheus + Grafana

1. **Deploy Prometheus**
   ```bash
   helm install prometheus prometheus-community/prometheus --namespace monitoring
   ```

2. **Deploy Grafana**
   ```bash
   helm install grafana grafana/grafana --namespace monitoring
   ```

3. **Configure Dashboards**
   - Import pre-built dashboards
   - Create custom dashboards for IDBV metrics

### Logging

**ELK Stack**:
- Elasticsearch for log storage
- Logstash for log processing
- Kibana for visualization

**Configure**: Update logger to send logs to Elasticsearch

### Alerting

**Configure Alerts**:
- High error rate
- High latency
- Database connection issues
- Queue backlog

---

## Scaling

### Horizontal Scaling

**Scale Services**:
```bash
# Docker Compose
docker-compose up -d --scale application-service=3

# Kubernetes
kubectl scale deployment application-service --replicas=3 -n idbv
```

### Vertical Scaling

**Increase Resources**:
```yaml
# Kubernetes
resources:
  requests:
    memory: "512Mi"
    cpu: "500m"
  limits:
    memory: "1Gi"
    cpu: "1000m"
```

### Database Scaling

**Read Replicas**:
- Configure PostgreSQL replication
- Route read queries to replicas
- Keep writes on primary

**Sharding**:
- Implement shard key routing
- Deploy multiple database instances
- Application-level query routing

---

## Backup & Disaster Recovery

### Database Backups

**Automated Backups**:
```bash
# Daily backup cron job
0 2 * * * pg_dump -U postgres idbv | gzip > /backups/idbv_$(date +\%Y\%m\%d).sql.gz
```

**Retention Policy**:
- Daily backups: 7 days
- Weekly backups: 4 weeks
- Monthly backups: 12 months

### Recovery Procedure

1. Stop services
2. Restore database from backup
3. Verify data integrity
4. Restart services
5. Monitor for issues

---

## Security Checklist

- [ ] Environment variables in secrets manager
- [ ] SSL/TLS for all connections
- [ ] Database encryption at rest
- [ ] Regular security updates
- [ ] Rate limiting configured
- [ ] Input validation on all endpoints
- [ ] SQL injection prevention
- [ ] CORS properly configured
- [ ] Secrets rotation policy
- [ ] Access logging enabled

---

## Performance Tuning

### Database Optimization

- Connection pooling configured
- Indexes on all foreign keys
- Query optimization
- Regular VACUUM and ANALYZE

### Caching Strategy

- Cache frequently accessed data
- Set appropriate TTLs
- Monitor hit ratios
- Invalidate on updates

### Load Balancing

- Round-robin for services
- Health check based routing
- Session affinity if needed

---

## Troubleshooting

### Service Won't Start

1. Check logs: `docker-compose logs [service]`
2. Verify environment variables
3. Check database connectivity
4. Verify port availability

### High Latency

1. Check database query performance
2. Verify cache hit ratio
3. Check queue length
4. Monitor resource usage

### Database Connection Issues

1. Check connection pool settings
2. Verify max connections
3. Check for connection leaks
4. Monitor active connections

---

## Rollback Procedure

1. Identify failing version
2. Tag previous stable version
3. Deploy previous version
4. Verify functionality
5. Rollback database if needed
6. Document incident
