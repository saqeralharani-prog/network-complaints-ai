/** Fixed, approved categories (BR-03). Codes are stable identifiers stored in the database. */
export const COMPLAINT_CATEGORIES = [
  { code: 'internet_outage', nameAr: 'انقطاع الإنترنت', description: 'انقطاع كامل للاتصال بالإنترنت' },
  { code: 'slow_network', nameAr: 'بطء الشبكة', description: 'الاتصال موجود لكنه بطيء جدًا' },
  { code: 'weak_wifi', nameAr: 'ضعف إشارة Wi-Fi', description: 'ضعف أو تذبذب إشارة الشبكة اللاسلكية' },
  { code: 'wifi_connection_failure', nameAr: 'تعذر الاتصال بـ Wi-Fi', description: 'الشبكة تظهر لكن لا يمكن الاتصال بها' },
  { code: 'network_auth', nameAr: 'مشكلة تسجيل الدخول للشبكة', description: 'رفض اسم المستخدم أو كلمة المرور أو صفحة الدخول' },
  { code: 'device_connection', nameAr: 'مشكلة اتصال جهاز', description: 'جهاز معين لا يتصل بالشبكة' },
  { code: 'service_access', nameAr: 'تعذر الوصول لخدمة إلكترونية', description: 'منصة أو موقع داخلي لا يفتح' },
  { code: 'other_network', nameAr: 'مشكلة شبكات أخرى', description: 'مشكلة شبكات لا تنطبق على التصنيفات السابقة' },
];

export const SUGGESTION_CATEGORIES = [
  { code: 'coverage_improvement', nameAr: 'تحسين التغطية', description: 'توسيع أو تقوية تغطية Wi-Fi' },
  { code: 'speed_improvement', nameAr: 'تحسين السرعة', description: 'رفع سرعة الإنترنت' },
  { code: 'connectivity_expansion', nameAr: 'توسيع الاتصال', description: 'إضافة نقاط اتصال أو منافذ جديدة' },
  { code: 'network_reliability_improvement', nameAr: 'تحسين استقرار الشبكة', description: 'تقليل الانقطاعات وتحسين الاعتمادية' },
  { code: 'service_access_improvement', nameAr: 'تحسين الوصول للخدمات', description: 'تسهيل الوصول للمنصات والخدمات الإلكترونية' },
  { code: 'other_suggestion', nameAr: 'مقترح آخر', description: 'مقترح متعلق بالشبكات لا يندرج تحت ما سبق' },
];

export const REPORT_TYPES = ['complaint', 'suggestion'];

export function categoriesFor(reportType) {
  return reportType === 'suggestion' ? SUGGESTION_CATEGORIES : COMPLAINT_CATEGORIES;
}

export function isValidCategory(reportType, code) {
  return categoriesFor(reportType).some((c) => c.code === code);
}

export const IMPACT_LEVELS = ['low', 'medium', 'high', 'unknown'];
export const SCOPE_STATUSES = ['in_scope', 'out_of_scope', 'unclear'];
