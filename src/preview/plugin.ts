import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { utcDateKey } from '../shared/date';
import {
  handleInit,
  handleLeaderboard,
  handleShare,
  handleSolve,
  handleStart,
  handleSubmitCairn,
  handleWorkshopPalette,
} from '../server/core/handlers';
import { MemoryRedis } from '../server/core/memory-redis';
import type { RedditLike, Runtime } from '../server/core/runtime';

const redis = new MemoryRedis();
const comments: string[] = [];

function readCookie(req: IncomingMessage, name: string): string | undefined {
  const cookie = req.headers.cookie ?? '';
  const match = cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  if (!match) return undefined;
  return decodeURIComponent(match.slice(name.length + 1));
}

function runtimeFrom(req: IncomingMessage): Runtime {
  const date = readCookie(req, 'cairn_date') ?? utcDateKey();
  const user = readCookie(req, 'cairn_user') ?? 'preview-user';
  const reddit: RedditLike = {
    async getCurrentUsername() {
      return user;
    },
    async submitComment({ text }) {
      comments.push(text);
    },
    async setUserFlair() {},
    async submitCustomPost({ title }) {
      return { id: `preview-${title}` };
    },
  };
  return {
    redis,
    reddit,
    context: {
      postId: 't3_preview',
      userId: user,
      subredditName: 'preview',
      postDate: date,
    },
    now: () => Date.now(),
  };
}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  if (chunks.length === 0) return {};
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  return JSON.parse(raw) as unknown;
}

async function dispatch(req: IncomingMessage): Promise<{ status: number; body: unknown }> {
  const url = new URL(req.url ?? '/', 'http://preview.local');
  const method = (req.method ?? 'GET').toUpperCase();
  const rt = runtimeFrom(req);
  const path = url.pathname;

  if (method === 'GET' && path === '/api/init') return handleInit(rt);
  if (method === 'POST' && path === '/api/start') return handleStart(rt);
  if (method === 'POST' && path === '/api/solve') {
    const body = (await readBody(req)) as { placements?: never[]; topples?: number };
    return handleSolve(rt, body);
  }
  if (method === 'POST' && path === '/api/share') return handleShare(rt);
  if (method === 'POST' && path === '/api/submit-cairn') {
    const body = (await readBody(req)) as { submission: never };
    return handleSubmitCairn(rt, body);
  }
  if (method === 'GET' && path === '/api/leaderboard') return handleLeaderboard(rt);
  if (method === 'GET' && path === '/api/workshop') return handleWorkshopPalette(rt);

  return { status: 404, body: { status: 'error', message: `No preview route for ${path}` } };
}

function isApi(req: IncomingMessage): boolean {
  const url = req.url ?? '';
  return url.startsWith('/api/');
}

export function previewApiPlugin(): Plugin {
  return {
    name: 'cairn-preview-api',
    configureServer(server) {
      server.middlewares.use((req: IncomingMessage, res: ServerResponse, next) => {
        if (!isApi(req)) {
          next();
          return;
        }
        void dispatch(req)
          .then(({ status, body }) => {
            res.statusCode = status;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(body));
          })
          .catch((error: unknown) => {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            const message = error instanceof Error ? error.message : 'preview api failed';
            res.end(JSON.stringify({ status: 'error', message }));
          });
      });
    },
  };
}
