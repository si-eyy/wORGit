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

// ------------------------------------------------------------------ notifications (ST-09, AD-13)

/**
 * notifications.type. AVATAR is the one-time "you can choose your avatar" notice; MEMBERSHIP: the System
 * Administrator removed the student from an organization (with the optional reason).
 */
export type NotificationType = 'PEER_CONNECTION' | 'APPLICATION' | 'ACHIEVEMENT' | 'AVATAR' | 'MEMBERSHIP';

/** The optional reason for removing a member (AD-04); OTHER takes a note of up to 150 characters. */
export type RemovalReason = 'INACTIVE' | 'LEFT_UNIVERSITY' | 'ASKED_TO_LEAVE' | 'UNPAID_FEE' | 'OTHER';

export interface NotificationView {
  notificationId: string;
  type: NotificationType;
  message: string;
  /** ISO instant. */
  createdAt: string;
  read: boolean;
}

/** GET /api/student/notifications and /api/admin/notifications: the newest 100. */
export interface NotificationList {
  unread: number;
  items: NotificationView[];
}

// ------------------------------------------------------------------ organizations (ST-02, ST-03)

/** Five categories, which are also the five interests (interest_options). */
export const CATEGORIES = ['Technology', 'Advocacy', 'Academic', 'Communication', 'Design'] as const;

/** The card state: Joined, Approval required + Apply, Join, or a pending application. */
export type CardState = 'JOINED' | 'APPLY' | 'JOIN' | 'PENDING';

export type ApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

/** NONE = no payment record (a free organization). */
export type FeeStatus = 'PAID' | 'UNPAID' | 'NONE';

/** GET /api/student/organizations and /organizations/mine. Logo and cover are left out when not set. */
export interface OrgCard {
  orgId: string;
  name: string;
  category: string;
  logoUrl?: string;
  coverPhotoUrl?: string;
  memberCount: number;
  requiresApproval: boolean;
  state: CardState;
}

/** GET /api/student/applications. dateApplied is YYYY-MM-DD. */
export interface MyApplication {
  applicationId: string;
  orgId: string;
  organizationName: string;
  dateApplied: string;
  status: ApplicationStatus;
}

export interface SocialLink {
  platform: string;
  url: string;
}

export interface OrgEvent {
  eventId: string;
  title: string;
  eventDate: string;
}

/** GET /api/student/organizations/{orgId}. Empty text fields are left out. */
export interface OrgDetail {
  orgId: string;
  name: string;
  category: string;
  logoUrl?: string;
  coverPhotoUrl?: string;
  memberCount: number;
  interests: string[];
  description?: string;
  contactEmail?: string;
  contactPhone?: string;
  socialLinks: SocialLink[];
  requiresApproval: boolean;
  upcomingEvents: OrgEvent[];
  /** feeStatus and roomId only for members. */
  membership: { state: CardState; feeStatus?: FeeStatus; roomId?: string };
}

// ------------------------------------------------------------------ dashboard (ST-01)

/** participationRate is left out when there are no events yet (shown as "-"). */
export interface Stats {
  organizations: number;
  messages: number;
  peers: number;
  score: number;
  participationRate?: number;
}

export interface NextBadge {
  title: string;
  threshold: number;
  attended: number;
  /** "5 of 10 done". */
  progress: string;
}

export interface UpcomingEvent {
  eventId: string;
  title: string;
  orgId: string;
  organizationName: string;
  eventDate: string;
}

/** One day of the weekly chart. points is left out for days after today. */
export interface WeekDay {
  date: string;
  day: string;
  points?: number;
  organizations: number;
  messages: number;
  peers: number;
}

/** GET /api/student/dashboard. nextBadge is left out once every badge is earned. */
export interface StudentDashboard {
  displayName: string;
  stats: Stats;
  unreadNotifications: number;
  updates: NotificationView[];
  nextBadge?: NextBadge;
  upcomingEvents: UpcomingEvent[];
  myOrganizations: { orgId: string; name: string; memberCount: number }[];
  week: WeekDay[];
  weekPoints: number;
}

// ------------------------------------------------------------------ peers (ST-04)

/** roomId (the Direct room) only when connected; avatarId left out = the neutral default. */
export interface PeerCard {
  studentId: string;
  displayName: string;
  sharedInterests: string[];
  sharedCount: number;
  connected: boolean;
  roomId?: string;
  avatarId?: string;
}

