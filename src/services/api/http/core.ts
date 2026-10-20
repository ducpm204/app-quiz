import { ApiError, type FieldErrors } from '../errors.ts';

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

export function createHttpClient(baseUrl: string, timeoutMs = 15000) {
  async function request(
    path: string,
    method: 'GET' | 'POST' | 'PUT' = 'GET',
    body?: unknown,
    bearer?: string | null,
  ) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(`${baseUrl.replace(/\/+$/, '')}${path}`, {
        method,
        headers: {
          Accept: 'application/json',
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: controller.signal,
      });
      let decoded: unknown;
      try {
        decoded = await response.json();
      } catch {
        throw new ApiError('Máy chủ trả về dữ liệu không hợp lệ.', response.ok ? 502 : response.status);
      }
      const envelope = record(decoded);
      const data = record(envelope.data);
      // The current backend can report failures inside an HTTP 200 response.
      const reported = typeof envelope.status_code === 'number' ? envelope.status_code : data.status_code;
      let status = typeof reported === 'number' && reported >= 400 ? reported : response.status;
      if (envelope.message === 'Unauthenticated.') status = 401;
      if (!response.ok || status >= 400) {
        const fields: FieldErrors = {};
        for (const [key, value] of Object.entries(record(envelope.errors))) {
          if (Array.isArray(value) && typeof value[0] === 'string') fields[key] = value[0];
        }
        const message =
          status === 401 || status === 403
            ? 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.'
            : status === 429
              ? 'Bạn thao tác quá nhanh. Vui lòng thử lại sau một phút.'
              : status >= 500
                ? 'Máy chủ đang bận. Vui lòng thử lại sau.'
                : status === 422
                  ? 'Vui lòng kiểm tra lại thông tin đã nhập.'
                  : 'Không thể thực hiện yêu cầu. Vui lòng thử lại.';
        throw new ApiError(message, status, fields);
      }
      return envelope;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError('Không thể kết nối máy chủ. Kiểm tra mạng rồi thử lại.');
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    request,
    get: (path: string, bearer?: string | null) => request(path, 'GET', undefined, bearer),
    post: (path: string, body?: unknown, bearer?: string | null) => request(path, 'POST', body, bearer),
  };
}
