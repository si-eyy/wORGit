/** Display helpers shared by the student screens. Pure functions, so they are unit tested. */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-10-03" -> "03 Oct" (the wireframes' date style). Anything unparseable is returned as it is. */
export function shortDate(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!m) return isoDate;
  return `${m[3]} ${MONTHS[Number(m[2]) - 1] ?? ''}`.trim();
}

const LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December'];

/** "2026-03-14" -> "14 March 2026" (the certificate's date line). */
export function longDate(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!m) return isoDate;
  return `${Number(m[3])} ${LONG_MONTHS[Number(m[2]) - 1] ?? ''} ${m[1]}`;
}

/** "2026-03-12" -> { day: "12", month: "Mar" } for the date tiles of Upcoming events. */
export function dateParts(isoDate: string): { day: string; month: string } {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!m) return { day: '', month: '' };
  return { day: String(Number(m[3])), month: MONTHS[Number(m[2]) - 1] ?? '' };
}

/**
 * "2 min ago", "1 h ago", "yesterday", then "03 Oct" (as in the ST-09 wireframe). Days are counted in
 * Manila time (UTC+8, no daylight saving), the app's time zone.
 */
export function relativeTime(isoInstant: string, now: Date = new Date()): string {
  const then = new Date(isoInstant);
  if (Number.isNaN(then.getTime())) return '';
  const seconds = Math.max(0, Math.round((now.getTime() - then.getTime()) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  const dayDiff = manilaDay(now) - manilaDay(then);
  if (dayDiff === 0) return `${hours} h ago`;
  if (dayDiff === 1) return 'yesterday';
  const local = new Date(then.getTime() + MANILA_OFFSET_MS);
  return shortDate(local.toISOString().slice(0, 10));
}

const MANILA_OFFSET_MS = 8 * 3600 * 1000;

function manilaDay(d: Date): number {
  return Math.floor((d.getTime() + MANILA_OFFSET_MS) / 86_400_000);
}

/** "Developers Guild" -> "DG", "Green" -> "GR": the tile shown when there is no logo or cover photo. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/** "1 member" / "42 members". */
export function members(count: number): string {
  return `${count} ${count === 1 ? 'member' : 'members'}`;
}

/** Stable pastel pick for an organization without art, so a card keeps its colour between visits. */
export function pickIndex(key: string, count: number): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % count;
}
