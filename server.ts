import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { WebSocketServer, type WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { LeaderboardStore } from './server/leaderboardStore';
import { RoomManager } from './server/roomManager';
import { getWordBankStats } from './src/game/words';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const HEARTBEAT_INTERVAL_MS = 25_000;

interface HeartbeatSocket extends WebSocket {
  isAlive?: boolean;
}

function parseAllowedOrigins(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((entry) => entry.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

function isOriginAllowed(origin: string | undefined, allowlist: string[]): boolean {
  // Always allow non-browser clients (health checks, CLI smoke tests) with no Origin header.
  if (!origin) return true;
  // If ALLOWED_ORIGINS is unset, keep cross-origin access open so initial deploys work cleanly.
  if (allowlist.length === 0) return true;

  const cleanOrigin = origin.replace(/\/+$/, '');
  for (const pattern of allowlist) {
    if (pattern === '*' || pattern === cleanOrigin) return true;
    // Support wildcard subdomains such as https://*.vercel.app
    if (pattern.includes('*.')) {
      const escaped = pattern
        .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\*\\\./g, '([a-zA-Z0-9-]+\\.)+');
      if (new RegExp(`^${escaped}$`).test(cleanOrigin)) return true;
    }
  }
  return false;
}

async function startServer() {
  const allowedOrigins = parseAllowedOrigins(process.env.ALLOWED_ORIGINS);
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // CORS support for decoupled frontend deployments (e.g., Vercel -> Render API)
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && isOriginAllowed(origin, allowedOrigins)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    } else if (!origin && allowedOrigins.length === 0) {
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  const leaderboard = new LeaderboardStore();
  const rooms = new RoomManager(leaderboard);

  // Public REST routes (never expose secret words or imposter assignments)
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, time: Date.now() });
  });

  app.get('/api/word-stats', (_req, res) => {
    res.json(getWordBankStats());
  });

  app.get('/api/leaderboard', (_req, res) => {
    res.json({ entries: leaderboard.getTop(50) });
  });

  app.get('/api/room/:code/preview', (req, res) => {
    const preview = rooms.getRoomPreview(String(req.params.code || ''));
    res.json(preview);
  });

  const httpServer = http.createServer(app);

  // Attach real-time WebSocket server to the same HTTP server on /ws
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws',
    maxPayload: 32 * 1024,
    verifyClient: (info, done) => {
      if (isOriginAllowed(info.origin, allowedOrigins)) {
        done(true);
      } else {
        done(false, 403, 'Origin not allowed');
      }
    },
  });

  wss.on('connection', (rawWs) => {
    const ws = rawWs as HeartbeatSocket;
    ws.isAlive = true;

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (data) => {
      ws.isAlive = true;
      const text = typeof data === 'string' ? data : data.toString('utf-8');
      rooms.handleMessage(ws, text);
    });

    ws.on('close', () => {
      rooms.handleDisconnect(ws);
    });

    ws.on('error', () => {
      rooms.handleDisconnect(ws);
    });
  });

  // Periodic keepalive ping keeps Render proxy connections alive & reaps dead sockets
  const heartbeat = setInterval(() => {
    for (const rawWs of wss.clients) {
      const ws = rawWs as HeartbeatSocket;
      if (ws.isAlive === false) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, HEARTBEAT_INTERVAL_MS);
  heartbeat.unref?.();

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req, res) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'Not found' });
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Guess the Word Imposter listening on 0.0.0.0:${PORT} (mode=${IS_PROD ? 'production' : 'development'}, ws=/ws, cors=${allowedOrigins.length > 0 ? allowedOrigins.join(',') : 'open'})`,
    );
  });

  const shutdown = () => {
    clearInterval(heartbeat);
    rooms.dispose();
    wss.close();
    httpServer.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
