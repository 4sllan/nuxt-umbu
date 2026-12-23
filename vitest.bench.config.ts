import { defineConfig, mergeConfig } from 'vitest/config';
import { join } from 'node:path';
import codspeedPlugin from '@codspeed/vitest-plugin';
import baseConfig from './vitest.config';

export default mergeConfig(
  baseConfig,
  defineConfig({
    plugins: [codspeedPlugin()],
    resolve: {
      alias: {
        // Server runtime code reads its options through Nuxt's `#imports`.
        '#imports': join(__dirname, 'bench/mocks/imports.ts'),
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
