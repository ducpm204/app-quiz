import AsyncStorage from '@react-native-async-storage/async-storage';
import { dayKey, parseActivity, type Activity } from './activity';

const pending = new Map<string, Promise<unknown>>();
const keyFor = (userId: number) => `quiz_zh_activity_${userId}`;

export async function readActivity(userId: number) {
  const key = keyFor(userId);
  await pending.get(key);
  return parseActivity(await AsyncStorage.getItem(key));
}

function updateActivity(userId: number, update: (activity: Activity) => Activity) {
  const key = keyFor(userId);
  const write = (pending.get(key) ?? Promise.resolve())
    .catch(() => {})
    .then(async () => {
      const activity = update(parseActivity(await AsyncStorage.getItem(key)));
      await AsyncStorage.setItem(key, JSON.stringify(activity));
      return activity;
    });
  pending.set(key, write);
  void write
    .finally(() => {
      if (pending.get(key) === write) pending.delete(key);
    })
    .catch(() => {});
  return write;
}

export function recordStudy(userId: number, event: string) {
  const day = dayKey();
  return updateActivity(userId, (activity) => ({
    ...activity,
    days: { ...activity.days, [day]: [...new Set([...(activity.days[day] ?? []), event])] },
  }));
}

export function saveDailyGoal(userId: number, goal: number) {
  if (![1, 3, 5].includes(goal)) return Promise.reject(new Error('Invalid daily goal'));
  return updateActivity(userId, (activity) => ({ ...activity, goal }));
}
