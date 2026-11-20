import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ApiError, createApiClient } from '../src/services/api/client.ts';
import { validateAuth } from '../src/features/auth/validation.ts';

const user = {
  id: 7,
  user_name: 'student',
  email: 'student@example.com',
  host: false,
};
const json = (body, status = 200) => Response.json(body, { status });

test('quiz mutations share token rotation and preserve their method and body on retry', async (t) => {
  const fixture = setup(t, (call) => {
    if (call.path === '/api/v1/refresh') return json({ data: { token: 'rotated', userInfo: user } });
    return call.headers.Authorization === 'Bearer old-token'
      ? json({ message: 'Unauthenticated.', status_code: 500 })
      : json({ data: { id: 9 } });
  });
  assert.deepEqual(await fixture.api.request('/takes/9/finish', 'PUT', { complete: true }), {
    data: { id: 9 },
  });
  assert.equal(fixture.calls.length, 3);
  assert.equal(fixture.calls[2].method, 'PUT');
  assert.equal(fixture.calls[2].headers.Authorization, 'Bearer rotated');
  assert.equal(fixture.calls[2].body, JSON.stringify({ complete: true }));
});

function setup(t, respond, initialToken = 'old-token') {
  const original = globalThis.fetch;
  let token = initialToken;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    const call = { path: new URL(url).pathname, ...options };
    calls.push(call);
    return respond(call);
  };
  t.after(() => {
    globalThis.fetch = original;
  });
  const storage = {
    get: async () => token,
    set: async (value) => {
      token = value;
    },
  };
  return {
    api: createApiClient('https://example.test/api/v1', storage),
    calls,
    token: () => token,
  };
}

test('login uses username credentials and persists only the JWT', async (t) => {
  const fixture = setup(
    t,
    () => json({ data: { token: 'new-token', userInfo: user, status_code: 200 } }),
    null,
  );
  assert.equal((await fixture.api.login({ user_name: 'student', password: 'secret123' })).id, 7);
  assert.equal(fixture.token(), 'new-token');
  assert.equal(fixture.calls[0].path, '/api/v1/auth/login');
  assert.deepEqual(JSON.parse(fixture.calls[0].body), {
    user_name: 'student',
    password: 'secret123',
  });
  assert.equal(fixture.calls[0].headers.Authorization, undefined);
});

test('registration uses the public route and does not create a session', async (t) => {
  const fixture = setup(
    t,
    () =>
      json(
        {
          data: {
            user: { ...user, password_hash: 'hidden' },
            status_code: 201,
          },
        },
        201,
      ),
    null,
  );
  const created = await fixture.api.register({
    user_name: 'student',
    email: user.email,
    password: 'secret123',
  });
  assert.equal(created.user_name, 'student');
  assert.equal('password_hash' in created, false);
  assert.equal(fixture.token(), null);
  assert.equal(fixture.calls[0].path, '/api/v1/auth/register');
});

test('validation errors in HTTP 200 are errors, with field details', async (t) => {
  const { api } = setup(
    t,
    () =>
      json({
        status_code: 422,
        message: 'Validation failed.',
        errors: { email: ['Email is taken.'] },
      }),
    null,
  );
  await assert.rejects(
    api.register({
      user_name: 'student',
      email: user.email,
      password: 'secret123',
    }),
    (error) => error instanceof ApiError && error.status === 422 && error.fields.email === 'Email is taken.',
  );
});

test('legacy unauthenticated response refreshes at /refresh and retries profile', async (t) => {
  const fixture = setup(t, ({ path, headers }) => {
    if (path.endsWith('/refresh')) return json({ data: { token: 'rotated', userInfo: user } });
    if (headers.Authorization === 'Bearer old-token')
      return json({ status_code: 500, message: 'Unauthenticated.' });
    assert.equal(headers.Authorization, 'Bearer rotated');
    return json({ data: { user: { ...user, first_name: 'Hana' } } });
  });
  const profile = await fixture.api.profile();
  assert.equal(profile.first_name, 'Hana');
  assert.equal(profile.created_at, null);
  assert.equal(fixture.token(), 'rotated');
  assert.deepEqual(
    fixture.calls.map((call) => call.path),
    ['/api/v1/auth/profile', '/api/v1/refresh', '/api/v1/auth/profile'],
  );
});

