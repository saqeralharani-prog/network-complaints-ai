import { z } from 'zod';
import { REPORT_TYPES, IMPACT_LEVELS } from '../domain/categories.js';
import { REPORT_STATUSES } from '../domain/status.js';

const optText = (max) =>
  z
    .union([z.string(), z.null()])
    .optional()
    .transform((v) => {
      if (v == null) return null;
      const s = v.replace(/\s+/g, ' ').trim();
      return s ? s : null;
    })
    .refine((v) => v == null || v.length <= max, { message: `الحد الأقصى ${max} حرف` });

export const analyzeSchema = z.object({
  reportType: z.enum(REPORT_TYPES, { errorMap: () => ({ message: 'نوع البلاغ يجب أن يكون شكوى أو مقترح' }) }),
  description: z
    .string({ required_error: 'نص البلاغ مطلوب' })
    .transform((s) => s.trim())
    .pipe(z.string().min(10, 'اكتب وصفًا لا يقل عن 10 أحرف').max(2000, 'الحد الأقصى 2000 حرف')),
});

export const confirmedFieldsSchema = z.object({
  categoryCode: z.string({ required_error: 'اختر التصنيف' }).min(1, 'اختر التصنيف'),
  summary: z
    .string({ required_error: 'الملخص مطلوب' })
    .transform((s) => s.replace(/\s+/g, ' ').trim())
    .pipe(z.string().min(5, 'الملخص قصير جدًا').max(500, 'الحد الأقصى 500 حرف')),
  location: optText(255),
  affectedService: optText(150),
  durationText: optText(100),
  impactLevel: z.union([z.enum(IMPACT_LEVELS), z.null()]).optional().transform((v) => v ?? null),
});

export const submitSchema = z.object({
  draftId: z.string().uuid().optional().nullable(),
  draftToken: z.string().min(20).max(200).optional().nullable(),
  reportType: z.enum(REPORT_TYPES).optional(),
  description: z.string().trim().min(10, 'اكتب وصفًا لا يقل عن 10 أحرف').max(2000).optional(),
  studentName: z
    .string({ required_error: 'الاسم مطلوب' })
    .transform((s) => s.replace(/\s+/g, ' ').trim())
    .pipe(z.string().min(2, 'الاسم قصير جدًا').max(100, 'الحد الأقصى 100 حرف')),
  phoneNumber: z
    .string({ required_error: 'رقم الهاتف مطلوب' })
    .transform((s) => s.replace(/[\s-]/g, '').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))))
    .pipe(z.string().regex(/^\+?[0-9]{7,15}$/, 'رقم الهاتف غير صالح')),
  confirmedFields: confirmedFieldsSchema,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('البريد الإلكتروني غير صالح'),
  password: z.string().min(1, 'كلمة المرور مطلوبة').max(200),
});

export const statusChangeSchema = z.object({
  status: z.enum(REPORT_STATUSES),
  note: optText(1000),
});

export const noteSchema = z.object({
  body: z
    .string()
    .transform((s) => s.trim())
    .pipe(z.string().min(1, 'اكتب الملاحظة').max(2000)),
});

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(100).default(20),
  type: z.enum(REPORT_TYPES).optional(),
  status: z.enum(REPORT_STATUSES).optional(),
  category: z.string().max(60).optional(),
  q: z.string().trim().max(100).optional(),
  location: z.string().trim().max(255).optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
});

export function parse(schema, data) {
  const r = schema.safeParse(data);
  if (r.success) return r.data;
  const details = r.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
  const err = new Error(details[0]?.message || 'بيانات غير صالحة');
  err.status = 400;
  err.code = 'validation_error';
  err.details = details;
  throw err;
}
