import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePreferences, preferenceDefaults } from '../src/services/preferences.ts';
import { characterTones, toneOf } from '../src/features/profile/tones.ts';
import { exportKeys } from '../src/features/profile/data.ts';
import { dueLessons } from '../src/features/home/activity.ts';

test('preferences accept supported values and safely restore older or damaged data', () => {
  for (const raw of [null, 'broken', 'null', '[]'])
    assert.deepEqual(parsePreferences(raw), preferenceDefaults);
  const values = {
    appearance: 'dark',
    pinyin: 'demand',
    level: 4,
    speed: 0.75,
    studyMinutes: 30,
    reviewHours: 72,
    autoplay: true,
    toneColors: true,
  };
  assert.deepEqual(parsePreferences(JSON.stringify(values)), values);
  assert.deepEqual(
    parsePreferences(JSON.stringify({ appearance: 'pink', speed: -1, toneColors: 'true' })),
    preferenceDefaults,
  );
});
test('tone mapping preserves punctuation and declines ambiguous alignment', () => {
  assert.deepEqual(
    characterTones('你好！', 'Nǐ hǎo!').map((item) => item.tone),
    [3, 3, 0],
  );
  assert.deepEqual(
    characterTones('学习', 'Xué xí').map((item) => item.tone),
    [2, 2],
  );
  assert.deepEqual(
    characterTones('你好', 'nihao').map((item) => item.tone),
    [0, 0],
  );
  assert.deepEqual(['mā', 'má', 'mǎ', 'mà', 'ma'].map(toneOf), [1, 2, 3, 4, 0]);
});
test('data export includes only the active account and non-secret preferences', () => {
  const keys = exportKeys(7);
  assert(keys.includes('quiz_zh_dialogue_7'));
  assert(keys.includes('quiz_zh_activity_7'));
  assert(!keys.some((key) => /token|password/.test(key)));
  assert(!keys.includes('quiz_zh_dialogue_8'));
});
test('SRS interval preference changes which lessons are due', () => {
  const now = new Date();
  const progress = { lesson: { index: 0, completed: true, updatedAt: now.getTime() - 25 * 3600000 } };
  assert.equal(dueLessons(progress, now, 24).length, 1);
  assert.equal(dueLessons(progress, now, 48).length, 0);
});
