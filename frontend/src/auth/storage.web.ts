/**
 * Web: expo-secure-store does not support web, so the session is kept in sessionStorage (ASSUMED): it is
 * cleared when the tab closes and is not shared with other tabs.
 */
const KEY = 'worgit.session';

function store(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export const sessionStorageAdapter = {
  readNow(): string | null {
    return store()?.getItem(KEY) ?? null;
  },
  async read(): Promise<string | null> {
    return store()?.getItem(KEY) ?? null;
  },
  async write(value: string): Promise<void> {
    store()?.setItem(KEY, value);
  },
  async clear(): Promise<void> {
    store()?.removeItem(KEY);
  },
};
