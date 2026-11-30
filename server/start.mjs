import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { loadEnvFile } from 'node:process';
import { mountAssistant } from './assistant.ts';

for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) loadEnvFile(file);
}

const { FIREBASE_PROJECT_ID, VITE_FIREBASE_PROJECT_ID, DEEPSEEK_API_KEY, DEEPSEEK_MODEL } = process.env;
const projectId = FIREBASE_PROJECT_ID || VITE_FIREBASE_PROJECT_ID;
if (!projectId || !DEEPSEEK_API_KEY) {
  console.error('Configure the Firebase project and the server-only DeepSeek credential.');
  process.exit(1);
}

const assistant = mountAssistant({
  projectId,
  apiKey: DEEPSEEK_API_KEY,
  model: DEEPSEEK_MODEL || 'deepseek-flash'
});
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 8787);
createServer((req, res) => {
  void assistant(req, res, () => {
    res.writeHead(404);
    res.end();
  });
}).listen(port, host, () => console.log('Assistant endpoint listening on port ' + port));
