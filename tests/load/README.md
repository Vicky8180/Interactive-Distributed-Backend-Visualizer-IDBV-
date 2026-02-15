# Load Testing

This directory contains load testing scenarios using K6.

## Prerequisites

Install K6:
```bash
# Windows (via Chocolatey)
choco install k6

# macOS (via Homebrew)
brew install k6

# Linux
sudo apt-key adv --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

## Running Tests

### High Concurrency Test
```bash
k6 run scenarios/high-concurrency.js
```

This test:
- Ramps up to 200 concurrent users
- Creates and retrieves resources
- Measures response times and error rates

### Cache Effectiveness Test
```bash
k6 run scenarios/cache-effectiveness.js
```

This test:
- Measures cache hit ratio
- Compares response times with cache enabled
- Uses limited user set to maximize cache hits

## Results

Results are output to the console and can be exported:

```bash
# Export to JSON
k6 run --out json=results/test-results.json scenarios/high-concurrency.js

# Export to InfluxDB
k6 run --out influxdb=http://localhost:8086/k6 scenarios/high-concurrency.js
```

## Custom Scenarios

Create new scenarios in the `scenarios/` directory following the K6 API.
