import type { WeekDay } from '@/api/types';

/** Helpers of the ST-01 weekly chart (kept apart from the component so they are unit tested). */

export const FULL_DAY: Record<string, string> = {
  Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday',
};

/** What a day's points are made of, in words. */
export function dayBreakdown(d: WeekDay): string {
  const part = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  return [
    part(d.organizations, 'organization joined', 'organizations joined'),
    part(d.messages, 'message', 'messages'),
    part(d.peers, 'peer connected', 'peers connected'),
  ].join(' · ');
}

/** The last day that has points (today): the chart opens on it. */
export function todayIndex(week: WeekDay[]): number {
  let last = 0;
  week.forEach((d, i) => {
    if (d.points !== undefined && d.points !== null) last = i;
  });
  return last;
}

