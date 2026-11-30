import { useCallback, useEffect, useState } from 'react';

import { api } from '@/api/client';
import { ApiError } from '@/api/errors';

import { useApiErrorHandler } from './use-api-error';

/** The database or the server could not be reached (shown inline where the spec has an error state). */
export function isOutage(error: unknown): boolean {
  return !(error instanceof ApiError) || ['DATA_STORE', 'SERVICE_ERROR', 'NETWORK'].includes(error.code);
}

/**
 * GETs `path` and keeps the result. While a reload runs the previous data stays on screen (no flicker after
 * Join or Mark as read). Errors go to the SYS screens, except outages when `inline` is set: those come back as
 * `error` so the screen can show its own error state with Try again. path null = do not load yet.
 */
export function useLoad<T>(path: string | null, { inline = false }: { inline?: boolean } = {}) {
  const handle = useApiErrorHandler();
  const [version, setVersion] = useState(0);
  const key = path === null ? null : `${path}#${version}`;
  const [result, setResult] = useState<{ key: string; data?: T; error?: unknown } | null>(null);

  useEffect(() => {
    if (path === null || key === null) {
      return;
    }
    let active = true;
    api<T>('GET', path)
      .then((data) => active && setResult({ key, data }))
      .catch((error: unknown) => {
        if (!active) return;
        if (inline && isOutage(error)) {
          setResult({ key, error });
          return;
        }
        if (!handle(error)) {
          setResult({ key, error });
        }
      });
    return () => {
      active = false;
    };
  }, [path, key, inline, handle]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const current = result && result.key === key ? result : null;
  return {
    /** The latest data (also while a reload is running). */
    data: result?.data,
    /** Set when the latest load failed. */
    error: current?.error,
    /** True until the first answer for the current path arrives. */
    loading: current === null,
    reload,
  };
}
