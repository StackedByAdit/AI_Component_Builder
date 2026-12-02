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

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : ['http://localhost:5173'];

const app = new Hono();

app.use('*', logger());
app.use(
  '*',
  cors({
    origin: (origin) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return origin || allowedOrigins[0];
      }
      return null;
    },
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
