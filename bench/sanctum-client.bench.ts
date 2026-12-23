import { bench, describe, vi } from 'vitest';
import { cookieJar, setModuleOptions, useAuthStore, useNuxtApp } from './mocks/imports';

// Benchmarks for the Sanctum client flow: the generated `$auth` plugin that
// runs on every app start, login, logout, the `auth` route middleware that runs
// on every navigation to a protected page, and `$autx` requests with CSRF.

const strategy = 'laravelSanctum';
const xsrfCookie = encodeURIComponent(
  'eyJpdiI6IjR2c2Z3b2xkV1V2Ykx3PT0iLCJ2YWx1ZSI6I' + 'x'.repeat(280) + '==='
);
const profile = {
  data: {
    id: 42,
    name: 'Jane Doe',
    email: 'jane.doe@example.com',
    email_verified_at: '2024-01-01T00:00:00.000000Z',
    roles: ['admin', 'editor'],
    two_factor_confirmed_at: null,
  },
};

// The Laravel API is replaced by constant responses so the benchmarks measure
// the module's own work, not the network. The CSRF route sets the XSRF-TOKEN
// cookie, as Laravel does.
vi.mock('ofetch', () => ({
  $fetch: async (url: string) => {
    if (url === '/sanctum/csrf-cookie') {
      cookieJar.set('XSRF-TOKEN', xsrfCookie);
      return undefined;
    }
    if (url === '/api/user') {
      return profile;
    }
    return {};
  },
}));

setModuleOptions({
  provider: 'sanctum',
  csrf: '/sanctum/csrf-cookie',
  twoFactorAuth: false,
  cookie: { prefix: 'auth.', options: { path: '/', sameSite: 'lax' } },
  strategies: {
    [strategy]: {
      redirect: { logout: '/', login: '/login', callback: '/', home: '/dashboard' },
      endpoints: {
        login: { url: '/login', method: 'POST' },
        logout: { url: '/logout', method: 'POST' },
        user: { url: '/api/user', method: 'GET', property: 'data' },
      },
    },
  },
});

const { default: sanctumPlugin } = await import('virtual:umbu-sanctum-plugin');
const { default: authMiddleware } = await import('../src/runtime/sanctum/middleware/auth');
const { $autx } = await import('../src/runtime/composables/autx');

const nuxtApp = useNuxtApp();
const store = useAuthStore();
const auth = () => nuxtApp.$auth as any;

const guest = () => {
  cookieJar.clear();
  store.value = { user: null, loggedIn: false, strategy: '' };
};
const loggedIn = () => {
  cookieJar.set('auth.strategy', strategy);
  cookieJar.set('XSRF-TOKEN', xsrfCookie);
};

const credentials = { email: 'jane.doe@example.com', password: 'correct horse battery staple' };
const postBody = { title: 'Hello', body: 'b'.repeat(200), tags: ['a', 'b', 'c'] };

// Each flow takes a few microseconds: run it several times per iteration so
// the measurement is not dominated by harness overhead.
const ITERATIONS = 20;

// Fail fast if a flow takes an error path, so each benchmark measures the
// flow its name describes.
function expect(condition: unknown, message: string) {
  if (!condition) {
    throw new Error(message);
  }
}

// Other entries an app keeps in localStorage; logout scans them all.
localStorage.setItem('theme', 'dark');
localStorage.setItem('locale', 'pt-BR');
localStorage.setItem('recent-searches', JSON.stringify(['orders', 'invoices', 'customers']));

guest();
await sanctumPlugin(nuxtApp as any);
expect(cookieJar.get('XSRF-TOKEN') === xsrfCookie, 'guest start: CSRF cookie not fetched');
expect(!store.value.loggedIn, 'guest start: unexpectedly logged in');

const login = await auth().loginWith(strategy, credentials);
expect(login.success && store.value.loggedIn, 'loginWith: not logged in');
expect((store.value.user as any)?.id === 42, 'loginWith: user not extracted');

expect((await authMiddleware({} as any, {} as any)) === undefined, 'middleware: redirected');

await auth().logout(strategy);
expect(!store.value.loggedIn && cookieJar.size === 0, 'logout: session not cleared');

guest();
loggedIn();
await sanctumPlugin(nuxtApp as any);
expect(store.value.loggedIn, 'session start: profile not loaded');

describe('sanctum client', () => {
  bench('plugin init (guest, fetches CSRF cookie)', async () => {
    for (let i = 0; i < ITERATIONS; i++) {
      guest();
      await sanctumPlugin(nuxtApp as any);
    }
  });

  bench('plugin init (existing session)', async () => {
    for (let i = 0; i < ITERATIONS; i++) {
      guest();
      loggedIn();
      await sanctumPlugin(nuxtApp as any);
    }
  });

  bench('loginWith', async () => {
    for (let i = 0; i < ITERATIONS; i++) {
      guest();
      cookieJar.set('XSRF-TOKEN', xsrfCookie);
      await auth().loginWith(strategy, credentials);
    }
  });

  bench('logout', async () => {
    for (let i = 0; i < ITERATIONS; i++) {
      loggedIn();
      await auth().logout(strategy);
    }
  });

  bench('auth middleware (logged in)', async () => {
    loggedIn();
    store.value = { user: profile.data, loggedIn: true, strategy };
    for (let i = 0; i < ITERATIONS; i++) {
      await authMiddleware({} as any, {} as any);
    }
  });

  bench('$autx POST with CSRF', async () => {
    loggedIn();
    for (let i = 0; i < ITERATIONS; i++) {
      await $autx('/api/posts', { method: 'POST', body: postBody });
    }
  });
});
