import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL  = __ENV.BASE_URL  || 'http://localhost:3000';
const JWT_TOKEN = __ENV.TEST_JWT_TOKEN || '';

const headers = { Authorization: `Bearer ${JWT_TOKEN}`, 'Content-Type': 'application/json' };

export const options = {
  stages: [
    { duration: '2m', target: 50 },
    { duration: '5m', target: 50 },
    { duration: '2m', target: 0  },
  ],
  thresholds: {
    http_req_failed:   ['rate<0.02'],
    http_req_duration: ['p(95)<800'],
  },
};

export default function () {
  const profile = http.get(`${BASE_URL}/users/me`, { headers });
  check(profile, { 'profile 200': (r) => r.status === 200 });
  sleep(0.5);

  const regs = http.get(`${BASE_URL}/registrations`, { headers });
  check(regs, { 'registrations 200': (r) => r.status === 200 });
  sleep(1);
}
