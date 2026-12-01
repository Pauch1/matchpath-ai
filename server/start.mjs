import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { loadEnvFile } from 'node:process';

import { createLocalApiMiddleware } from './localApi.ts';

for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) loadEnvFile(file);
}

const MIME_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'application/javascript; charset=utf-8'],
  ['.mjs', 'application/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.woff2', 'font/woff2'],
  ['.ico', 'image/x-icon'],
  ['.pdf', 'application/pdf']
]);

const {
  DEEPSEEK_API_KEY,
  DEEPSEEK_MODEL,
  MATCHPATH_LIVE_SEARCH_URL,
  MATCHPATH_LIVE_SEARCH_KEY,
  TAVILY_API_KEY,
  SERPER_API_KEY
} = process.env;
const localApi = createLocalApiMiddleware({
  apiKey: DEEPSEEK_API_KEY,
  caseEmail: { apiKey: process.env.BREVO_API_KEY, sender: process.env.MAIL_FROM, publicUrl: process.env.MATCHPATH_PUBLIC_URL },
  model: DEEPSEEK_MODEL || 'deepseek-flash',
  liveSearchUrl: MATCHPATH_LIVE_SEARCH_URL || undefined,
  liveSearchKey: MATCHPATH_LIVE_SEARCH_KEY || undefined,
  tavilyApiKey: TAVILY_API_KEY || undefined,
  serperApiKey: SERPER_API_KEY || undefined
});

const distDir = path.resolve(process.cwd(), 'dist');
const distIndex = path.join(distDir, 'index.html');
const hasDist = existsSync(distIndex);

const host = process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1');
const port = Number(process.env.PORT || 8787);

createServer((req, res) => {
  const rawPath = (req.url || '/').split('?')[0];
  if (rawPath === '/api/health' && (req.method === 'GET' || req.method === 'HEAD')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    res.end(JSON.stringify({ ok: true, service: 'matchpath-ai' }));
    return;
  }

  void localApi(req, res, () => {
    if (!hasDist || (req.method !== 'GET' && req.method !== 'HEAD')) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not found' }));
      return;
    }

    const reqPath = (req.url || '/').split('?')[0];
    const normalized = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
    const candidate = path.resolve(distDir, normalized);
    const insideDist = candidate === distDir || candidate.startsWith(distDir + path.sep);

    let filePath = distIndex;
    if (insideDist && existsSync(candidate) && statSync(candidate).isFile()) {
      filePath = candidate;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES.get(ext) || 'application/octet-stream' });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    res.end(readFileSync(filePath));
  });
}).listen(port, host, () => {
  console.log(`MatchPath AI local server listening on http://${host}:${port}`);
});
