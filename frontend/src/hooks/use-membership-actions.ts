import { useState } from 'react';

import { api } from '@/api/client';
import { ApiError } from '@/api/errors';

import { useApiErrorHandler } from './use-api-error';
import { isOutage } from './use-load';

const DATA_STORE = 'We could not reach the database. Try again.';

export type MembershipAction = 'join' | 'apply' | 'leave';

/**
 * Join, Apply and Leave for ST-02 and ST-03. Rule errors (already a member, already pending, approval needed)
 * and outages come back as a banner message; access and sign-in problems go to the SYS screens.
 */
export function useMembershipActions(onDone: () => void) {
  const handle = useApiErrorHandler();
  const [busy, setBusy] = useState<{ orgId: string; action: MembershipAction } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function run(orgId: string, orgName: string, action: MembershipAction): Promise<boolean> {
    setError(null);
    setNotice(null);
    setBusy({ orgId, action });
    try {
      if (action === 'leave') {
        await api('DELETE', `/api/student/organizations/${orgId}/membership`);
      } else {
        await api('POST', `/api/student/organizations/${orgId}/${action}`);
      }
      setNotice(
        action === 'join' ? `You joined ${orgName}.`
          : action === 'apply' ? `Application to ${orgName} sent. You'll get a notification when it is decided.`
            : `You left ${orgName}.`,
      );
      onDone();
      return true;
    } catch (e) {
      if (isOutage(e)) {
        setError(DATA_STORE);
      } else if (!handle(e)) {
        setError(e instanceof ApiError ? e.message : DATA_STORE);
        onDone(); // the card may be out of date (joined elsewhere, decided meanwhile)
      }
      return false;
    } finally {
      setBusy(null);
    }
  }

  return {
    run,
    busy,
    error,
    notice,
    clear: () => {
      setError(null);
      setNotice(null);
    },
  };
}
