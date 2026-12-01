import 'dotenv/config';
import crypto from 'node:crypto';

const isProd = process.env.NODE_ENV === 'production';

function required(name, fallbackForDev) {
  const v = process.env[name];
  if (v && v.trim()) return v.trim();
  if (!isProd && fallbackForDev !== undefined) return fallbackForDev;
  throw new Error(`متغير البيئة ${name} مطلوب. راجع ملف .env.example`);
}

export const config = {
  isProd,
  port: Number(process.env.PORT || 4000),
  databaseUrl: required('DATABASE_URL', 'postgres://postgres:postgres@localhost:5432/network_reports'),
  databaseSsl: process.env.DATABASE_SSL === 'true',
  jwtSecret: required('JWT_SECRET', 'dev-only-jwt-secret-change-me'),
  // 32-byte key (hex or any string, hashed to 32 bytes) used to encrypt phone numbers at rest
  phoneKey: crypto.createHash('sha256').update(required('PHONE_ENCRYPTION_KEY', 'dev-only-phone-key')).digest(),
  groq: {
    apiKey: process.env.GROQ_API_KEY?.trim() || '',
    model: process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b',
    baseUrl: (process.env.GROQ_BASE_URL?.trim() || 'https://api.groq.com/openai/v1').replace(/\/$/, ''),
    timeoutMs: Number(process.env.GROQ_TIMEOUT_MS || 20000),
  },
  promptVersion: 'network_report_analysis_v2',
  draftTtlMinutes: Number(process.env.DRAFT_TTL_MINUTES || 30),
  admin: {
    name: process.env.ADMIN_NAME?.trim() || 'مسؤول الشبكات',
    email: process.env.ADMIN_EMAIL?.trim().toLowerCase() || '',
    password: process.env.ADMIN_PASSWORD || '',
  },
  corsOrigin: process.env.CORS_ORIGIN?.trim() || '',
  trustProxy: process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY : 1,
};
