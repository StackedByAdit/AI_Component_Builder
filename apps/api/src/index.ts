// apps/api/src/index.ts
// purpose: hono app entry point

import path from 'node:path';

const envCandidates: Array<string | undefined> = [
  undefined,
  typeof __dirname !== 'undefined'
    ? path.resolve(__dirname, '../.env')
    : path.resolve(process.cwd(), 'apps/api/.env'),
];

for (const envPath of envCandidates) {
  if (process.env.DATABASE_URL) break;
  try {
    if (envPath) {
      process.loadEnvFile?.(envPath);
    } else {
      process.loadEnvFile?.();
    }
  } catch {}
}

import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { authRouter } from './routes/auth.js';
import { componentsRouter } from './routes/components.js';
import { generateRouter } from './routes/generate.js';

const LOCAL_DEV_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

export const resolveCorsOrigin = (
  origin: string | undefined,
  corsOriginEnv: string | undefined = process.env.CORS_ORIGIN,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): string | null => {
  const configured = (corsOriginEnv || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (!origin) {
    return configured[0] || 'http://localhost:5173';
  }

  const normalized = origin.trim().replace(/\/+$/, '');
  if (configured.includes('*') || configured.includes(normalized)) {
    return origin;
  }

  if ((configured.length === 0 || nodeEnv !== 'production') && LOCAL_DEV_ORIGIN_REGEX.test(normalized)) {
    return origin;
  }

  return null;
};

const app = new Hono();

app.use('*', logger());
app.use(
  '*',
  cors({
    origin: (origin) => resolveCorsOrigin(origin),
    credentials: true,
    allowHeaders: ['Content-Type', 'Authorization'],
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  })
);

app.get('/health', (c) => c.json({ ok: true }));
app.route('/auth', authRouter);
app.route('/components', componentsRouter);
app.route('/generate', generateRouter);

const PORT = Number(process.env.PORT) || 3001;

const isTest =
  process.env.NODE_ENV === 'test' ||
  process.execArgv.includes('--test') ||
  process.argv.some((a) => a.includes('test')) ||
  Boolean(process.env.NODE_TEST_CONTEXT);

if (!isTest) {
  serve({ fetch: app.fetch, port: PORT }, () => {
    console.log(`api running on http://localhost:${PORT}`);
  });
}

export default app;
