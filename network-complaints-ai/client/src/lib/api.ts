export class ApiError extends Error {
  status: number;
  code: string;
  details?: { field: string; message: string }[];
  constructor(status: number, code: string, message: string, details?: { field: string; message: string }[]) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export async function api<T>(path: string, options: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = options;
  let res: Response;
  try {
    res = await fetch(`${BASE}/api/v1${path}`, {
      credentials: 'include',
      ...rest,
      headers: { ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch {
    throw new ApiError(0, 'network_error', 'تعذر الاتصال بالخادم. تحقق من اتصالك بالإنترنت ثم حاول مجددًا.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const e = data?.error;
    if (res.status === 401 && path.startsWith('/admin') && !path.startsWith('/admin/auth/')) {
      window.dispatchEvent(new Event('admin-unauthorized'));
    }
    throw new ApiError(res.status, e?.code ?? 'error', e?.message ?? 'حدث خطأ غير متوقع', e?.details);
  }
  return data as T;
}

export function apiUrl(path: string) {
  return `${BASE}/api/v1${path}`;
}
