import { isIsoDate, parseAmount, peso, staffCan, staffSubtitle, todayManila } from '@/lib/staff';
import { canOpen } from '@/nav/items';
import { orgEditHref, orgMembersHref, orgNewHref } from '@/nav/routes';

describe('staff roles on the 4A screens (spec section 3)', () => {
  it('System Administrator: everything', () => {
    const c = staffCan('SYSTEM_ADMINISTRATOR');
    expect([c.createOrganization, c.removeOrganization, c.manageAllFields, c.editProfile, c.review, c.recordPayments, c.removeMember, c.studentSummaryPage]).toEqual(Array(8).fill(true));
    expect(c.viewOnly).toBe(false);
  });

  it('Facilitator: profile content, review, payments; no add, remove or summary page', () => {
    const c = staffCan('ORGANIZATION_FACILITATOR');
    expect([c.editProfile, c.review, c.recordPayments, c.events]).toEqual([true, true, true, true]);
    expect([c.createOrganization, c.removeOrganization, c.manageAllFields, c.removeMember, c.studentSummaryPage, c.viewOnly]).toEqual(Array(6).fill(false));
  });

  it('Adviser: view only, with the summary page', () => {
    const c = staffCan('FACULTY_ADVISER');
    expect(c.viewOnly).toBe(true);
    expect(c.studentSummaryPage).toBe(true);
    expect([c.editProfile, c.review, c.recordPayments, c.removeMember, c.events]).toEqual(Array(5).fill(false));
  });

  it('page subtitles from the wireframes', () => {
    expect(staffSubtitle('organizations', 'SYSTEM_ADMINISTRATOR')).toBe('Manage listings.');
    expect(staffSubtitle('organizations', 'ORGANIZATION_FACILITATOR')).toBe('Edit your own listings. No add or remove.');
    expect(staffSubtitle('organizations', 'FACULTY_ADVISER')).toBe('Read-only for advisers.');
    expect(staffSubtitle('applications', 'FACULTY_ADVISER')).toBe('No approve or reject buttons.');
    expect(staffSubtitle('payments', 'FACULTY_ADVISER')).toBe('Read-only. No record form.');
    expect(staffSubtitle('payments', 'ORGANIZATION_FACILITATOR')).toBe('Records only. No online payment.');
    expect(staffSubtitle('summary', 'FACULTY_ADVISER')).toBe('Students in your organizations.');
  });

  it('the sub-pages belong to the right menus', () => {
    expect(canOpen('ORGANIZATION_FACILITATOR', String(orgMembersHref('dg')))).toBe(true);
    expect(canOpen('FACULTY_ADVISER', String(orgEditHref('dg')))).toBe(true); // the page itself then sends advisers to SYS-01
    expect(canOpen('ORGANIZATION_FACILITATOR', '/admin/student-summary')).toBe(false);
    expect(String(orgNewHref)).toBe('/admin/organizations/new');
  });
});

describe('amounts and dates (AD-02, AD-07)', () => {
  it('peso', () => {
    expect(peso(100)).toBe('100.00');
    expect(peso(1500.5)).toBe('1,500.50');
    expect(peso(0, true)).toBe('-');
    expect(peso(undefined)).toBe('-');
  });

  it('parseAmount', () => {
    expect(parseAmount('100')).toBe(100);
    expect(parseAmount('1,500.50')).toBe(1500.5);
    expect(parseAmount('12.345')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
    expect(parseAmount('-5')).toBeNull();
  });

  it('isIsoDate', () => {
    expect(isIsoDate('2026-10-30')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('30/10/2026')).toBe(false);
  });

  it('today in Manila', () => {
    expect(todayManila(new Date('2026-11-30T17:00:00Z'))).toBe('2026-12-01');
    expect(todayManila(new Date('2026-11-30T15:00:00Z'))).toBe('2026-11-30');
  });
});
