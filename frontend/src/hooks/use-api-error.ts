import { router, usePathname } from 'expo-router';
import { useCallback } from 'react';

import { destinationFor } from '@/api/errors';

/**
 * For page loads: sends the user to the matching SYS screen (or back to Log in). Returns false when the
 * error belongs inline on the form (validation, duplicates, not eligible), so the caller shows it there.
 */
export function useApiErrorHandler() {
  const pathname = usePathname();
  return useCallback(
    (error: unknown): boolean => {
      const to = destinationFor(error);
      if (!to) {
        return false;
      }
      switch (to.kind) {
        case 'login':
          router.replace('/login');
          break;
        case 'access-denied':
          router.replace({ pathname: '/access-denied', params: { message: to.message, kind: to.room ? 'room' : undefined } });
          break;
        case 'invalid-request':
          router.replace('/invalid-request');
          break;
        case 'not-found':
          router.replace('/page-not-found');
          break;
        case 'service-error':
          router.replace({ pathname: '/service-error', params: { retry: pathname } });
          break;
      }
      return true;
    },
    [pathname],
  );
}
