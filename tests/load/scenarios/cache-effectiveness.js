import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
const cacheHits = new Rate('cache_hits');
const cacheMisses = new Rate('cache_misses');
const responseTimes = new Trend('response_times');

export const options = {
  scenarios: {
    cache_enabled: {
      executor: 'constant-vus',
      vus: 50,
      duration: '2m',
      env: { CACHE_ENABLED: 'true' },
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<300'],
    cache_hits: ['rate>0.5'], // At least 50% cache hits
  },
};

const BASE_URL = 'http://localhost:3000';

export default function () {
  const userId = Math.floor(Math.random() * 10) + 1; // Use limited set for cache hits

  // First request - likely miss
  const response1 = http.get(`${BASE_URL}/api/resources?userId=${userId}`);
  check(response1, {
    'status is 200': (r) => r.status === 200,
  });

  const isCached1 = response1.json('cached');
  if (isCached1) {
    cacheHits.add(1);
  } else {
    cacheMisses.add(1);
  }
  responseTimes.add(response1.timings.duration);

  // Second request - likely hit
  const response2 = http.get(`${BASE_URL}/api/resources?userId=${userId}`);
  const isCached2 = response2.json('cached');
  if (isCached2) {
    cacheHits.add(1);
  } else {
    cacheMisses.add(1);
  }
  responseTimes.add(response2.timings.duration);

  sleep(1);
}
