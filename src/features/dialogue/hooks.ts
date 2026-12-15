import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { dialogueApi } from '@/services/api';
import { useSession } from '@/store/session';
import { parseProgress, type DialogueProgress } from './practice';
import { recordStudy } from '@/features/home/activityStorage';

export function useDialogues(level?: number, page = 1, topicId?: number) {
  return useQuery({
    queryKey: ['dialogues', level, page, topicId],
    queryFn: () => dialogueApi.list(level, page, topicId),
  });
}
export function useDialogue(slug: string, enabled = true) {
  return useQuery({
    queryKey: ['dialogue', slug],
    queryFn: () => dialogueApi.detail(slug),
    retry: false,
    enabled,
  });
}
export function useDialogueProgress() {
  const { user } = useSession();
  const key = `quiz_zh_dialogue_${user?.id ?? 'guest'}`;
  const [progress, setProgress] = useState<DialogueProgress>({});
  const progressRef = useRef(progress);
  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const writes = useRef(Promise.resolve());
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void writes.current
        .then(() => AsyncStorage.getItem(key))
        .then((value) => {
          if (active) {
            setProgress(parseProgress(value));
            setReady(true);
          }
        })
        .catch(() => {
          if (active) {
            setReady(true);
            setStorageError(true);
          }
        });
      return () => {
        active = false;
      };
    }, [key]),
  );
  const save = useCallback(
    (slug: string, index: number, completed: boolean, studyCompleted = false) => {
      if (!ready) return;
      const update = {
        index,
        completed,
        updatedAt: Date.now(),
        completedAt: studyCompleted
          ? Date.now()
          : (progressRef.current[slug]?.completedAt ??
            (progressRef.current[slug]?.completed ? progressRef.current[slug].updatedAt : undefined)),
      };
      setProgress((previous) => ({ ...previous, [slug]: update }));
      writes.current = writes.current
        .then(async () => {
          const previous = parseProgress(await AsyncStorage.getItem(key));
          await AsyncStorage.setItem(key, JSON.stringify({ ...previous, [slug]: update }));
          if (studyCompleted && user) await recordStudy(user.id, `lesson:${slug}`);
          setStorageError(false);
        })
        .catch(() => setStorageError(true));
    },
    [key, ready, user],
  );
  return { progress, ready, save, storageError };
}
