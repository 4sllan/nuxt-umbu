// Stand-in for Nuxt's `#imports` in benchmarks: a Passport setup with
// two-factor auth and secure cookies, as a typical Laravel app configures it.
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
    },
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
