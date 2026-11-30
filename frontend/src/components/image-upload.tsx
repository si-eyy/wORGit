import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { apiUpload } from '@/api/client';
import { ApiError } from '@/api/errors';
import { useApiErrorHandler } from '@/hooks/use-api-error';
import { useScale } from '@/hooks/use-scale';
import { imageProblem, uploadName } from '@/lib/images';
import { colors, space } from '@/theme/tokens';

import { Button } from './button';
import { Txt } from './ui';

const INLINE = ['INVALID_INPUT', 'STORAGE_UNAVAILABLE', 'DATA_STORE', 'SERVICE_ERROR', 'NETWORK', 'INVALID_REQUEST'];

/**
 * "Upload logo" / "Upload cover photo" on AD-03: picks a picture from the device (a file dialog on the web),
 * sends it to the backend, which stores it in Supabase Storage and saves only its URL. Messages stay next to
 * the button; the previous picture stays until the new one is saved.
 */
export function ImageUpload({ orgId, slot, hasImage, onUploaded }: {
  orgId: string;
  slot: 'logo' | 'cover';
  hasImage: boolean;
  onUploaded: (url: string) => void;
}) {
  const s = useScale();
  const handle = useApiErrorHandler();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const noun = slot === 'logo' ? 'logo' : 'cover photo';

  async function pick() {
    setError(null);
    setDone(false);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
      // iOS: hand over JPEG instead of HEIC
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    });
    if (result.canceled || !result.assets?.length) return;
    const asset = result.assets[0];
    const type = asset.mimeType ?? asset.file?.type ?? null;
    const size = asset.fileSize ?? asset.file?.size ?? null;
    const problem = imageProblem(size, type);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    try {
      const name = uploadName(slot, type);
      const part = Platform.OS === 'web'
        ? asset.file ?? (await (await fetch(asset.uri)).blob())
        : { uri: asset.uri, name, type: type ?? 'image/jpeg' };
      const r = await apiUpload<{ slot: string; url: string }>(`/api/admin/organizations/${encodeURIComponent(orgId)}/${slot}`, part, name);
      onUploaded(r.url);
      setDone(true);
    } catch (e) {
      if (e instanceof ApiError && INLINE.includes(e.code)) setError(e.message);
      else if (!handle(e)) setError('We could not reach the database. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: s(space.xs) }}>
      <Button
        size="small"
        variant="outline"
        label={hasImage ? `Change ${noun}` : `Upload ${noun}`}
        onPress={pick}
        busy={busy}
        accessibilityHint="JPEG, PNG or WebP, up to 2 MB"
        style={{ alignSelf: 'flex-start' }}
      />
      {!!error && <Txt v="small" role="alert" color={colors.danger}>{error}</Txt>}
      {done && <Txt v="small" color={colors.primaryDeep}>{slot === 'logo' ? 'Logo saved.' : 'Cover photo saved.'}</Txt>}
    </View>
  );
}
