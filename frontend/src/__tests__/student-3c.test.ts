import { longDate, shortDate } from '@/lib/format';
import { canOpen } from '@/nav/items';
import { certificateHref } from '@/nav/routes';

describe('engagement report and certificate (ST-06, ST-07)', () => {
  it('certificate date line as in p22-23', () => {
    expect(longDate('2026-03-14')).toBe('14 March 2026');
    expect(longDate('2026-04-30')).toBe('30 April 2026');
    expect(longDate('bad')).toBe('bad');
  });

  it('report table dates', () => {
    expect(shortDate('2026-03-12')).toBe('12 Mar');
  });

  it('certificate link', () => {
    expect(certificateHref('CERT-0001')).toBe('/certificate/CERT-0001');
  });

  it('the report belongs to the student menu only', () => {
    expect(canOpen('STUDENT', '/report')).toBe(true);
    expect(canOpen('FACULTY_ADVISER', '/report')).toBe(false);
  });
});
