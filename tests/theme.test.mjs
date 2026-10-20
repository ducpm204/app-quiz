import assert from 'node:assert/strict';
import { test } from 'node:test';
import { themeVariables } from '../src/theme/variables.ts';

test('theme colors become the RGB CSS variables used by Tailwind, including camel-case tokens', () => {
  assert.deepEqual(
    themeVariables({
      primary: '#C8102E',
      primarySoft: '#FDECEE',
      bg: '#FBF7F0',
    }),
    {
      '--c-primary': '200 16 46',
      '--c-primary-soft': '253 236 238',
      '--c-bg': '251 247 240',
    },
  );
  assert.deepEqual(themeVariables({ bg: '#120D0B' }), { '--c-bg': '18 13 11' });
});
