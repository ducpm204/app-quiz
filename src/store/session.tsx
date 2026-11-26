import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';

import { api, ApiError, type Credentials, type User } from '@/services/api';

type Session = {
  user: User | null;
  loading: boolean;
  restoreError: boolean;
  restore(): Promise<void>;
  signIn(input: Credentials): Promise<void>;
  signOut(): Promise<void>;
  refreshProfile(): Promise<void>;
};
const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [restoreError, setRestoreError] = useState(false);
  const operation = useRef(0);

  const loadSession = useCallback(() => {
    const current = ++operation.current;
    return api
      .getToken()
      .then((token) => (token ? api.profile() : null))
      .then((restored) => {
        if (current === operation.current) setUser(restored);
      })
      .catch((error: unknown) => {
        if (current !== operation.current) return;
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) setUser(null);
        else setRestoreError(true);
      })
      .finally(() => {
        if (current === operation.current) setLoading(false);
      });
  }, []);

  useEffect(() => {
    const sessionOperation = operation;
    const unsubscribe = api.onExpired(() => {
      operation.current++;
      setUser(null);
      setLoading(false);
      setRestoreError(false);
    });
    void loadSession();
    return () => {
      unsubscribe();
      sessionOperation.current++;
    };
  }, [loadSession]);

  async function restore() {
    setLoading(true);
    setRestoreError(false);
    await loadSession();
  }

  async function signIn(input: Credentials) {
    const current = ++operation.current;
    const signedIn = await api.login(input);
    if (current === operation.current) setUser(signedIn);
  }

  async function signOut() {
    operation.current++;
    await api.logout();
    setUser(null);
    setRestoreError(false);
  }

  const refreshProfile = useCallback(async () => {
    const current = operation.current;
    const updated = await api.profile();
    if (current === operation.current) setUser(updated);
  }, []);

  return (
    <SessionContext.Provider
      value={{
        user,
        loading,
        restoreError,
        restore,
        signIn,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession requires SessionProvider');
  return session;
}
