import { bench, describe, vi } from 'vitest';
import { createApp, createRouter, toWebHandler } from 'h3';

// Benchmarks for the Passport server routes that Nitro runs on every
// authenticated request: the cookie-based session check, login, token refresh
// and logout. Each iteration sends a full web Request through h3, so cookie
// parsing, body reading and Set-Cookie serialization are measured too.

// The upstream OAuth server is replaced by a constant token response so the
// benchmarks measure the module's own work, not the network.
vi.mock('ofetch', () => ({
  $fetch: async () => ({
    token_type: 'Bearer',
    expires_in: 31536000,
    access_token: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.' + 'a'.repeat(900) + '.signature',
    refresh_token: 'def50200' + 'b'.repeat(700),
  }),
}));

// The handlers log every rejected request; keep the benchmark output clean.
console.error = () => {};

const { default: sessionHandler } = await import('../src/runtime/passport/server/api/session');
const { default: loginHandler } = await import('../src/runtime/passport/server/api/login');
const { default: refreshHandler } = await import('../src/runtime/passport/server/api/refresh');
const { default: logoutHandler } = await import('../src/runtime/passport/server/api/logout');

const router = createRouter()
  .get('/api/auth/session', sessionHandler)
  .post('/api/auth/login', loginHandler)
  .post('/api/auth/refresh', refreshHandler)
  .post('/api/auth/logout', logoutHandler);
const handler = toWebHandler(createApp().use(router));

const strategy = 'laravelPassport';
const accessToken = 'Bearer eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.' + 'a'.repeat(900) + '.signature';
const farFuture = String(Date.now() + 365 * 24 * 60 * 60 * 1000);

const sessionCookies = [
  `auth.strategy=${strategy}`,
  `auth._token.${strategy}=${encodeURIComponent(accessToken)}`,
  `auth._token_expiration.${strategy}=${farFuture}`,
  `auth._refresh_token.${strategy}=def50200${'b'.repeat(700)}`,
  `XSRF-TOKEN=${'x'.repeat(340)}`,
  `nuxt_session=${'s'.repeat(40)}`,
].join('; ');

const expiredCookies = [
  `auth.strategy=${strategy}`,
  `auth._token.${strategy}=${encodeURIComponent(accessToken)}`,
  `auth._token_expiration.${strategy}=1000`,
].join('; ');

const json = { 'content-type': 'application/json' };
const loginBody = JSON.stringify({
  strategyName: strategy,
  value: { username: 'jane.doe@example.com', password: 'correct horse battery staple' },
});
const strategyBody = JSON.stringify({ strategyName: strategy });

async function send(request: Request) {
  const response = await handler(request);
  await response.text();
  return response;
}

// Fail fast if a request takes an error path, so each benchmark measures the
// flow its name describes.
async function expectStatus(request: Request, status: number) {
  const response = await send(request);
  if (response.status !== status) {
    throw new Error(`${request.method} ${request.url}: expected ${status}, got ${response.status}`);
  }
}

const requests = {
  validSession: () =>
    new Request('http://localhost/api/auth/session', { headers: { cookie: sessionCookies } }),
  expiredSession: () =>
    new Request('http://localhost/api/auth/session', { headers: { cookie: expiredCookies } }),
  login: () =>
    new Request('http://localhost/api/auth/login', {
      method: 'POST',
      headers: json,
      body: loginBody,
    }),
  refresh: () =>
    new Request('http://localhost/api/auth/refresh', {
      method: 'POST',
      headers: { ...json, cookie: sessionCookies },
      body: strategyBody,
    }),
  logout: () =>
    new Request('http://localhost/api/auth/logout', {
      method: 'POST',
      headers: { ...json, cookie: sessionCookies },
      body: strategyBody,
    }),
};

await expectStatus(requests.validSession(), 200);
await expectStatus(requests.expiredSession(), 401);
await expectStatus(requests.login(), 200);
await expectStatus(requests.refresh(), 200);
await expectStatus(requests.logout(), 200);

describe('passport server routes', () => {
  bench('GET /session (valid session)', async () => {
    await send(requests.validSession());
  });

  bench('GET /session (expired session)', async () => {
    await send(requests.expiredSession());
  });

  bench('POST /login', async () => {
    await send(requests.login());
  });

  bench('POST /refresh', async () => {
    await send(requests.refresh());
  });

  bench('POST /logout', async () => {
    await send(requests.logout());
  });
});
