import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { WebSocketServer } from 'ws';
import { createServer as createViteServer } from 'vite';
import { LeaderboardStore } from './server/leaderboardStore';
import { RoomManager } from './server/roomManager';
import { getWordBankStats } from './src/game/words';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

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

  // Attach real-time WebSocket server to the same HTTP server on port 3000
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws',
    maxPayload: 32 * 1024,
  });

  wss.on('connection', (ws) => {
    ws.on('message', (data) => {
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
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Guess the Word Imposter listening on http://localhost:${PORT}`);
  });

  const shutdown = () => {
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
