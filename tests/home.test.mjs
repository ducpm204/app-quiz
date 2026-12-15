import assert from 'node:assert/strict';
import test from 'node:test';
import {
  activityStats,
  dayKey,
  dueLessons,
  greetingKey,
  parseActivity,
} from '../src/features/home/activity.ts';

test('reviews use last completion time even when an old lesson was just reopened', () => {
  const now = new Date(2026, 11, 15, 12);
  const time = now.getTime();
  const progress = {
    old: { index: 1, completed: true, updatedAt: time, completedAt: time - 86400000 },
    recent: { index: 1, completed: true, updatedAt: time - 1 },
    legacy: { index: 1, completed: true, updatedAt: time - 172800000 },
    unfinished: { index: 1, completed: false, updatedAt: time - 172800000 },
  };
  assert.deepEqual(
    dueLessons(progress, now).map(([slug]) => slug),
    ['legacy', 'old'],
  );
});

test('greeting covers morning, noon, afternoon, evening and night boundaries', () => {
  for (const [hour, period] of [
    [0, 'night'],
    [4, 'night'],
    [5, 'morning'],
    [10, 'morning'],
    [11, 'noon'],
    [13, 'noon'],
    [14, 'afternoon'],
    [17, 'afternoon'],
    [18, 'evening'],
    [21, 'evening'],
    [22, 'night'],
    [23, 'night'],
  ]) {
    assert.equal(greetingKey(new Date(2026, 11, 15, hour)), 'home.' + period);
  }
});

test('streak spans month boundaries and allows today to be unfinished', () => {
  const date = new Date(2026, 11, 1, 9);
  const activity = { goal: 3, days: { '2026-11-29': ['a'], '2026-11-30': ['b'] } };
  assert.deepEqual(activityStats(activity, date), { today: 0, streak: 2 });
  activity.days['2026-12-01'] = ['c', 'd'];
  assert.deepEqual(activityStats(activity, date), { today: 2, streak: 3 });
  assert.equal(activityStats(activity, new Date(2026, 11, 3)).streak, 0);
  assert.equal(dayKey(date), '2026-12-01');
});

test('activity storage tolerates invalid and older data and removes duplicate completions', () => {
  assert.deepEqual(parseActivity('broken'), { goal: 1, days: {} });
  assert.deepEqual(parseActivity('null'), { goal: 1, days: {} });
  assert.deepEqual(
    parseActivity(JSON.stringify({ goal: 99, days: { '2026-12-15': ['a', 'a', 3], bad: ['a'] } })),
    {
      goal: 1,
      days: { '2026-12-15': ['a'] },
    },
  );
});
