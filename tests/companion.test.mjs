import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCompanionPreference } from '../src/services/companion.ts';

test('only known companions restore; a new device must choose', async () => {
  for (const value of [null, '', 'hana', 'toString', '{"id":"lan"}']) {
    const preference = createCompanionPreference({ get: async () => value, set: async () => {} });
    assert.equal(await preference.read(), null);
  }
});

test('both companions persist and restore across preference instances', async () => {
  let saved = null;
  const storage = {
    get: async () => saved,
    set: async (value) => {
      saved = value;
    },
  };
  for (const id of ['ming', 'lan']) {
    assert.equal(await createCompanionPreference(storage).save(id), id);
    assert.equal(await createCompanionPreference(storage).read(), id);
  }
});

test('failed writes are reported and preserve the previous companion', async () => {
  const preference = createCompanionPreference({
    get: async () => 'ming',
    set: async () => {
      throw new Error('Storage unavailable');
    },
  });
  await assert.rejects(preference.save('lan'), /Storage unavailable/);
  assert.equal(await preference.read(), 'ming');
});

test('invalid choices cannot be saved and read errors are reported', async () => {
  let writes = 0;
  const preference = createCompanionPreference({
    get: async () => {
      throw new Error('Read denied');
    },
    set: async () => {
      writes++;
    },
  });
  await assert.rejects(preference.save('hana'), /Unknown companion/);
  assert.equal(writes, 0);
  await assert.rejects(preference.read(), /Read denied/);
});
