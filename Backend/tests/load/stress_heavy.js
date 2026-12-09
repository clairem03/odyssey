import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  stages: [
    { duration: '2m', target: 500  },
    { duration: '5m', target: 500  },
    { duration: '2m', target: 1000 },
    { duration: '5m', target: 1000 },
    { duration: '2m', target: 2000 },
    { duration: '5m', target: 2000 },
    { duration: '2m', target: 3000 },
    { duration: '5m', target: 3000 },
    { duration: '3m', target: 0    },
  ],
  thresholds: {
    http_req_failed:   ['rate<0.10'],
    http_req_duration: ['p(99)<3000'],
  },
};

export default function () {
  const res = http.get(`${BASE_URL}/programs`);
  check(res, { 'status ok': (r) => r.status === 200 });
  sleep(0.5);
}
