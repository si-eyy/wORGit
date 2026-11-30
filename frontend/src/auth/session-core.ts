import type { LoginResponse, Role, Session } from '@/api/types';

/** Pure helpers of the session (kept free of React and native modules so they are easy to test). */

export function sessionFrom(response: LoginResponse): Session {
  return {
    token: response.token,
    expiresAt: response.expiresAt,
    userId: response.user.userId,
    displayName: response.user.displayName,
    role: response.user.role,
    // an older backend sends no avatar fields: staff other than the System Administrator still get avatars
    avatarEnabled: response.user.avatarEnabled ?? response.user.role !== 'SYSTEM_ADMINISTRATOR',
    avatarId: response.user.avatarId ?? null,
    gender: response.user.gender ?? null,
  };
}

/** Whether to ask the gender question now (once per sign-in until answered; "Later" waits for the next one). */
export function needsGender(session: Session | null): boolean {
  return !!session && session.avatarEnabled && session.gender === null;
}

/** A stored session is used only if it parses and has not expired (tokens last 8 h, no refresh). */
export function parseStoredSession(raw: string | null, now: Date = new Date()): Session | null {
  if (!raw) {
    return null;
  }
  try {
    const s = JSON.parse(raw) as Partial<Session>;
    if (!s.token || !s.expiresAt || !s.userId || !s.role || !s.displayName) {
      return null;
    }
    if (!(new Date(s.expiresAt).getTime() > now.getTime())) {
      return null;
    }
    // sessions stored before avatars existed: fill the new fields
    return {
      ...(s as Session),
      avatarEnabled: s.avatarEnabled ?? s.role !== 'SYSTEM_ADMINISTRATOR',
      avatarId: s.avatarId ?? null,
      gender: s.gender ?? null,
    };
  } catch {
    return null;
  }
}

export const isStaff = (role: Role | undefined) => !!role && role !== 'STUDENT';

/** After login: ST-01 for students, AD-01 (in the role's variant) for staff. */
export function homeFor(role: Role): '/dashboard' | '/admin/dashboard' {
  return role === 'STUDENT' ? '/dashboard' : '/admin/dashboard';
}

/** "Alex Rivera" -> "AR", "Mika" -> "MI", "Sam P." -> "SP". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return '?';
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return (words[0][0] + words[1][0]).toUpperCase();
}

export const roleLabel: Record<Role, string> = {
  STUDENT: 'Student',
  SYSTEM_ADMINISTRATOR: 'System Admin',
  ORGANIZATION_FACILITATOR: 'Facilitator',
  FACULTY_ADVISER: 'Adviser',
};
