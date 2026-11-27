import { createServer } from 'node:http';
import { createApiHandler } from './app.ts';
import { loadConfig } from './config.ts';

const config = loadConfig();
const server = createServer(createApiHandler(config));
server.requestTimeout = 120_000;
server.headersTimeout = 15_000;
server.listen(config.port, '127.0.0.1', () => console.log(`Boardcheck API: http://127.0.0.1:${config.port}`));
server.on('error', (error) => { console.error(`API không khởi động được: ${error.message}`); process.exitCode = 1; });
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => {
  server.closeAllConnections();
  server.close();
});
