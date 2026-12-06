import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createApp } from './app';
import { config } from './lib/config';
import { checkDbHealth, closeDb } from './db';
import { runMigrations } from './db/migrate';
import { errorHandler } from './middleware/errorHandler';
import {
  startFiveSScheduler,
  stopFiveSScheduler,
} from './services/fivesScheduler.service';
import { logger } from './lib/logger';

async function startServer() {
  // Ensure PostgreSQL is reachable and migrations are up to date before accepting traffic
  await checkDbHealth();
  await runMigrations();

  const app = createApp();

  if (config.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.use(errorHandler);

  const server = app.listen(config.PORT, '0.0.0.0', () => {
    console.log(
      `Server running on port ${config.PORT} in ${config.NODE_ENV} mode (PostgreSQL schema: fives)`
    );
    startFiveSScheduler();
  });

  const shutdown = async () => {
    logger.info('server.shutdown.initiated');
    stopFiveSScheduler();
    server.close(async () => {
      await closeDb();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Fatal server startup failure:', err);
  process.exit(1);
});
