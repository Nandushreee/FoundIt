import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';

let server;

async function startServer() {
  const dbConnected = await connectDatabase();

  server = app.listen(env.port, () => {
    console.log(`[Found ID!] API running on http://localhost:${env.port} (${env.nodeEnv})`);
    console.log(`[Found ID!] Database status: ${dbConnected ? 'connected' : 'disconnected (degraded)'}`);
  });
}

async function shutdown(signal) {
  console.log(`\n[Found ID!] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDatabase();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
