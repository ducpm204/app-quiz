import { ApiError } from './errors.ts';
import { createHttpClient } from './http/core.ts';

export { ApiError, type FieldErrors } from './errors.ts';

export type User = {
  id: number;
  user_name: string;
  email: string | null;
  host: boolean;
  first_name: string | null;
  last_name: string | null;
  mobile: string | null;
  created_at: string | null;
};

export type Credentials = { user_name: string; password: string };
export type Registration = Credentials & { email: string };
export type TokenStorage = {
  get(): Promise<string | null>;
  set(token: string | null): Promise<void>;
};

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

function authPayload(body: Record<string, unknown>) {
  return 'data' in body ? record(body.data) : body;
}

function parseUser(value: unknown): User {
  const data = record(value);
  if (
    !Number.isSafeInteger(data.id) ||
    Number(data.id) <= 0 ||
    typeof data.user_name !== 'string' ||
    typeof data.host !== 'boolean' ||
    (data.email !== null && typeof data.email !== 'string')
  ) {
    throw ApiError.localized('api.invalidAccount', 502);
  }
  const nullable = (key: string): string | null => (typeof data[key] === 'string' ? data[key] : null);
  return {
    id: data.id as number,
    user_name: data.user_name,
    email: data.email,
    host: data.host,
    first_name: nullable('first_name'),
    last_name: nullable('last_name'),
    mobile: nullable('mobile'),
    created_at: nullable('created_at'),
  };
}

function parseSession(body: Record<string, unknown>) {
  if (typeof body.token !== 'string' || !body.token.trim()) {
    throw ApiError.localized('api.invalidToken', 502);
  }
  return { token: body.token, user: parseUser(body.userInfo) };
}

export function createApiClient(baseUrl: string, storage: TokenStorage, timeoutMs = 15000) {
  const { request: send, post } = createHttpClient(baseUrl, timeoutMs);
  let token: string | null | undefined;
  let revision = 0;
  let refreshing: Promise<void> | null = null;
  const listeners = new Set<() => void>();

  async function getToken() {
    if (token === undefined) token = await storage.get();
    return token;
  }

  async function saveToken(value: string | null) {
    await storage.set(value);
    token = value;
  }

  async function expire(expectedRevision: number) {
    if (revision !== expectedRevision) return;
    revision++;
    token = null;
    try {
      await storage.set(null);
    } finally {
      listeners.forEach((listener) => listener());
    }
  }

  async function refresh() {
    if (refreshing) return refreshing;
    const expectedRevision = revision;
    refreshing = (async () => {
      const current = await getToken();
      if (!current) throw ApiError.localized('api.loginRequired', 401);
      try {
        const result = parseSession(authPayload(await post('/refresh', undefined, current)));
        if (revision !== expectedRevision) throw ApiError.localized('api.sessionChanged', 401);
        await saveToken(result.token);
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          await expire(expectedRevision);
        }
        throw error;
      }
    })().finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  async function request(path: string, method: 'GET' | 'POST' | 'PUT' = 'GET', body?: unknown) {
    const expectedRevision = revision;
    const current = await getToken();
    if (!current) throw ApiError.localized('api.loginRequired', 401);
    try {
      return await send(path, method, body, current);
    } catch (error) {
      if (!(error instanceof ApiError) || (error.status !== 401 && error.status !== 403)) throw error;
      // Concurrent rejected requests share one rotation; late responses use the new token.
      if (current === token) await refresh();
      if (revision !== expectedRevision) throw error;
      try {
        return await send(path, method, body, await getToken());
      } catch (retryError) {
        if (retryError instanceof ApiError && (retryError.status === 401 || retryError.status === 403)) {
          await expire(expectedRevision);
        }
        throw retryError;
      }
    }
  }

  return {
    request,
    getToken,
    async profile(): Promise<User> {
      return parseUser(authPayload(await request('/auth/profile')).user);
    },
    refresh,
    onExpired(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async login(input: Credentials): Promise<User> {
      const result = parseSession(authPayload(await post('/auth/login', input)));
      revision++;
      await saveToken(result.token);
      return result.user;
    },
    async register(input: Registration): Promise<User> {
      return parseUser(authPayload(await post('/auth/register', input)).user);
    },
    async logout(): Promise<void> {
      revision++;
      const current = await getToken();
      try {
        await refreshing?.catch(() => {});
        if (current) await post('/auth/logout', undefined, current);
      } catch {
        // Offline revocation must still allow a local sign-out.
      } finally {
        await saveToken(null);
      }
    },
  };
}
