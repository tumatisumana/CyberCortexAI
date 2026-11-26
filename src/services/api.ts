import axios from 'axios';

/**
 * HTTP client + demo adapter.
 *
 * Every service function goes through `resolve(demo, live)`. With VITE_DEMO_MODE=true (default)
 * the bundled synthetic dataset is returned after a short simulated latency; with
 * VITE_DEMO_MODE=false the typed axios call is made against VITE_API_BASE_URL.
 * The endpoints are proposed contracts for the future FastAPI backend, not existing ones.
 */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';
export const DEMO_MODE = (import.meta.env.VITE_DEMO_MODE ?? 'true').toLowerCase() !== 'false';

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

http.interceptors.response.use(
  (r) => r,
  (error) => {
    const message = error?.response?.data?.detail ?? error?.message ?? 'Request failed';
    return Promise.reject(new Error(`API error: ${message}`));
  },
);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function demoResponse<T>(fn: () => T, latency = 220): Promise<T> {
  await sleep(latency + Math.random() * 180);
  return fn();
}

export function resolve<T>(demo: () => T, live: () => Promise<T>, latency?: number): Promise<T> {
  return DEMO_MODE ? demoResponse(demo, latency) : live();
}

export const ENDPOINTS = [
  { method: 'GET', path: '/api/dashboard/overview' },
  { method: 'GET', path: '/api/events' },
  { method: 'GET', path: '/api/events/{id}' },
  { method: 'GET', path: '/api/threats' },
  { method: 'GET', path: '/api/incidents' },
  { method: 'GET', path: '/api/incidents/{id}' },
  { method: 'PATCH', path: '/api/incidents/{id}' },
  { method: 'GET', path: '/api/agents' },
  { method: 'POST', path: '/api/agents/investigate' },
  { method: 'GET', path: '/api/knowledge-graph' },
  { method: 'GET', path: '/api/attack-paths/{incident_id}' },
  { method: 'GET', path: '/api/threat-intelligence' },
  { method: 'GET', path: '/api/explanations/{incident_id}' },
  { method: 'GET', path: '/api/reports' },
  { method: 'POST', path: '/api/reports/generate' },
] as const;
