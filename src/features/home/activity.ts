import type { DialogueProgress } from '../dialogue/practice.ts';

export type Activity = { goal: number; days: Record<string, string[]> };
export function dueLessons(progress: DialogueProgress, now = new Date(), hours = 24) {
  return Object.entries(progress)
    .filter(
      ([, item]) => item.completed && now.getTime() - (item.completedAt ?? item.updatedAt) >= hours * 3600000,
    )
    .sort((a, b) => (a[1].completedAt ?? a[1].updatedAt) - (b[1].completedAt ?? b[1].updatedAt));
}
export const emptyActivity: Activity = { goal: 1, days: {} };

export function greetingKey(date = new Date()) {
  const hour = date.getHours();
  if (hour < 5) return 'home.night' as const;
  if (hour < 11) return 'home.morning' as const;
  if (hour < 14) return 'home.noon' as const;
  if (hour < 18) return 'home.afternoon' as const;
  if (hour < 22) return 'home.evening' as const;
  return 'home.night' as const;
}

export function dayKey(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

export function parseActivity(raw: string | null): Activity {
  try {
    const value = JSON.parse(raw ?? '{}');
    const days: Activity['days'] = {};
    if (value?.days && typeof value.days === 'object' && !Array.isArray(value.days)) {
      for (const [day, events] of Object.entries(value.days)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(day) && Array.isArray(events))
          days[day] = [...new Set(events.filter((event): event is string => typeof event === 'string'))];
      }
    }
    return { goal: [1, 3, 5].includes(value?.goal) ? value.goal : 1, days };
  } catch {
    return { goal: 1, days: {} };
  }
}

export function activityStats(activity: Activity, date = new Date()) {
  const today = activity.days[dayKey(date)]?.length ?? 0;
  const cursor = new Date(date);
  cursor.setHours(12, 0, 0, 0);
  if (!today) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (activity.days[dayKey(cursor)]?.length) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { today, streak };
}
