import legacy from '@vitejs/plugin-legacy';
import vue from '@vitejs/plugin-vue';
import path from 'path';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { mountAssistant } from './server/assistant.ts';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const assistant = mountAssistant({
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    apiKey: env.DEEPSEEK_API_KEY,
    model: env.DEEPSEEK_MODEL || 'deepseek-flash'
  });
  return {
    plugins: [vue(), legacy(), {
      name: 'local-assistant',
      configureServer(server) { server.middlewares.use(assistant); }
    }],
    resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
    test: {
      globals: true,
      environment: 'jsdom',
      include: ['tests/unit/**/*.spec.{js,ts}']
    }
  };
});
