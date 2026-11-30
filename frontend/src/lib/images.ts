/** AD-03 upload rules, checked before sending (the backend checks the same and reads the type from the bytes). */

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/** The backend's message for a picture it would refuse, or null. Unknown size or type is left to the backend. */
export function imageProblem(size: number | null | undefined, type: string | null | undefined): string | null {
  if (size !== null && size !== undefined && size > MAX_IMAGE_BYTES) return 'Image must be 2 MB or smaller.';
  if (type && !(type.toLowerCase() in TYPES)) return 'Use a JPEG, PNG or WebP image.';
  return null;
}

/** A file name for the upload, from the type ("logo.png"); the backend ignores it. */
export function uploadName(slot: 'logo' | 'cover', type: string | null | undefined): string {
  return `${slot}.${(type && TYPES[type.toLowerCase()]) || 'jpg'}`;
}
