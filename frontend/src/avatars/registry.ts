import type { ImageSourcePropType } from 'react-native';

/**
 * The avatar images, by avatar_id. The ids must match db/avatar_catalog.sql in the backend.
 *
 * Your art, framed square (bust touching the bottom edge). To add another: put the transparent PNG in
 * assets/avatars/ named after its id, add one line here, and add the same id to db/avatar_catalog.sql.
 * An id with no line here (or an unknown id) shows a drawn placeholder in its group's colour, so the app keeps
 * working while the art is being made.
 */
export const avatarImages: Record<string, ImageSourcePropType> = {
  'female-00': require('../../assets/avatars/female-00.png'),
  'female-01': require('../../assets/avatars/female-01.png'),
  'female-02': require('../../assets/avatars/female-02.png'),
  'male-00': require('../../assets/avatars/male-00.png'),
  'male-01': require('../../assets/avatars/male-01.png'),
  'male-02': require('../../assets/avatars/male-02.png'),
};

/**
 * The neutral default everyone starts with (users.avatar_id = NULL): your "My Profile" figure. It is the same
 * for everyone on purpose, so nobody's gender shows before they pick an avatar themselves.
 */
export const neutralDefaultImage: ImageSourcePropType | null = require('../../assets/avatars/neutral-default.png');

export type PlaceholderTone = 'female' | 'male' | 'neutral';

/** The drawn placeholder's colour for an id without an image: by its prefix (female-, male-), else neutral. */
export function placeholderTone(avatarId: string | null | undefined): PlaceholderTone {
  if (avatarId?.startsWith('female')) return 'female';
  if (avatarId?.startsWith('male')) return 'male';
  return 'neutral';
}

/** An avatar to show as the example of a group (the first one with an image, else a drawn placeholder). */
export function sampleAvatar(prefix: 'female' | 'male'): string {
  return Object.keys(avatarImages).find((id) => id.startsWith(`${prefix}-`)) ?? `${prefix}-00`;
}