/** GET /api/student/peers. visibleInMatching is the viewer's own setting. */
export interface PeerMatches {
  visibleInMatching: boolean;
  matches: PeerCard[];
  connected: PeerCard[];
}

/** POST /api/student/peers/{studentId}/connect. message: "You connected with {name}." */
export interface Connected {
  studentId: string;
  roomId?: string;
  message: string;
}

// ------------------------------------------------------------------ chats (ST-05)

/** PEER rooms are the Direct chats. */
export type RoomType = 'LOBBY' | 'INTEREST' | 'ORGANIZATION' | 'PEER';

/**
 * One row of the chat list (sorted by the backend: LOBBY, INTEREST, ORGANIZATION, PEER, then title). locked:
 * an interest room the student has not picked; lockedMessage is then the locked panel's text.
 */
export interface RoomCard {
  roomId: string;
  type: RoomType;
  title: string;
  interest?: string;
  orgId?: string;
  locked: boolean;
  lockedMessage?: string;
  lastMessage?: { senderName: string; message: string; sentAt: string };
  avatarId?: string;
}

export interface MessageView {
  id: number;
  senderId: string;
  senderName: string;
  /** Plain text, never rendered as HTML. */
  message: string;
  sentAt: string;
  mine: boolean;
  senderAvatarId?: string;
}

/** GET /api/student/chats/{roomId}/messages?before=|after=|limit= (oldest first). */
export interface MessagePage {
  roomId: string;
  type: RoomType;
  title: string;
  hasOlder: boolean;
  messages: MessageView[];
}

// ------------------------------------------------------------------ my profile (ST-08)

/** GET and PUT /api/student/profile. bio, avatarId and gender are left out when empty. */
export interface MyProfile {
  userId: string;
  fullName: string;
  displayName: string;
  email: string;
  bio?: string;
  interests: string[];
  visibleInMatching: boolean;
  allInterests: string[];
  avatarId?: string;
  gender?: Gender;
}

// ------------------------------------------------------------------ engagement report (ST-06) and certificate (ST-07)

export type EventRole = 'ORGANIZER' | 'ATTENDEE';

/** dateEarned is left out while the badge is locked. */
export interface AchievementView {
  title: string;
  threshold: number;
  earned: boolean;
  dateEarned?: string;
}

export interface JoinedEvent {
  eventId: string;
  title: string;
  organizationName: string;
  eventDate: string;
  role: EventRole;
  attended: boolean;
}

/** type: "Participation" or "Appreciation". */
export interface CertificateRow {
  certificateId: string;
  eventTitle: string;
  type: string;
  dateIssued: string;
}

/** GET /api/student/report. */
export interface EngagementReport {
  studentId: string;
  fullName: string;
  stats: Stats;
  achievements: AchievementView[];
  events: JoinedEvent[];
  certificates: CertificateRow[];
}

/** GET /api/student/certificates/{id} and /api/admin/certificates/{id}. roleLine only on Appreciation. */
export interface CertificateView {
  certificateId: string;
  title: string;
  studentName: string;
  text: string;
  roleLine?: string;
  eventTitle: string;
  organizationName: string;
  dateIssued: string;
  type: string;
}

// ------------------------------------------------------------------ staff (AD-01 to AD-07)

export interface OrgRef {
  orgId: string;
  name: string;
}

/** GET /api/admin/dashboard?orgId=. scope ALL: System Administrator (totals, needsAttention). MANAGED: the others. */
export interface AdminDashboard {
  scope: 'ALL' | 'MANAGED';
  totals?: { students: number; organizations: number; messages: number; connections: number };
  needsAttention?: { pendingApplications: number; unpaidFees: number; eventsThisWeek: number };
  organizations?: OrgRef[];
  selectedOrgId?: string;
  tiles?: { members: number; pendingApplications: number; unpaidFees: number; eventsThisWeek: number };
  membersPerOrganization: { orgId: string; name: string; members: number }[];
  readOnly: boolean;
}

/** GET /api/admin/organizations?search=. The can* flags say which buttons this person gets. */
export interface StaffOrgRow {
  orgId: string;
  name: string;
  category: string;
  memberCount: number;
  requiresApproval: boolean;
  membershipFee: number;
  canEditProfile: boolean;
  canEditAllFields: boolean;
  canRemove: boolean;
}

