import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BENCH_BASE_URL || 'http://127.0.0.1:3000';
const SECRET = __ENV.BENCH_SECRET;
const VUS = Number(__ENV.VUS || 100);

if (!SECRET) {
  throw new Error('BENCH_SECRET is required');
}

const HEADERS = {
  'Content-Type': 'application/json',
  'x-bench-secret': SECRET,
};

function post(action, payload) {
  return http.post(`${BASE_URL}/api/bench`, JSON.stringify({ action, ...payload }), {
    headers: HEADERS,
    tags: { action },
  });
}

function expectOk(response, action) {
  if (response.status !== 200) {
    throw new Error(`${action} failed: ${response.status} ${response.body}`);
  }

  return response.json();
}

export function setup() {
  const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  expectOk(post('ensureUser', {}), 'ensureUser');

  const goal = expectOk(post('createGoal', { title: `bench-tasks-${runId}` }), 'createGoal');

  return { runId, goalId: goal.id };
}

export function createTask(data) {
  const response = post('createTask', {
    goalId: data.goalId,
    title: `task-${__VU}-${__ITER}`,
  });

  check(response, { 'task create ok': (res) => res.status === 200 });
}

const WAVE_SIZE = 100;
const waveCount = Math.ceil(VUS / WAVE_SIZE);
const scenarios = {};

for (let wave = 0; wave < waveCount; wave += 1) {
  const vus = Math.min(WAVE_SIZE, VUS - wave * WAVE_SIZE);

  if (vus <= 0) break;

  scenarios[`task_create_${wave}`] = {
    executor: 'per-vu-iterations',
    exec: 'createTask',
    vus,
    iterations: 1,
    startTime: `${wave * 10}s`,
    tags: { feature: 'tasks', wave: String(wave) },
  };
}

export const options = {
  scenarios,
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate==1'],
  },
};

export function teardown(data) {
  const items = [];

  for (let offset = 0; offset < VUS; offset += 100) {
    const page = post('listTasks', { goalId: data.goalId, limit: 100, offset });

    if (page.status !== 200) {
      throw new Error(`list tasks failed: ${page.status} ${page.body}`);
    }

    items.push(...page.json().items);
  }

  const total = post('listTasks', { goalId: data.goalId, limit: 1 }).json().total;

  if (total !== VUS || items.length !== VUS) {
    throw new Error(`expected ${VUS} tasks, got total=${total} items=${items.length}`);
  }

  post('deleteGoal', { goalId: data.goalId });
}
