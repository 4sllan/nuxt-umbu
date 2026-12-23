import { createError } from 'h3';
import { useAuthConfig } from '../../src/runtime/composables/useAuthConfig';
import { useAuthStore } from '../../src/runtime/composables/useAuthStore';
import { useUmbuUtils } from '../../src/runtime/utils/common';
import { $autx } from '../../src/runtime/composables/autx';

// Stand-in for Nuxt's `#imports` in benchmarks: a Passport setup with
// two-factor auth and secure cookies, as a typical Laravel app configures it.
// Sanctum benchmarks swap in their own options with `setModuleOptions`.
const runtimeConfig = {
  public: {
    baseURL: 'http://api.example.test',
    'nuxt-umbu': {
      twoFactorAuth: true,
      cookie: {
        prefix: 'auth.',
        options: {
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          path: '/',
          maxAge: 60 * 60 * 24 * 7,
        },
      },
      strategies: {
        laravelPassport: {
          redirect: { logout: '/', login: '/login', callback: '/', home: '/dashboard' },
          endpoints: {
            login: { url: '/oauth/token', method: 'POST' },
            refresh: { url: '/oauth/token', method: 'POST' },
            logout: { url: '/api/logout', method: 'POST' },
            user: { url: '/api/user', method: 'GET' },
          },
        },
      },
    } as Record<string, unknown>,
  },
  secret: {
    laravelPassport: {
      client_id: 2,
      client_secret: 'q0yQ7mLKCb9fxK2tVq1ZsE3hR8nW4uJpD6aYcGvB',
      grant_type: 'password',
    },
  },
};

export const useRuntimeConfig = () => runtimeConfig;

export const setModuleOptions = (options: Record<string, unknown>) => {
  runtimeConfig.public['nuxt-umbu'] = options;
};

// Minimal client-side Nuxt app: an in-memory cookie jar (`document.cookie`),
// `useState` storage and the `$auth` instance that plugins `provide`.
export const cookieJar = new Map<string, string>();

export const useCookie = <T = string | null>(name: string) => ({
  get value(): T {
    return (cookieJar.get(name) ?? null) as T;
  },
  set value(value: T) {
    if (value === undefined || value === null) {
      cookieJar.delete(name);
    } else {
      cookieJar.set(name, String(value));
    }
  },
});

// Node has no `localStorage`. Like the browser's Storage, stored keys are own
// enumerable properties and the methods are not.
if (!('localStorage' in globalThis)) {
  const storage = {};
  Object.defineProperties(storage, {
    getItem: { value: (key: string) => (key in storage ? storage[key] : null) },
    setItem: { value: (key: string, value: string) => (storage[key] = String(value)) },
    removeItem: { value: (key: string) => Reflect.deleteProperty(storage, key) },
  });
  (globalThis as any).localStorage = storage;
}

const state = new Map<string, { value: unknown }>();

export const useState = <T>(key: string, init: () => T): { value: T } => {
  let ref = state.get(key);
  if (!ref) {
    ref = { value: init() };
    state.set(key, ref);
  }
  return ref as { value: T };
};

const nuxtApp: Record<string, unknown> = {
  provide(name: string, value: unknown) {
    nuxtApp[`$${name}`] = value;
  },
};

export const useNuxtApp = () => nuxtApp;
export const useRequestEvent = () => undefined;
export const defineNuxtPlugin = <T>(plugin: T) => plugin;
export const defineNuxtRouteMiddleware = <T>(middleware: T) => middleware;
export const navigateTo = async (_path: string) => {};
export const reloadNuxtApp = () => {};

export { createError, useAuthConfig, useAuthStore, useUmbuUtils, $autx };
