import { useState } from 'react';

import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import { useApiErrorHandler } from '@/hooks/use-api-error';
import { isOutage } from '@/hooks/use-load';
import { createStyles } from '@/theme/tokens';

import { Button } from './button';
import { TextField } from './text-field';
import { Banner, Panel } from './ui';

const DATA_STORE = 'We could not reach the database. Try again.';

/**
 * "Security": current password + new password (8+). Students post to /api/student/profile/password (ST-08),
 * staff to /api/admin/profile/password (AD-12).
 */
export function PasswordCard({ path }: { path: string }) {
  const handle = useApiErrorHandler();
  const [currentPw, setCurrentPw] = useState('');
  const [next, setNext] = useState('');
  const [errors, setErrors] = useState<{ currentPassword?: string; newPassword?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function update() {
    setDone(false);
    if (next.length < 8) {
      setErrors({ newPassword: 'Password must be at least 8 characters' });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await api('POST', path, { currentPassword: currentPw, newPassword: next });
      setCurrentPw('');
      setNext('');
      setDone(true);
    } catch (e) {
      if (isOutage(e)) setErrors({ form: DATA_STORE });
      else if (!handle(e)) {
        const message = e instanceof ApiError ? e.message : DATA_STORE;
        const field = e instanceof ApiError ? e.field : undefined;
        if (field === 'currentPassword') setErrors({ currentPassword: message });
        else if (field === 'newPassword' || (e instanceof ApiError && e.code === 'INVALID_PASSWORD')) setErrors({ newPassword: message });
        else setErrors({ form: message });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Security">
      <TextField
        label="Current password"
        password
        value={currentPw}
        onChangeText={setCurrentPw}
        error={errors.currentPassword}
        autoComplete="current-password"
      />
      <TextField
        label="New password (8+)"
        password
        value={next}
        onChangeText={setNext}
        error={errors.newPassword}
        autoComplete="new-password"
      />
      {!!errors.form && <Banner text={errors.form} />}
      {done && <Banner tone="info" text="Password updated." />}
      <Button label="Update password" onPress={update} busy={busy} style={styles.left} />
    </Panel>
  );
}

const styles = createStyles({
  left: { alignSelf: 'flex-start' },
});
