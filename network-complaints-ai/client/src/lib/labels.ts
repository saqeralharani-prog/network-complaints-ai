import type { ImpactLevel, ReportStatus, ReportType, ScopeStatus } from './types';

export const STATUS_LABEL: Record<ReportStatus, string> = {
  submitted: 'جديد',
  under_review: 'قيد المراجعة',
  in_progress: 'قيد المعالجة',
  completed: 'مكتمل',
  closed: 'مغلق',
};
export const STATUS_BADGE: Record<ReportStatus, string> = {
  submitted: 'badge-info',
  under_review: 'badge-warn',
  in_progress: 'badge-primary',
  completed: 'badge-ok',
  closed: 'badge-neutral',
};
export const STATUS_ORDER: ReportStatus[] = ['submitted', 'under_review', 'in_progress', 'completed', 'closed'];

export const TYPE_LABEL: Record<ReportType, string> = { complaint: 'شكوى', suggestion: 'مقترح' };

export const IMPACT_LABEL: Record<ImpactLevel, string> = { low: 'منخفض', medium: 'متوسط', high: 'مرتفع', unknown: 'غير واضح' };
export const IMPACT_BADGE: Record<ImpactLevel, string> = { low: 'badge-ok', medium: 'badge-warn', high: 'badge-danger', unknown: 'badge-neutral' };

export const SCOPE_LABEL: Record<ScopeStatus, string> = { in_scope: 'ضمن خدمات الشبكات', out_of_scope: 'خارج نطاق الشبكات', unclear: 'غير واضح' };

export const FIELD_LABEL: Record<string, string> = {
  categoryCode: 'التصنيف',
  summary: 'الملخص',
  location: 'الموقع',
  affectedService: 'الخدمة المتأثرة',
  durationText: 'مدة المشكلة',
  impactLevel: 'مستوى التأثير',
};

const dateFmt = new Intl.DateTimeFormat('ar', { dateStyle: 'medium', timeStyle: 'short', numberingSystem: 'latn' });
const dayFmt = new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'short', numberingSystem: 'latn' });
export const formatDate = (iso: string) => dateFmt.format(new Date(iso));
export const formatDay = (iso: string) => dayFmt.format(new Date(iso));
export const formatNumber = (n: number) => new Intl.NumberFormat('en').format(n);
