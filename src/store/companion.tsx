import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { Platform } from 'react-native';
import { createCompanionPreference, type CompanionId } from '@/services/companion';

const KEY = 'quiz_zh_companion';
const preference = createCompanionPreference({
  async get() {
    if (Platform.OS === 'web') {
      return typeof window === 'undefined' ? null : window.localStorage.getItem(KEY);
    }
    return SecureStore.getItemAsync(KEY);
  },
  async set(value) {
    if (Platform.OS === 'web') window.localStorage.setItem(KEY, value);
    else await SecureStore.setItemAsync(KEY, value);
  },
});

const CompanionContext = createContext<{
  companion: CompanionId | null;
  loading: boolean;
  choose(value: CompanionId): Promise<void>;
} | null>(null);

export function CompanionProvider({ children }: PropsWithChildren) {
  const [companion, setCompanion] = useState<CompanionId | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    void preference
      .read()
      .then((value) => {
        if (active) setCompanion(value);
      })
      .catch(() => {
        // A failed read opens the chooser; saving reports a visible error there.
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function choose(value: CompanionId) {
    const saved = await preference.save(value);
    setCompanion(saved);
  }

  return (
    <CompanionContext.Provider value={{ companion, loading, choose }}>{children}</CompanionContext.Provider>
  );
}

export function useCompanion() {
  const context = useContext(CompanionContext);
  if (!context) throw new Error('useCompanion requires CompanionProvider');
  return context;
}
