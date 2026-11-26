import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { Platform } from 'react-native';
import {
  DEFAULT_LOCALE,
  isLocale,
  localeTag,
  resolveLocale,
  translate,
  type Locale,
  type TFunction,
} from '@/i18n';

const STORAGE_KEY = 'quiz_zh_locale';
type Settings = { locale: Locale };
const SettingsContext = createContext<
  (Settings & { hydrated: boolean; saving: boolean; update(settings: Settings): Promise<void> }) | null
>(null);

function deviceLocale(saved: string | null) {
  if (isLocale(saved)) return saved;
  try {
    return resolveLocale(
      saved,
      getLocales().map(({ languageTag }) => languageTag),
    );
  } catch {
    return DEFAULT_LOCALE;
  }
}

export function SettingsProvider({ children }: PropsWithChildren) {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE);
  const [hydrated, setHydrated] = useState(false);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(STORAGE_KEY)
      .catch(() => null)
      .then((saved) => {
        if (!active) return;
        setLocale(deviceLocale(saved));
        setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web' && hydrated) document.documentElement.lang = localeTag(locale);
  }, [hydrated, locale]);

  async function update({ locale: next }: Settings) {
    if (!hydrated || pending.current || next === locale) return;
    pending.current = true;
    setSaving(true);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, next);
      setLocale(next);
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <SettingsContext.Provider value={{ locale, hydrated, saving, update }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const settings = useContext(SettingsContext);
  if (!settings) throw new Error('useSettings requires SettingsProvider');
  return settings;
}

export function useT() {
  const { locale } = useSettings();
  return useMemo(() => {
    const t: TFunction = (key, params) => translate(locale, key, params);
    return { locale, tag: localeTag(locale), t };
  }, [locale]);
}