test('concurrent profile requests share one refresh', async (t) => {
  const fixture = setup(t, ({ path, headers }) => {
    if (path.endsWith('/refresh')) return json({ data: { token: 'rotated', userInfo: user } });
    return headers.Authorization === 'Bearer old-token'
      ? json({ status_code: 401, message: 'Expired' })
      : json({ data: { user } });
  });
  const result = await Promise.all([fixture.api.profile(), fixture.api.profile(), fixture.api.profile()]);
  assert.deepEqual(
    result.map((item) => item.id),
    [7, 7, 7],
  );
  assert.equal(fixture.calls.filter((call) => call.path.endsWith('/refresh')).length, 1);
});

test('failed refresh clears the session and notifies its owner', async (t) => {
  const fixture = setup(t, () => json({ status_code: 401, message: 'Expired' }));
  let expired = 0;
  fixture.api.onExpired(() => {
    expired++;
  });
  await assert.rejects(fixture.api.profile(), (error) => error.status === 401);
  assert.equal(fixture.token(), null);
  assert.equal(expired, 1);
  assert.equal(fixture.calls.length, 2);
});

test('rejected refreshed token is not retried forever', async (t) => {
  const fixture = setup(t, ({ path }) =>
    path.endsWith('/refresh')
      ? json({ data: { token: 'rotated', userInfo: user } })
      : json({ status_code: 401 }),
  );
  await assert.rejects(fixture.api.profile(), (error) => error.status === 401);
  assert.equal(fixture.calls.length, 3);
  assert.equal(fixture.token(), null);
});

test('network failure keeps the persisted session for retry', async (t) => {
  const fixture = setup(t, () => {
    throw new TypeError('offline');
  });
  await assert.rejects(fixture.api.profile(), (error) => error.status === 0);
  assert.equal(fixture.token(), 'old-token');
  assert.equal(fixture.calls.length, 1);
});

test('malformed successful responses are rejected', async (t) => {
  const fixture = setup(t, () => json({ data: { user: { id: '7' } } }));
  await assert.rejects(fixture.api.profile(), (error) => error.status === 502);
  assert.equal(fixture.token(), 'old-token');
});

test('server errors do not expose internal details', async (t) => {
  const fixture = setup(t, () => json({ status_code: 500, message: 'SQL password=secret' }));
  await assert.rejects(
    fixture.api.profile(),
    (error) => error.status === 500 && !error.message.includes('secret'),
  );
});

test('logout clears local credentials even when revocation fails', async (t) => {
  const fixture = setup(t, () => {
    throw new TypeError('offline');
  });
  await fixture.api.logout();
  assert.equal(fixture.token(), null);
  assert.equal(fixture.calls[0].path, '/api/v1/auth/logout');
});

test('logout during refresh cannot resurrect the session', async (t) => {
  let finish;
  const deferred = new Promise((resolve) => {
    finish = resolve;
  });
  const fixture = setup(t, ({ path }) =>
    path.endsWith('/refresh') ? deferred : json({ message: 'Logged out' }),
  );
  const refresh = fixture.api.refresh();
  await new Promise((resolve) => setImmediate(resolve));
  const logout = fixture.api.logout();
  finish(json({ data: { token: 'late-token', userInfo: user } }));
  await assert.rejects(refresh);
  await logout;
  assert.equal(fixture.token(), null);
});

test('form validation follows registration constraints and never trims the password', () => {
  assert.deepEqual(
    validateAuth({ user_name: 'student', password: 'secret123', email: user.email }, 'secret123'),
    {},
  );
  const invalid = validateAuth({ user_name: 'ab', password: '123', email: 'invalid' }, 'different');
  assert.deepEqual(Object.keys(invalid).sort(), ['confirmation', 'email', 'password', 'user_name']);
  assert.equal(validateAuth({ user_name: 'student', password: '      ' }).password, undefined);
});
