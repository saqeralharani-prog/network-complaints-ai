export function notFoundApi(req, res) {
  res.status(404).json({ error: { code: 'not_found', message: 'المسار غير موجود' } });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'invalid_json', message: 'صيغة الطلب غير صالحة' } });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: { code: 'payload_too_large', message: 'حجم الطلب كبير جدًا' } });
  }
  const status = err.status && err.status >= 400 && err.status < 600 ? err.status : 500;
  if (status >= 500) console.error(`[error] ${req.method} ${req.originalUrl}:`, err.stack || err.message);
  res.status(status).json({
    error: {
      code: err.code || 'internal_error',
      message: status === 500 ? 'حدث خطأ غير متوقع في الخادم' : err.message,
      details: err.details,
    },
  });
}
