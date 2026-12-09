import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  stages: [
    { duration: '2m', target: 50  },
    { duration: '5m', target: 50  },
    { duration: '2m', target: 100 },
    { duration: '5m', target: 100 },
    { duration: '2m', target: 0   },
  ],
  thresholds: {
    http_req_failed:   ['rate<0.02'],
    http_req_duration: ['p(95)<1000'],
  },
};

export default function () {
  const programs = http.get(`${BASE_URL}/programs`);
  check(programs, { 'programs 200': (r) => r.status === 200 });
  sleep(1);

  const program = http.get(`${BASE_URL}/programs/1`);
  check(program, { 'program detail 200': (r) => r.status === 200 });
  sleep(1);
}
