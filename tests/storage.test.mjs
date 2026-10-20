import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApiClient } from '../src/services/api/client.ts';

test('storage failure during logout is reported so the UI does not claim credentials were erased', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ message: 'Logged out' });
  try {
    const api = createApiClient('https://example.test/api/v1', {
      get: async () => 'token',
      set: async () => {
        throw new Error('Storage is unavailable');
      },
    });
    await assert.rejects(api.logout(), /Storage is unavailable/);
  } finally {
    globalThis.fetch = original;
  }
});
