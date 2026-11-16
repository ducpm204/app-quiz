export const COMPANION_NAMES = { ming: 'Ming', lan: 'Lan' } as const;
export type CompanionId = keyof typeof COMPANION_NAMES;

type PreferenceStorage = {
  get(): Promise<string | null>;
  set(value: string): Promise<void>;
};

export function createCompanionPreference(storage: PreferenceStorage) {
  return {
    async read(): Promise<CompanionId | null> {
      const value = await storage.get();
      return value === 'ming' || value === 'lan' ? value : null;
    },
    async save(value: CompanionId): Promise<CompanionId> {
      if (value !== 'ming' && value !== 'lan') throw new Error('Unknown companion');
      await storage.set(value);
      return value;
    },
  };
}
