/** Roles as the backend names them (users.user_type + admins.admin_role). */
export type Role = 'STUDENT' | 'ORGANIZATION_FACILITATOR' | 'FACULTY_ADVISER' | 'SYSTEM_ADMINISTRATOR';

/** users.gender: asked once after the first login; only orders the avatar picker. */
export type Gender = 'MALE' | 'FEMALE' | 'PREFER_NOT_TO_SAY';

export type AvatarGroup = 'MALE' | 'FEMALE' | 'NEUTRAL';

/** POST /api/auth/login. avatarId and gender are left out when empty (neutral default / not answered). */
export interface LoginResponse {
  token: string;
  tokenType: 'Bearer';
  expiresAt: string;
  user: {
    userId: string;
    displayName: string;
    role: Role;
    home: 'ST-01' | 'AD-01';
    avatarEnabled?: boolean;
    avatarId?: string;
    gender?: Gender;
  };
}

export interface Session {
  token: string;
  expiresAt: string;
  userId: string;
  displayName: string;
  role: Role;
  /** false only for the System Administrator (initials instead of an avatar). */
  avatarEnabled: boolean;
  /** null = the neutral default avatar. */
  avatarId: string | null;
  /** null = not answered yet (the app asks once). */
  gender: Gender | null;
}

/** GET /api/student/avatars and /api/admin/avatars, and the answer of both PUTs. */
export interface AvatarCatalog {
  avatarId?: string;
  gender?: Gender;
  avatars: { avatarId: string; group: AvatarGroup; label: string }[];
}

/** GET /api/student/notifications and /api/admin/notifications (only the count is used by the shell). */
export interface NotificationList {
  unread: number;
  items: unknown[];
}
