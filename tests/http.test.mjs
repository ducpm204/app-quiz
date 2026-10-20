import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHttpClient } from '../src/services/api/http/core.ts';
import { ApiError } from '../src/services/api/errors.ts';

test('shared HTTP core joins the configured port 8000 URL and sends JSON and bearer headers', async (t) => {
  const original = globalThis.fetch;
  const calls = [];
  t.after(() => {
    globalThis.fetch = original;
  });
  globalThis.fetch = async (url, options) => {
    calls.push({ url, ...options });
    return Response.json({ data: {} });
  };
  const http = createHttpClient('http://127.0.0.1:8000/api/v1///');
  await http.get('/auth/profile', 'jwt');
  await http.post('/auth/login', { user_name: 'student', password: 'secret123' });
  assert.equal(calls[0].url, 'http://127.0.0.1:8000/api/v1/auth/profile');
  assert.equal(calls[0].method, 'GET');
  assert.equal(calls[0].headers.Authorization, 'Bearer jwt');
  assert.equal(calls[0].body, undefined);
  assert.equal(calls[1].method, 'POST');
  assert.equal(calls[1].headers['Content-Type'], 'application/json');
  assert.equal(calls[1].headers.Authorization, undefined);
  assert.deepEqual(JSON.parse(calls[1].body), { user_name: 'student', password: 'secret123' });
});

test('shared HTTP core aborts a request when the configured timeout expires', async (t) => {
  const original = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = original;
  });
  globalThis.fetch = (_url, { signal }) =>
    new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(new DOMException('Timed out', 'AbortError')), {
        once: true,
      });
    });
  await assert.rejects(
    createHttpClient('http://127.0.0.1:8000/api/v1', 5).get('/auth/profile'),
    (error) => error instanceof ApiError && error.status === 0,
  );
});
