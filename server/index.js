import { createApp } from './app.js';
import { DB_PATH, PORT, TRUST_PROXY } from './config.js';

const server = createApp({ dbPath: DB_PATH, trustProxy: TRUST_PROXY });
server.listen(PORT, () => console.log(`Poker Noir on http://localhost:${PORT}`));

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    server.close(() => process.exit(0));
    server.closeAllConnections();
  });
}
