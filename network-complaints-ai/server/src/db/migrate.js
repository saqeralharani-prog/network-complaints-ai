import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool } from './pool.js';
import { config } from '../config.js';
import { COMPLAINT_CATEGORIES, SUGGESTION_CATEGORIES } from '../domain/categories.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function migrate({ log = console.log } = {}) {
  const sql = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);

  // Seed / refresh approved categories
  const all = [
    ...COMPLAINT_CATEGORIES.map((c, i) => ({ ...c, type: 'complaint', order: i })),
    ...SUGGESTION_CATEGORIES.map((c, i) => ({ ...c, type: 'suggestion', order: i })),
  ];
  for (const c of all) {
    await pool.query(
      `INSERT INTO categories (code, report_type, name_ar, description, sort_order)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (code) DO UPDATE SET report_type=EXCLUDED.report_type, name_ar=EXCLUDED.name_ar,
         description=EXCLUDED.description, sort_order=EXCLUDED.sort_order`,
      [c.code, c.type, c.nameAr, c.description, c.order],
    );
  }

  // Seed the first admin account from environment variables (only if it does not exist yet)
  if (config.admin.email && config.admin.password) {
    const { rows } = await pool.query('SELECT id FROM admins WHERE email=$1', [config.admin.email]);
    if (rows.length === 0) {
      if (config.admin.password.length < 8) throw new Error('ADMIN_PASSWORD يجب أن يكون 8 أحرف على الأقل');
      const hash = await bcrypt.hash(config.admin.password, 12);
      await pool.query('INSERT INTO admins (name, email, password_hash) VALUES ($1,$2,$3)', [
        config.admin.name,
        config.admin.email,
        hash,
      ]);
      log(`[migrate] تم إنشاء حساب المسؤول: ${config.admin.email}`);
    }
  } else {
    const { rows } = await pool.query('SELECT count(*)::int AS n FROM admins');
    if (rows[0].n === 0) log('[migrate] تنبيه: لا يوجد حساب مسؤول. اضبط ADMIN_EMAIL و ADMIN_PASSWORD ثم أعد التشغيل.');
  }

  // Housekeeping: expire old drafts
  await pool.query(`UPDATE report_drafts SET status='expired' WHERE status='analyzed' AND expires_at < now()`);
  log('[migrate] قاعدة البيانات جاهزة');
}

// Allow `node src/db/migrate.js`
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  migrate()
    .then(() => pool.end())
    .catch((err) => {
      console.error('[migrate] فشل:', err.message);
      process.exit(1);
    });
}
