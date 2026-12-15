import test from 'node:test';
import assert from 'node:assert/strict';
import { createDialogueApi } from '../src/services/api/dialogue.ts';
import {
  clampLine,
  isOwnTurn,
  latestUnfinishedLesson,
  parseProgress,
  shouldAutoAdvance,
} from '../src/features/dialogue/practice.ts';

const summary = {
  id: 1,
  slug: 'introductions',
  title: 'Làm quen',
  description: null,
  image_url: 'https://example.com/dialogue/cover.webp',
  thumbnail_url: 'https://example.com/dialogue/thumbnail.webp',
  hsk_level: 1,
  hsk_version: '2026',
  topic: null,
  lines_count: 1,
  ready_lines_count: 1,
  preview: false,
  learning_objectives: [],
};
const lesson = {
  ...summary,
  speakers: [{ id: 1, code: 'A', name: '小明', role_vi: null }],
  lines: [
    {
      id: 1,
      speaker_id: 1,
      position: 1,
      text: '你好！',
      pinyin: 'Nǐ hǎo!',
      translation_vi: 'Xin chào!',
      pronunciation_note_vi: null,
      audio_url: 'https://example.com/line.mp3',
    },
  ],
};

test('dialogue API passes filters and parses pagination and detail', async () => {
  const paths = [];
  const api = createDialogueApi(async (path) => {
    paths.push(path);
    return path.includes('?')
      ? { dialogues: [summary], status_code: 200, meta: { current_page: 2, last_page: 3 } }
      : { dialogue: lesson, status_code: 200 };
  });
  const result = await api.list(2, 2, 5);
  assert.equal(result.lastPage, 3);
  assert.equal(paths[0], '/dialogues?page=2&hsk_level=2&topic_id=5');
  assert.deepEqual(await api.detail('introductions'), lesson);
});
test('dialogue API rejects invalid relationships and unsafe audio URLs', async () => {
  for (const change of [{ speaker_id: 99 }, { audio_url: 'javascript:alert(1)' }, { position: 0 }]) {
    const api = createDialogueApi(async () => ({
      data: { ...lesson, lines: [{ ...lesson.lines[0], ...change }] },
    }));
    await assert.rejects(api.detail('introductions'), (error) => error.status === 502);
  }
  await assert.rejects(
    createDialogueApi(async () => {
      throw new Error('Should not request');
    }).detail('../private'),
    (error) => error.status === 404,
  );
});

test('dialogue image URLs tolerate older API responses and reject unsafe sources', async () => {
  const { image_url, thumbnail_url, ...legacy } = lesson;
  const oldApi = createDialogueApi(async () => ({ data: legacy }));
  const parsed = await oldApi.detail('introductions');
  assert.equal(parsed.image_url, null);
  assert.equal(parsed.thumbnail_url, null);
  for (const url of [
    'javascript:alert(1)',
    'file:///private/image.png',
    'https://user:password@example.com/image.png',
    7,
  ]) {
    const api = createDialogueApi(async () => ({ data: { ...lesson, image_url: url } }));
    await assert.rejects(api.detail('introductions'), (error) => error.status === 502);
  }
});
test('role-play waits for chosen speaker and repeat waits after each line', () => {
  assert.equal(isOwnTurn('roleplay', 1, lesson.lines[0]), true);
  assert.equal(isOwnTurn('roleplay', 2, lesson.lines[0]), false);
  assert.equal(isOwnTurn('listen', 1, lesson.lines[0]), false);
  assert.equal(shouldAutoAdvance('repeat', false), false);
  assert.equal(shouldAutoAdvance('listen', true), false);
  assert.equal(shouldAutoAdvance('roleplay', false), true);
});
test('saved progress tolerates corrupted storage and shortened lessons', () => {
  assert.deepEqual(parseProgress('broken'), {});
  assert.deepEqual(parseProgress('[]'), {});
  assert.deepEqual(parseProgress('{"a":{"index":-1,"completed":false,"updatedAt":5}}'), {});
  const value = { introductions: { index: 7, completed: false, updatedAt: 5 } };
  assert.deepEqual(parseProgress(JSON.stringify(value)), value);
  assert.equal(clampLine(7, 3), 2);
  assert.equal(clampLine(-1, 3), 0);
  assert.equal(clampLine(7, 0), 0);
});

test('lesson map resumes the most recent unfinished lesson', () => {
  assert.equal(latestUnfinishedLesson({}), undefined);
  assert.equal(
    latestUnfinishedLesson({
      older: { index: 0, completed: false, updatedAt: 1 },
      current: { index: 2, completed: false, updatedAt: 2 },
      finished: { index: 3, completed: true, updatedAt: 3 },
    }),
    'current',
  );
});
