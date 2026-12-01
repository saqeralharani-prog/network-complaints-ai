import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { COOKIE_NAME, cookieOptions, requireAdmin, signAdminToken } from '../middleware/auth.js';
import { listQuerySchema, loginSchema, noteSchema, parse, statusChangeSchema } from '../services/validation.js';
import { addNote, changeStatus, exportReportsCsv, getReport, listReports } from '../services/reports.js';
import { dashboardSummary } from '../services/stats.js';
import { unauthorized } from '../utils/errors.js';

export const adminRouter = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'rate_limited', message: 'محاولات دخول كثيرة. حاول بعد 15 دقيقة.' } },
});

// A real bcrypt hash used to keep timing constant when the email does not exist
const DUMMY_HASH = bcrypt.hashSync('timing-safe-placeholder', 12);

adminRouter.post('/auth/login', loginLimiter, async (req, res, next) => {
  try {
    const { email, password } = parse(loginSchema, req.body);
    const { rows } = await query('SELECT id, name, email, password_hash FROM admins WHERE email=$1 AND is_active', [email]);
    const admin = rows[0];
    const ok = await bcrypt.compare(password, admin?.password_hash || DUMMY_HASH);
    if (!admin || !ok) throw unauthorized('البريد الإلكتروني أو كلمة المرور غير صحيحة');
    await query('UPDATE admins SET last_login_at=now() WHERE id=$1', [admin.id]);
    res.cookie(COOKIE_NAME, signAdminToken(admin), cookieOptions());
    res.json({ admin: { id: admin.id, name: admin.name, email: admin.email } });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/auth/logout', (_req, res) => {
  res.clearCookie(COOKIE_NAME, { ...cookieOptions(), maxAge: undefined });
  res.json({ ok: true });
});

// Everything below requires an authenticated admin
adminRouter.use(requireAdmin);

adminRouter.get('/auth/me', (req, res) => res.json({ admin: req.admin }));

adminRouter.post('/auth/change-password', async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = parse(
      z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8, 'كلمة المرور الجديدة 8 أحرف على الأقل').max(200) }),
      req.body,
    );
    const { rows } = await query('SELECT password_hash FROM admins WHERE id=$1', [req.admin.id]);
    if (!(await bcrypt.compare(currentPassword, rows[0].password_hash))) throw unauthorized('كلمة المرور الحالية غير صحيحة');
    await query('UPDATE admins SET password_hash=$2 WHERE id=$1', [req.admin.id, await bcrypt.hash(newPassword, 12)]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/dashboard/summary', async (req, res, next) => {
  try {
    const days = [7, 30, 90, 365].includes(Number(req.query.days)) ? Number(req.query.days) : null;
    res.json(await dashboardSummary({ days }));
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/reports', async (req, res, next) => {
  try {
    res.json(await listReports(parse(listQuerySchema, req.query)));
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/reports/export.csv', async (req, res, next) => {
  try {
    const csv = await exportReportsCsv(parse(listQuerySchema, req.query));
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="reports-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

const uuid = z.string().uuid('معرف غير صالح');

adminRouter.get('/reports/:id', async (req, res, next) => {
  try {
    res.json(await getReport(parse(uuid, req.params.id)));
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/reports/:id/status', async (req, res, next) => {
  try {
    res.json(await changeStatus(parse(uuid, req.params.id), parse(statusChangeSchema, req.body), req.admin));
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/reports/:id/notes', async (req, res, next) => {
  try {
    const { body } = parse(noteSchema, req.body);
    res.status(201).json(await addNote(parse(uuid, req.params.id), body, req.admin));
  } catch (err) {
    next(err);
  }
});