/** GET /api/admin/organizations/{orgId} (the AD-03 form). */
export interface Organization {
  orgId: string;
  name: string;
  category: string;
  description?: string;
  logoUrl?: string;
  coverPhotoUrl?: string;
  contactEmail?: string;
  contactPhone?: string;
  requiresApproval: boolean;
  membershipFee: number;
  interests: string[];
  socialLinks: SocialLink[];
  memberCount: number;
}

/** POST / PUT body of AD-03 (logo and cover are uploaded separately). */
export interface OrgInput {
  name: string;
  category: string;
  description: string;
  requiresApproval: boolean;
  membershipFee: number;
  contactEmail: string;
  contactPhone: string;
  interests: string[];
  socialLinks: SocialLink[];
}

export interface RemovalImpact {
  members: number;
  events: number;
  certificates: number;
  applications: number;
  payments: number;
}

export interface MemberView {
  studentId: string;
  fullName: string;
  joinedOn: string;
  feeStatus: FeeStatus;
}

export interface StaffApplication {
  applicationId: string;
  studentId: string;
  studentName: string;
  orgId: string;
  organizationName: string;
  dateApplied: string;
  status: ApplicationStatus;
}

/** GET /api/admin/applications?status=&orgId=: counts for the tabs and the rows of the chosen status. */
export interface ApplicationList {
  pending: number;
  approved: number;
  rejected: number;
  items: StaffApplication[];
}

export type PaymentStatus = 'PAID' | 'UNPAID';

/** GET /api/admin/payments?orgId=. datePaid left out while unpaid. */
export interface Payment {
  paymentId: string;
  studentId: string;
  studentName: string;
  orgId: string;
  organizationName: string;
  amount: number;
  datePaid?: string;
  status: PaymentStatus;
}

export interface StudentRef {
  studentId: string;
  fullName: string;
  displayName: string;
}

/** GET /api/admin/students/{studentId}/summary (read-only). */
export interface StudentSummary {
  studentId: string;
  fullName: string;
  displayName: string;
  stats: Stats;
  interests: string[];
}

// ------------------------------------------------------------------ staff (AD-08 to AD-12)

/** GET /api/admin/events?orgId=. people = participants, certificates = issued certificates. */
export interface EventListRow {
  eventId: string;
  title: string;
  orgId: string;
  organizationName: string;
  eventDate: string;
  people: number;
  certificates: number;
}

/** POST /api/admin/events (AD-10). description may be empty. */
export interface EventInput {
  orgId: string;
  title: string;
  eventDate: string;
  description: string;
}

/** Certificates tab state of one participant. */
export type CertificateState = 'ISSUED' | 'CAN_GENERATE' | 'NOT_ELIGIBLE';

export interface ParticipantView {
  studentId: string;
  fullName: string;
  role: EventRole;
  attended: boolean;
  certificateState: CertificateState;
  certificateId?: string;
  /** "Appreciation" or "Participation" once issued. */
  certificateType?: string;
}

/**
 * GET /api/admin/events/{eventId} (AD-11); also returned by add / remove participant and Save attendance.
 * addableMembers: members of the organization who are not participants yet. canDelete: until deleteUntil
 * (3 days before the event date).
 */
export interface EventDetail {
  eventId: string;
  title: string;
  orgId: string;
  organizationName: string;
  eventDate: string;
  description?: string;
  participants: ParticipantView[];
  addableMembers: { studentId: string; fullName: string }[];
  canDelete: boolean;
  deleteUntil: string;
}

/** POST /api/admin/events/{eventId}/certificates ("Generate for all attendees"). */
export interface GenerationResult {
  created: CertificateView[];
  alreadyIssued: number;
  notEligible: string[];
}

/** GET /api/admin/profile (AD-12). allOrganizations: the System Administrator (managedOrganizations empty). */
export interface AdminProfile {
  userId: string;
  fullName: string;
  displayName: string;
  email: string;
  role: Role;
  allOrganizations: boolean;
  managedOrganizations: OrgRef[];
  avatarEnabled: boolean;
  avatarId?: string;
  gender?: Gender;
}
