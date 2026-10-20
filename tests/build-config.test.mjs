import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateReleaseEnv } from '../scripts/check-release-env.mjs';
import { checkBundle } from '../scripts/check-bundle.mjs';
import { apiTimeout } from '../src/config/timeout.ts';

test('release accepts a public HTTPS API with its version prefix', () => {
  assert.deepEqual(validateReleaseEnv({ EXPO_PUBLIC_API_URL: 'https://api.example.org/api/v1' }), []);
});

test('release rejects missing, insecure, local and malformed API configuration', () => {
  for (const value of [
    '',
    'invalid',
    'http://api.example.org/api/v1',
    'https://localhost/api/v1',
    'https://192.168.1.2/api/v1',
    'https://172.16.0.1/api/v1',
    'https://[::1]/api/v1',
    'https://api.example.org',
    'https://user:pass@api.example.org/api/v1',
    'https://api.example.org/api/v1?token=x',
  ]) {
    assert.notEqual(validateReleaseEnv({ EXPO_PUBLIC_API_URL: value }).length, 0, value);
  }
});

test('bundle check sees the real client and catches accidentally bundled test data', () => {
  const client = '/auth/profile /refresh quiz_zh_token';
  assert.deepEqual(checkBundle(client), []);
  assert.ok(checkBundle(client + ' QuizSmoke123!').some((problem) => problem.includes('Test/demo')));
  assert.ok(
    checkBundle('unreadable bundle').some((problem) => problem.includes('Missing application marker')),
  );
});

test('API timeout uses valid configuration and safely defaults invalid values', () => {
  assert.equal(apiTimeout('30000'), 30000);
  for (const value of [undefined, '', 'invalid', '-1', '0', '120001']) {
    assert.equal(apiTimeout(value), 15000);
  }
});
