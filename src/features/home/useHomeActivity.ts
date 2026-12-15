import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { emptyActivity } from './activity';
import { readActivity, saveDailyGoal } from './activityStorage';

export function useHomeActivity(userId: number | undefined) {
  const [activity, setActivity] = useState(emptyActivity);
  const [now, setNow] = useState(() => new Date());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setReady(false);
      const refresh = () => {
        setNow(new Date());
        if (!userId) return;
        void readActivity(userId)
          .then((value) => {
            if (active) {
              setActivity(value);
              setError(false);
            }
          })
          .catch(() => {
            if (active) setError(true);
          })
          .finally(() => {
            if (active) setReady(true);
          });
      };
      refresh();
      const timer = setInterval(refresh, 60000);
      return () => {
        active = false;
        clearInterval(timer);
      };
    }, [userId]),
  );

  async function changeGoal(goal: number) {
    if (!userId || saving) return;
    setSaving(true);
    try {
      setActivity(await saveDailyGoal(userId, goal));
      setError(false);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }
  return { activity, now, ready, error, saving, changeGoal };
}
