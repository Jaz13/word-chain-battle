import express from 'express';
import { createServer } from 'http';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';
import cors from 'cors';
import compression from 'compression';
import { CONFIG } from './config.js';
import { dictionary } from './dictionary/DictionaryService.js';
import { leaderboard } from './leaderboard/LeaderboardStore.js';
import { initializeSocket } from './socket/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function main() {
  // Initialize services
  await dictionary.initialize();
  await leaderboard.initialize();

  const app = express();

  // Gzip compression — must be first middleware
  app.use(compression());

  app.use(cors({ origin: CONFIG.CORS_ORIGIN }));
  app.use(express.json());

  // Allow iframe embedding from any origin
  app.use((_req, res, next) => {
    res.removeHeader('X-Frame-Options');
    res.setHeader('Content-Security-Policy', "frame-ancestors *");
    next();
  });

  // Health check
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: Date.now() });
  });

  // Serve built client static files in production
  const clientDist = join(__dirname, '../client-dist');
  if (existsSync(clientDist)) {
    // Cache hashed assets for 1 year, index.html for 0
    app.use('/assets', express.static(join(clientDist, 'assets'), {
      maxAge: '1y',
      immutable: true,
    }));
    app.use(express.static(clientDist, {
      maxAge: 0,
    }));
    // SPA fallback — serve index.html for all non-API routes
    app.get('*', (_req, res) => {
      res.sendFile(join(clientDist, 'index.html'));
    });
    console.log(`Serving static client from ${clientDist}`);
  }

  const httpServer = createServer(app);
  initializeSocket(httpServer);

  httpServer.listen(CONFIG.PORT, () => {
    console.log(`Word Chain Battle server running on port ${CONFIG.PORT}`);
    console.log(`Open: http://localhost:${CONFIG.PORT}`);
  });
}

main().catch(console.error);
