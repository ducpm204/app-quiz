import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import {
  parsePreferences,
  preferenceDefaults,
  PREFERENCES_KEY,
  type Preferences,
} from '@/services/preferences';

const Context = createContext({
  preferences: preferenceDefaults,
  hydrated: false,
  saving: false,
  async update(_patch: Partial<Preferences>): Promise<void> {
    throw new Error('PreferencesProvider missing');
  },
});
export function PreferencesProvider({ children }: PropsWithChildren) {
  const [preferences, setPreferences] = useState(preferenceDefaults);
  const [hydrated, setHydrated] = useState(false);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(PREFERENCES_KEY)
      .then((raw) => {
        if (active) setPreferences(parsePreferences(raw));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);
  async function update(patch: Partial<Preferences>) {
    if (!hydrated || pending.current) throw new Error('Preferences are busy');
    pending.current = true;
    setSaving(true);
    try {
      const next = parsePreferences(JSON.stringify({ ...preferences, ...patch }));
      await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(next));
      setPreferences(next);
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }
  return <Context.Provider value={{ preferences, hydrated, saving, update }}>{children}</Context.Provider>;
}
export const usePreferences = () => useContext(Context);
