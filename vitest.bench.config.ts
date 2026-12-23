import { defineConfig, mergeConfig } from 'vitest/config';
import { join } from 'node:path';
import codspeedPlugin from '@codspeed/vitest-plugin';
import baseConfig from './vitest.config';
import { sanctumTemplate } from './src/templates/sanctum';

// The Sanctum `$auth` plugin is generated from a template string at build
// time; serve that same code as a module so benchmarks run the real plugin.
const SANCTUM_PLUGIN_ID = 'virtual:umbu-sanctum-plugin';
// No \0 prefix, so Vite still strips the TypeScript types.
const RESOLVED_SANCTUM_PLUGIN_ID = 'virtual:umbu-sanctum-plugin.ts';

export default mergeConfig(
  baseConfig,
  defineConfig({
    plugins: [
      codspeedPlugin(),
      {
        name: 'umbu-sanctum-plugin',
        resolveId: (id) => (id === SANCTUM_PLUGIN_ID ? RESOLVED_SANCTUM_PLUGIN_ID : undefined),
        load: (id) => (id === RESOLVED_SANCTUM_PLUGIN_ID ? sanctumTemplate() : undefined),
      },
    ],
    // Client-side code (Sanctum plugin, `$autx`, route middleware) runs as in
    // the browser. Passport server routes do not read these flags.
    define: {
      'import.meta.client': 'true',
      'import.meta.server': 'false',
    },
    resolve: {
      alias: {
        // Server runtime code reads its options through Nuxt's `#imports`.
        '#imports': join(__dirname, 'bench/mocks/imports.ts'),
        '#auth-utils': join(__dirname, 'src/runtime/sanctum/utils/index.ts'),
      },
    },
    test: {
      environment: 'node',
      benchmark: {
        include: ['bench/**/*.bench.ts'],
      },
    },
  })
);
