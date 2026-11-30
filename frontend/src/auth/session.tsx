import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, setClientToken, setUnauthenticatedHandler } from '@/api/client';
import type { LoginResponse, Session } from '@/api/types';

import { parseStoredSession, sessionFrom } from './session-core';
import { sessionStorageAdapter as storage } from './storage';

interface SessionState {
  session: Session | null;
  /** true until the stored session has been read (native secure store is asynchronous). */
  loading: boolean;
  signIn: (userId: string, password: string) => Promise<Session>;
  signOut: () => Promise<void>;
  /** After the avatar or gender is saved: updates the session (sidebar, header) and the stored copy. */
  updateSession: (patch: Partial<Pick<Session, 'avatarId' | 'gender' | 'displayName'>>) => void;
}

const SessionContext = createContext<SessionState | null>(null);

// Web reads its storage synchronously, so the token is in the API client before the first screen renders
// and a page reload neither flashes Log in nor sends a request without the token.
const initialSession = parseStoredSession(storage.readNow());
setClientToken(initialSession?.token ?? null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(initialSession);
  const [loading, setLoading] = useState(initialSession === null);

  const signOut = useCallback(async () => {
    setClientToken(null);
    setSession(null);
    await storage.clear().catch(() => {});
  }, []);

  useEffect(() => {
    setUnauthenticatedHandler(() => void signOut());
  }, [signOut]);

  useEffect(() => {
    if (!loading) {
      return;
    }
    let active = true;
    storage
      .read()
      .then((raw) => {
        const restored = parseStoredSession(raw);
        if (active && restored) {
          setClientToken(restored.token);
          setSession(restored);
        }
      })
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [loading]);

  const signIn = useCallback(async (userId: string, password: string) => {
    const response = await api<LoginResponse>('POST', '/api/auth/login', { userId, password });
    const next = sessionFrom(response);
    setClientToken(next.token);
    await storage.write(JSON.stringify(next)).catch(() => {});
    setSession(next);
    return next;
  }, []);

  const updateSession = useCallback((patch: Partial<Pick<Session, 'avatarId' | 'gender' | 'displayName'>>) => {
    setSession((current) => {
      if (!current) {
        return current;
      }
      const next = { ...current, ...patch };
      storage.write(JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ session, loading, signIn, signOut, updateSession }),
    [session, loading, signIn, signOut, updateSession],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error('useSession must be used inside SessionProvider');
  }
  return value;
}
