import { config } from './config.js';
import { createApp } from './app.js';
import { migrate } from './db/migrate.js';
import { pool } from './db/pool.js';

async function main() {
  await migrate();
  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`[server] يعمل على المنفذ ${config.port} (${config.isProd ? 'production' : 'development'})`);
    if (!config.groq.apiKey) console.warn('[server] تنبيه: GROQ_API_KEY غير مضبوط — سيعمل النظام بالتعبئة اليدوية فقط');
  });
  const shutdown = () => {
    server.close(() => pool.end().finally(() => process.exit(0)));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((err) => {
  console.error('[server] فشل التشغيل:', err.message);
  process.exit(1);
});
