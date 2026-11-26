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
        throw ApiError.localized('api.invalidResponse', response.ok ? 502 : response.status);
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
            ? 'api.unauthenticated'
            : status === 429
              ? 'api.rateLimited'
              : status >= 500
                ? 'api.serverBusy'
                : status === 422
                  ? 'api.validationFailed'
                  : 'api.requestFailed';
        throw ApiError.localized(message, status, fields);
      }
      return envelope;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw ApiError.localized('api.offline');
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
