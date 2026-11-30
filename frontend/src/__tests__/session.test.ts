import { homeFor, initials, needsGender, parseStoredSession, sessionFrom } from '@/auth/session-core';

const login = {
  token: 't', tokenType: 'Bearer' as const, expiresAt: '2026-11-28T16:00:00Z',
  user: { userId: '23-10457', displayName: 'Alex Rivera', role: 'STUDENT' as const, home: 'ST-01' as const },
};

describe('session', () => {
  it('home after login: ST-01 for students, AD-01 for staff', () => {
    expect(homeFor('STUDENT')).toBe('/dashboard');
    expect(homeFor('FACULTY_ADVISER')).toBe('/admin/dashboard');
    expect(homeFor('SYSTEM_ADMINISTRATOR')).toBe('/admin/dashboard');
  });

  it('a stored session is used until it expires', () => {
    const raw = JSON.stringify(sessionFrom(login));
    expect(parseStoredSession(raw, new Date('2026-11-28T15:59:00Z'))?.userId).toBe('23-10457');
    expect(parseStoredSession(raw, new Date('2026-11-28T16:00:00Z'))).toBeNull();
  });

  it('broken or incomplete storage is ignored', () => {
    expect(parseStoredSession(null)).toBeNull();
    expect(parseStoredSession('not json')).toBeNull();
    expect(parseStoredSession(JSON.stringify({ token: 't' }))).toBeNull();
  });

  it('avatar initials', () => {
    expect(initials('Alex Rivera')).toBe('AR');
    expect(initials('Mika')).toBe('MI');
    expect(initials('Sam P.')).toBe('SP');
    expect(initials('  ')).toBe('?');
  });

  it('avatar and gender come from the login answer', () => {
    const s = sessionFrom({ ...login, user: { ...login.user, avatarEnabled: true, avatarId: 'female-01', gender: 'FEMALE' } });
    expect(s.avatarId).toBe('female-01');
    expect(s.gender).toBe('FEMALE');
    expect(needsGender(s)).toBe(false);
    const fresh = sessionFrom({ ...login, user: { ...login.user, avatarEnabled: true } });
    expect(fresh.avatarId).toBeNull();
    expect(needsGender(fresh)).toBe(true);
  });

  it('the System Administrator has no avatar and is never asked', () => {
    const admin = sessionFrom({ ...login, user: { ...login.user, role: 'SYSTEM_ADMINISTRATOR', home: 'AD-01', avatarEnabled: false } });
    expect(admin.avatarEnabled).toBe(false);
    expect(needsGender(admin)).toBe(false);
  });

  it('a session stored before avatars existed still works', () => {
    const old = JSON.stringify({ token: 't', expiresAt: '2026-11-28T16:00:00Z', userId: 'ADM-001', displayName: 'Frenzy', role: 'ORGANIZATION_FACILITATOR' });
    const s = parseStoredSession(old, new Date('2026-11-28T15:00:00Z'));
    expect(s?.avatarEnabled).toBe(true);
    expect(s?.avatarId).toBeNull();
    expect(s?.gender).toBeNull();
    expect(needsGender(s)).toBe(true);
  });
});
