import { bench, describe } from 'vitest';
import {
  formatTokenResponse,
  validateRequestBody,
  validateTokenResponse,
} from '../src/runtime/passport/server/utils/validation';
import { syncHeaders } from '../src/runtime/passport/utils/syncHeaders';

// Small helpers called on every login/refresh response and every client-side
// request. Each iteration runs them many times so the measurement is not
// dominated by harness overhead.
const ITERATIONS = 1000;
// `Headers.set` is much slower than the plain-object helpers.
const HEADER_ITERATIONS = 50;

const tokenResponse = {
  token_type: 'Bearer',
  expires_in: 31536000,
  access_token: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.' + 'a'.repeat(900) + '.signature',
  refresh_token: 'def50200' + 'b'.repeat(700),
};

const loginBody = {
  strategyName: 'laravelPassport',
  username: 'jane.doe@example.com',
  password: 'correct horse battery staple',
  remember: true,
};
const requiredFields = ['strategyName', 'username', 'password'];

const moduleOptions = { twoFactorAuth: true } as any;
const strategyOptions = { endpoints: { twoFactor: { headerName: 'x-2fa-token' } } } as any;
const rawToken = tokenResponse.access_token;
const token2fa = 'c'.repeat(64);

describe('passport utils', () => {
  bench('validate + format token response', () => {
    for (let i = 0; i < ITERATIONS; i++) {
      validateTokenResponse(tokenResponse);
      formatTokenResponse(tokenResponse);
    }
  });

  bench('validateRequestBody', () => {
    for (let i = 0; i < ITERATIONS; i++) {
      validateRequestBody(loginBody, requiredFields);
    }
  });

  bench('syncHeaders', () => {
    const headers = new Headers({ Accept: 'application/json' });
    for (let i = 0; i < HEADER_ITERATIONS; i++) {
      syncHeaders(headers, rawToken, token2fa, moduleOptions, strategyOptions);
    }
  });
});
