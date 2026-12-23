# Nuxt Umbu

[![npm version](https://img.shields.io/npm/v/nuxt-umbu/latest.svg?style=flat-square&colorA=18181B&colorB=28CF8D)](https://www.npmjs.com/package/nuxt-umbu)
[![npm downloads](https://img.shields.io/npm/dt/nuxt-umbu.svg?style=flat-square&colorA=18181B&colorB=28CF8D)](https://npmx.dev/package/nuxt-umbu)
[![Documentation](https://img.shields.io/badge/docs-Nuxt%20Umbu-28CF8D?style=flat-square&colorA=18181B)](https://4sllan.github.io/nuxt-umbu/)
[![CodSpeed](https://img.shields.io/endpoint?url=https://codspeed.io/badge.json)](https://app.codspeed.io/4sllan/nuxt-umbu?utm_source=badge)

Nuxt Umbu is an authentication module for **Nuxt** designed to work seamlessly with **Laravel Sanctum** and **Laravel Passport**.

It provides a secure and SSR-compatible authentication layer with built-in support for cookies, tokens, middleware, composables, and optional Two-Factor Authentication (2FA).

## Features

- 🔐 Authentication for **Nuxt**
- ⚡ Built for **SSR and SPA**
- 🍪 Secure **HTTP-only cookie authentication (Sanctum)**
- 🔑 **OAuth2 token authentication (Passport)**
- 🧩 Strategy-based architecture
- 🛡 Built-in **CSRF protection**
- 📦 `$auth` instance available globally
- 🧠 Route middleware for protected pages
- 🔄 Automatic user fetching
- 🔑 Optional **Two-Factor Authentication (2FA)**
- 🪝 Extensible for future authentication providers

---

## Benchmarks

Performance benchmarks live in `bench/` and use Vitest bench. They cover the Passport server routes (session check, login, refresh, logout), the token helpers, and the Sanctum client flow (plugin start, login, logout, route middleware, `$autx` requests). Run them with:

```bash
pnpm bench
```

[CodSpeed](https://app.codspeed.io/4sllan/nuxt-umbu) runs them on every pull request and on `main`, and reports performance changes on the pull request.
