import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../db/pool.js';
import { unauthorized } from '../utils/errors.js';

export const COOKIE_NAME = 'nca_admin';

export function signAdminToken(admin) {
  return jwt.sign({ sub: admin.id, name: admin.name }, config.jwtSecret, { expiresIn: '8h' });
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: config.isProd,
    maxAge: 8 * 60 * 60 * 1000,
    path: '/',
  };
}

/** Server-side authorization for every admin endpoint (BR-14). */
export async function requireAdmin(req, _res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) throw unauthorized();
    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret);
    } catch {
      throw unauthorized('انتهت الجلسة، سجّل الدخول مجددًا');
    }
    const { rows } = await query('SELECT id, name, email FROM admins WHERE id=$1 AND is_active', [payload.sub]);
    if (!rows[0]) throw unauthorized();
    req.admin = rows[0];
    next();
  } catch (err) {
    next(err);
  }
}
