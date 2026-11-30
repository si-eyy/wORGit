import type { Role } from '@/api/types';

/**
 * What each staff role may do on the 4A screens (spec section 3; the backend's Permissions matrix decides and
 * this only hides the buttons it would refuse). Facilitators and Advisers are limited to their organizations.
 */
export function staffCan(role: Role) {
  const admin = role === 'SYSTEM_ADMINISTRATOR';
  const facilitator = role === 'ORGANIZATION_FACILITATOR';
  return {
    /** Add organization, Remove, and name / category / approval / fee in AD-03. */
    manageAllFields: admin,
    removeOrganization: admin,
    createOrganization: admin,
    /** Profile content of AD-03 (logo, cover, description, interests, contact, social links). */
    editProfile: admin || facilitator,
    /** Approve / Reject (AD-06) and the record form and Mark paid (AD-07). */
    review: admin || facilitator,
    recordPayments: admin || facilitator,
    /** Remove a member (AD-04): System Administrator only until the spec says otherwise. */
    removeMember: admin,
    /** The AD-05 page (Facilitators get Summary buttons instead). */
    studentSummaryPage: admin || role === 'FACULTY_ADVISER',
    events: admin || facilitator,
    viewOnly: role === 'FACULTY_ADVISER',
  };
}

/** The line under each AD title, per role, from the wireframes (p26-p44). */
export function staffSubtitle(page: 'organizations' | 'applications' | 'payments' | 'summary', role: Role): string {
  const adviser = role === 'FACULTY_ADVISER';
  switch (page) {
    case 'organizations':
      return role === 'SYSTEM_ADMINISTRATOR' ? 'Manage listings.'
        : adviser ? 'Read-only for advisers.' : 'Edit your own listings. No add or remove.';
    case 'applications':
      return adviser ? 'No approve or reject buttons.' : 'Review join requests.';
    case 'payments':
      return adviser ? 'Read-only. No record form.' : 'Records only. No online payment.';
    case 'summary':
      return adviser ? 'Students in your organizations.' : 'Read-only.';
  }
}

/** PHP amounts: 100 -> "100.00", 1500.5 -> "1,500.50"; 0 -> "-" when dashForZero (the Fee column). */
export function peso(amount: number | null | undefined, dashForZero = false): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '-';
  if (dashForZero && amount === 0) return '-';
  return amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** "1500", "1,500.50", "100.0" -> a number with at most 2 decimals; null when it is not an amount. */
export function parseAmount(text: string): number | null {
  const clean = text.replace(/,/g, '').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  return Number(clean);
}

/** YYYY-MM-DD that is a real date. */
export function isIsoDate(text: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3]);
}

/** Today in Manila as YYYY-MM-DD (the record form's default date). */
export function todayManila(now: Date = new Date()): string {
  return new Date(now.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}
