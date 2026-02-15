import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');

// Test configuration
export const options = {
  stages: [
    { duration: '30s', target: 50 }, // Ramp up to 50 users
    { duration: '1m', target: 100 }, // Stay at 100 users
    { duration: '30s', target: 200 }, // Ramp up to 200 users
    { duration: '1m', target: 200 }, // Stay at 200
    { duration: '30s', target: 0 },  // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests should be below 500ms
    errors: ['rate<0.1'],              // Error rate should be below 10%
  },
};

const BASE_URL = 'http://localhost:3000';

export default function () {
  // Create resource
  const createPayload = JSON.stringify({
    userId: Math.floor(Math.random() * 100) + 1,
    data: {
      value: Math.random(),
      timestamp: Date.now(),
    },
  });

  const createParams = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const createResponse = http.post(`${BASE_URL}/api/resources`, createPayload, createParams);

  const createSuccess = check(createResponse, {
    'create status is 201': (r) => r.status === 201,
    'create response has id': (r) => JSON.parse(r.body).id !== undefined,
  });

  errorRate.add(!createSuccess);

  if (createSuccess) {
    const resourceId = JSON.parse(createResponse.body).id;

    // Get resource
    const getResponse = http.get(`${BASE_URL}/api/resources/${resourceId}`);

    const getSuccess = check(getResponse, {
      'get status is 200': (r) => r.status === 200,
      'get response has data': (r) => JSON.parse(r.body).data !== undefined,
    });

    errorRate.add(!getSuccess);
  }

  sleep(1);
}
