export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message, details) => new AppError(400, 'validation_error', message, details);
export const unauthorized = (message = 'يجب تسجيل الدخول') => new AppError(401, 'unauthorized', message);
export const notFound = (message = 'العنصر غير موجود') => new AppError(404, 'not_found', message);
export const conflict = (message) => new AppError(409, 'conflict', message);
export const gone = (message) => new AppError(410, 'draft_expired', message);
