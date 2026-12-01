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
    caseEmail: { apiKey: env.BREVO_API_KEY, sender: env.MAIL_FROM, publicUrl: env.MATCHPATH_PUBLIC_URL },
    model: env.DEEPSEEK_MODEL || 'deepseek-flash',
    liveSearchUrl: env.MATCHPATH_LIVE_SEARCH_URL || undefined,
    liveSearchKey: env.MATCHPATH_LIVE_SEARCH_KEY || undefined,
    tavilyApiKey: env.TAVILY_API_KEY || undefined,
    serperApiKey: env.SERPER_API_KEY || undefined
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
