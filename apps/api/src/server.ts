import { createApp } from './app.ts';
import { loadConfig } from './config.ts';
import { LiveDays } from './live.ts';
import { SqliteStore } from './sqlite-store.ts';

const config = loadConfig();
const store = new SqliteStore(config.DATABASE_FILE);
const live = new LiveDays();
const app = createApp({ store, live, shopKey: config.SHOP_KEY, corsOrigins: config.CORS_ORIGINS });
const server = app.listen(config.PORT, () => {
  console.log(`Qassa API on http://localhost:${config.PORT}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    live.close();
    server.close(() => store.close());
  });
}
