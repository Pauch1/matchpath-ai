import legacy from '@vitejs/plugin-legacy';
import vue from '@vitejs/plugin-vue';
import path from 'path';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

import { createLocalApiMiddleware } from './server/localApi.ts';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const localApi = createLocalApiMiddleware({
    apiKey: env.DEEPSEEK_API_KEY,
    model: env.DEEPSEEK_MODEL || 'deepseek-flash'
  });
  return {
    plugins: [
      vue(),
      legacy(),
      {
        name: 'local-api',
        configureServer(server) {
          server.middlewares.use(localApi);
        }
      }
    ],
    resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
    test: {
      globals: true,
      environment: 'jsdom',
      include: ['tests/unit/**/*.spec.{js,ts}']
    }
  };
});
