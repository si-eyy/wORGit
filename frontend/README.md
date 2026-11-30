# wORGit app (every screen of the spec: shell, redesign, avatars, student and staff screens, final pass)

Expo SDK 58 (React Native 0.88, Expo Router, TypeScript): one codebase for Android, iOS and web.
It talks to the Spring Boot backend in `worgit-backend` (slices 1A to 1D).

## Run it
1. Node.js 20 or newer. In this folder: `npm install`.
2. Start the backend (`scripts\start-server.ps1` in worgit-backend).
3. Optional: copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL`.
   Defaults: web and iOS simulator `http://localhost:8080`, Android emulator `http://10.0.2.2:8080`.
   A real phone on your Wi-Fi needs your computer's LAN address, e.g. `http://192.168.1.20:8080`.
4. `npx expo start`, then press `w` for the browser (port 8081, which the backend's CORS already allows),
   or scan the QR code with Expo Go.

Checks: `npm run typecheck`, `npm run lint`, `npm test`.

## What slice 2 contains
- **Design tokens** (`src/theme/tokens.ts`): the spec's colors, radii, breakpoints (phone < 640, tablet 640-1023,
  desktop >= 1024), 44 px touch targets, 16 px inputs, 24 px line icons (lucide, stroke 1.8, round caps).
- **Shell** (`src/components/app-shell.tsx`):
  - desktop/tablet: floating red sidebar (28 px radius, 16 px margin, 240 px expanded / 92 px minimized,
    navy active item, Minimize/Expand behind a divider, names on hover and the count badge on the bell when
    minimized); tablet starts minimized, desktop expanded; bell (with unread count) and avatar at the top right;
  - phone: red top bar (logo, 44 px bell with a white count badge, navy when on Notifications, avatar) and a
    floating red bottom bar (first four items + expand); expanded it shows every item with labels over a
    dimmed screen ("Collapse menu", or tap the dimmed area).
  - Menus per role exactly as spec section 3 (role label above the staff menu).
- **Screens**: PUB-01 Landing (one "Log in" call to action, no registration), PUB-02 Log in (inline "ID or
  password is incorrect", too-many-attempts, and the p55 database banner; Show/Hide; Forgot password? only),
  PUB-04 Forgot password, SYS-01 Access denied (room variant p8 and a generic variant), SYS-02, SYS-03
  (Try again reopens the same screen), SYS-04 (also for unknown addresses).
- **Every menu item opens a placeholder** that names the screen and the slice that builds it (3A to 4B).
- **API client** (`src/api/client.ts`): bearer token, the backend's error shape as `ApiError {status, code,
  message, field}`, `NETWORK` when the server cannot be reached; a 401 `UNAUTHENTICATED` signs out.
  `useApiErrorHandler()` sends page-load errors to the SYS screens (README table of the backend) and leaves
  form errors inline.
- **Session**: token in expo-secure-store on phones; sessionStorage on web. Expired tokens (8 h) are dropped.
- **Route guards** (`src/app/_layout.tsx`, `src/app/admin/_layout.tsx`): signed out -> Log in; another role's
  area, or a staff page outside the role's menu (e.g. Events for an Adviser) -> SYS-01. The backend still
  checks every request.

## Structure
```
src/app/              routes (Expo Router): index, login, forgot-password, SYS pages, (student)/*, admin/*
src/components/       shell, screen header, buttons, inputs, cards, SYS page, icons, logo, avatar
src/api/              fetch client, error codes and their screens, response types
src/auth/             session provider, secure storage (native) / sessionStorage (web), pure helpers
src/nav/items.ts      the menu of each role
src/theme/tokens.ts   design tokens
src/__tests__/        unit tests (menus per role, error routing, session, API client)
```

## ASSUMED in slice 2 (list them in the final summary)
- Web keeps the session in sessionStorage (expo-secure-store has no web support): closing the tab logs out.
- Font: the platform's system sans (the spec leaves the font open). Replaced on 29 Nov by Nunito (your choice).
- Generic SYS-01 wording "You can't open this page" + the server's message + Go home (the PDF only shows the room
  variant). The room variant (Browse organizations / Back to Chat) is used for students on ROOM_ACCESS.
- Login banner for an unreachable database uses the p55 text; an unreachable server shows the same banner.
- The landing page's sample cards (Developers Guild, Mika S., 411) are illustrations, as in the wireframe.
- The sidebar keeps your Minimize/Expand choice until the window crosses a breakpoint.
- Admin phone navigation: the first four items of the role's menu in the bottom bar (spec default).
- The unread count refreshes on every page change (no push).

## Website redesign of the public pages (ASSUMED, requested after slice 2)
- Landing, Log in, Forgot password and the SYS pages use a website frame: sticky header (shadow once you
  scroll; links fold into a menu button under 880 px), full-width sections in one 1200 px container
  (`src/components/container.tsx`), and a footer (`src/components/site.tsx`).
- Landing adds sections beyond the p4 wireframe: How it works, Who it's for (tabs), FAQ (accordion) and a
  closing call to action. Every call to action is still "Log in" (no registration).
- Log in shows a brand panel beside the form from 900 px wide.
- Drop shadows (`shadow` tokens in `src/theme/tokens.ts`) on every card; website cards lift on hover.
- Motion (`src/components/motion.tsx`): fade and slide on entry, reveal on scroll, count-up score and
  progress bars. All of it is skipped when the system asks for reduced motion.
- Signed-in pages fade in; their cards have shadows.

## Lavender redesign and avatars (your decisions of 29 Nov)
- Palette: pastel lavender (`src/theme/tokens.ts`) replaces the spec's red and navy everywhere, splash and
  icon background included. Every text colour is checked for WCAG AA contrast (the numbers are in the file).
  Errors use their own `danger` red so they stay easy to spot.
- Font: Nunito (`@expo-google-fonts/nunito`, five weights) loaded before the splash screen hides. Styles are made
  with `createStyles` (StyleSheet.create plus the right Nunito file for each weight); inline text uses `font()`.
- "Clay" depth: cards, the sidebar, the bell and the bottom bar have an inner highlight plus a soft lavender
  shadow (`shadow.clay`). Inputs glow lavender when focused.
- Light sidebar with an avatar card (avatar, name, role) at the top; the active item is a lavender pill. Phone:
  light top bar, white floating bottom bar, and the avatar card at the top of the expanded menu. Tapping any
  avatar opens My Profile.
- Avatars (`src/components/avatar.tsx`): students, facilitators and advisers. Everyone starts with the neutral
  default; the System Administrator keeps an initials circle. Shown in the sidebar, the header, the phone
  menu and My Profile now; peer cards and chat use the same component when those screens are built (the API
  already sends `avatarId` / `senderAvatarId`).
- My Profile (students and staff) has the "Your avatar" picker now: Default plus every avatar, the group
  matching the gender answer first; the rest of each profile screen comes in its slice.
- After logging in, students, facilitators and advisers are asked their gender once (Female, Male, Prefer not
  to say, or Later, which asks again at the next login). It only orders the picker.
- Your art is in: `assets/avatars` (Default Female, Female 1, Female 2 = female-00 to 02; Default Male, Male 1,
  Male 2 = male-00 to 02; the neutral default is your "My Profile" figure) and `assets/icons` (17 clay icons,
  cropped square and resized to 192 px). The originals stay in "wORGit - avatar and icons". To add an avatar:
  its PNG in `assets/avatars/<id>.png`, one line in `src/avatars/registry.ts`, one row in the backend's
  `db/avatar_catalog.sql`.
- 3D icons in the sidebar, phone menu, bottom bar, header bell, landing cards and login panel. Dashboard has no
  3D icon in the set, so it uses a lavender clay tile with a line icon until you add one.
- Background: warm cream (#FDF5EE) with pastel lavender, pink, mint and cream containers, as in your reference.
  The neutral default is the same for everyone (no gendered default), so nobody's gender shows to others unless
  they pick an avatar.
- ASSUMED: "Later" on the gender question; Logout moved below the divider next to Minimize; the phone menu may
  now use up to 75% of the screen height (it holds the avatar card too).

## Slice 3A: Dashboard, Organizations, Organization detail, Notifications
No backend change: these screens use the endpoints of slices 1B to 1D as they are.

| Screen | File | Endpoints |
|---|---|---|
| ST-01 Dashboard | `app/(student)/dashboard.tsx` | `GET /api/student/dashboard`, `POST .../notifications/{id}/read` |
| ST-02 Organizations | `app/(student)/organizations.tsx` | `GET /organizations?search=&category=`, `/organizations/mine`, `/applications`, `POST .../join`, `.../apply` |
| ST-03 Organization detail | `app/(student)/organizations/[orgId].tsx` | `GET /organizations/{id}`, `POST .../join`, `.../apply`, `DELETE .../membership` |
| ST-09 Notifications | `app/(student)/notifications.tsx` | `GET /api/student/notifications`, `POST .../{id}/read` |
| AD-13 Notifications | `app/admin/notifications.tsx` | `GET /api/admin/notifications`, `POST .../{id}/read` |

- **ST-01**: engagement score with the participation rate as a ring ("-" with no events), Organizations joined,
  Peers connected, Messages sent; **Your week**: engagement points per day, Monday to Sunday (one colour, one
  baseline, bars capped at 24 px; hover, focus or tap shows a day's points and what they came from; days after
  today have no bar); Updates (latest 3, unread dot, next badge progress, View all); Quick actions; Upcoming
  events; My organizations. A database outage shows "Statistics are unavailable. Try again." with Try again.
- **ST-02**: tabs Browse / My organizations / My applications (the tab is in the address, `?tab=applications`,
  so a notification can open it); search (waits 300 ms after typing); category chips; cards with the cover
  photo or an initials tile and their state (Joined | Approval required + Apply | Join | Pending); "My
  application" rows for pending applications; the applications table becomes stacked cards on phone.
  Already a member / already pending / approval needed come back from the backend and show in a banner.
- **ST-03**: cover, overlapping logo, interest chips, About, Contact and links (mail, phone and social buttons
  open the app or browser), Upcoming events, Your membership (Member, fee Paid / Unpaid / No fee, Open
  organization room, Leave organization). Leave asks first.
- **ST-09 / AD-13**: All / Unread (n), Mark all as read (markRead per item, spec section 6), tap marks read and
  opens: peer connected -> Peer Matching, Connected tab; application -> My applications (student) or
  Applications (staff); achievement -> My Engagement Report; avatar notice -> My Profile. The bell and the
  sidebar badge update right away. A database outage shows the error banner with Try again.
- Shared pieces: `components/ui.tsx` (text sizes, pills, chips, panels, empty state, banner, confirm dialog),
  `hooks/use-load.ts`, `hooks/use-membership-actions.ts`, `lib/format.ts`, `lib/week.ts`,
  `nav/notification-target.ts`.
- Status pills follow spec section 11 in the lavender palette: Paid / Approved / Joined mint, Unpaid / Rejected
  pink, Pending outlined.

### ASSUMED in slice 3A
- Confirmation banners after an action: "You joined {org}.", "Application to {org} sent. You'll get a
  notification when it is decided.", "You left {org}."
- Leave confirmation text: "Your messages, payments, event participation and certificates are kept. You can
  join again later." (consequences from spec section 11).
- Texts not in the wireframes: "No organizations yet." (no filters), "You haven't applied to any organization
  yet.", "No upcoming events.", "No description yet.", "No contact details yet.", "No unread notifications.",
  "Submitted, waiting for the facilitator" (the wireframe's "officer" renamed), the non-member card on ST-03
  ("Join this organization": Join, Apply or Pending, spec section 5 says it is not wireframed), "No fee" for a
  free organization's fee status.
- The hint line under each notification ("Now in your Peers", "Open My applications", "See it in your
  Engagement Report", "Choose one in My Profile", staff "Open Applications").
- Relative times: "just now", "2 min ago", "1 h ago", "yesterday", then "03 Oct" (Manila days).
- AD-13 (planned for 4B) is built now because it is the same screen with the staff endpoints.
- Open organization room goes to `/chats?room={roomId}` (built in 3B).

## Slice 3B: Peer Matching, Chats, My Profile
No backend change: these screens use the slice 1C endpoints as they are.

| Screen | File | Endpoints |
|---|---|---|
| ST-04 Peer Matching | `app/(student)/peers.tsx` | `GET /api/student/peers`, `POST /peers/{studentId}/connect` |
| ST-05 Chats | `app/(student)/chats.tsx`, `components/chat-list.tsx`, `components/chat-room.tsx` | `GET /chats`, `GET /chats/{roomId}/messages?before=&after=`, `POST /chats/{roomId}/messages` |
| ST-08 My Profile | `app/(student)/profile.tsx` | `GET` and `PUT /profile`, `POST /profile/password`, the avatar endpoints |

- **ST-04**: Matches (n) / Connected (n) (`?tab=connected`, so the peer notification opens it), avatar, name,
  "n shared", the shared interests, Connect (instant) or Message + Connected. Connecting shows "You connected
  with {name}." and the bell goes up by one (the initiator's notification). "You are already connected with
  {name}." shows in the banner. When you are hidden from matching, a note says so.
- **ST-05**: search, All / Direct / Rooms, sections LOBBY, INTEREST ROOMS, MY ORGANIZATIONS, DIRECT; previews
  "Sender: text" with the time; locked interest rooms show "Join this interest to access" and open the locked
  panel with Edit interests (to My Profile, Interests; journey 4 ST-05 -> ST-08 -> ST-05). The open room is in
  the address (`?room=`): Peer Matching's Message, ST-03's Open organization room and the dashboard's Open the
  Lobby (`?room=lobby`) open it directly. Messages are plain text (never HTML), yours on the right; new ones
  arrive by polling every 4 s (`after=`), older ones with "Load older messages" (`before=`). Composer: counter
  0/300, Enter or the button sends, "Message cannot be empty." / "Max 300 characters (312/300)." checked
  before sending and shown from the backend too. Two panes on tablet and desktop; on phone the list, or one
  room with a back arrow. A room that is not in your list opens SYS-01 (room variant).
- **ST-08**: pills Profile / Interests and visibility / Security: on tablet and desktop all three show and the
  pills scroll to them; on phone one shows at a time (spec section 0). `?section=interests` opens Interests.
  Profile: your avatar, name, Student ID and email (read-only), Display name (1-30) and Bio (max 150) with
  counters. Interests: the five chips, "Show me in Peer Matching", Save. Security: current and new password.
  Every rule message from spec section 8 shows next to its field. Saving the display name updates the
  sidebar at once. `PUT /profile` takes the whole form, so each card sends its own fields plus the saved
  values of the other card (an unsaved edit in one card is never sent by the other).
- Accessibility: chips now expose their state on web (`aria-selected` for tabs, `aria-checked` for the interest
  chips and avatars, `aria-current` for the open room and the active menu item).

### ASSUMED in slice 3B
- Polling: the open room every 4 s (spec: 3-5 s), the room list every 15 s and after you send.
- Texts not in the wireframes: "No connections yet. Connect with a match to start chatting.", the hidden-from-
  matching note, "No chats match your search.", "No direct chats yet. Connect with peers in Peer Matching.",
  "Choose a chat to start.", "Organization room" (header line), "Load older messages", "Profile saved.",
  "Interests saved.", "Password updated.", the read-only Name / Student ID / Email lines on ST-08.
- The Matches empty state: "No matches yet. Add interests or join an organization." (p16 + p46) with Edit interests
  and Browse organizations.
- Message bubbles (yours on the right in lavender) instead of the wireframe's plain lines; sender, time and text
  are the same.

## Slice 3C: My Engagement Report and Certificate
No backend change: `GET /api/student/report` and `GET /api/student/certificates/{id}` (slice 1D) as they are.

- **ST-06** (`app/(student)/report.tsx`), the four numbered parts of p21:
  1. Personal Statistic Summary: Orgs, Messages, Peers, Score, Participation as pastel number cards (the shared
     `components/stat-tile.tsx`, also used by the dashboard), "Score = orgs x 10 + messages x 2 + peers x 5";
     participation shows "-" with no events. Five cards in a row from 1280 px, three per row below that, one
     per row under 720 px.
  2. Achievements: "First Event · 12 Mar" when earned, "10 Events Attended (locked)" otherwise.
  3. Events joined: Event / Organization / Date / Role / Attended (stacked cards on phone); empty: "No events
     yet. Participation shows as a dash." (p46).
  4. Certificates: ID / Event / Type / Issued / View.
  A database outage shows "Statistics are unavailable. Try again." (p46) with Try again.
- **ST-07** (`app/certificate/[certificateId].tsx`, `/certificate/CERT-0001`): Back and Print, then the
  certificate: the logo mark, "WORGIT · BATANGAS STATE UNIVERSITY", the title, "This certifies that", the name,
  the backend's text ("attended {event}, organized by {org}" or "for serving as Organizer of {event}, {org}"),
  "Role: Event Organizer" on Appreciation, "Issued 14 March 2026 · ID CERT-0001". Serif text (spec section 11)
  uses the system serif (Georgia on web and iOS), so nothing new is installed. No app frame, as in p22-23.
  Print stylesheet: only the certificate, one A4 landscape page, colours kept. Staff will open the same page
  from AD-11 "View" in slice 4B (it reads `/api/admin/certificates/{id}` for them); a certificate that is not
  yours opens SYS-04.

### ASSUMED in slice 3C
- Print is on web only; the phone app shows "Open wORGit in a browser to print." (printing on phones would
  need the expo-print package).
- "No certificates yet. They are issued after events you attend."
- The certificate page sits outside the student area so staff can use it too; the backend still decides who may
  see which certificate.

## Slice 4A: staff management (AD-01 to AD-07)
No backend change: the slice 1B and 1D staff endpoints as they are. What each role sees comes from
`lib/staff.ts` (mirrors the backend's Permissions matrix; the backend still decides).

| Screen | File | Endpoints |
|---|---|---|
| AD-01 Dashboard | `app/admin/dashboard.tsx` | `GET /api/admin/dashboard?orgId=` |
| AD-02 Organizations | `app/admin/organizations.tsx` | `GET /organizations?search=`, `GET /organizations/{id}/removal-impact`, `DELETE /organizations/{id}` |
| AD-03 Organization form | `app/admin/organizations/new.tsx`, `[orgId]/index.tsx`, `components/org-form.tsx` | `POST /organizations`, `GET` and `PUT /organizations/{id}` |
| AD-04 Members | `app/admin/organizations/[orgId]/members.tsx` | `GET /organizations/{id}/members?search=`, `DELETE .../members/{studentId}` |
| AD-05 Student Summary | `app/admin/student-summary.tsx` | `GET /students?search=`, `GET /students/{id}/summary` |
| AD-06 Applications | `app/admin/applications.tsx` | `GET /applications?status=&orgId=`, `POST /applications/{id}/approve` and `/reject` |
| AD-07 Payments | `app/admin/payments.tsx` | `GET /payments?orgId=`, `POST /payments/record`, `POST /payments/{id}/mark-paid` |

- **AD-01**: System Admin: Students, Organizations, Messages, Connections (thousands with commas), Members per
  organization (one bar per organization, largest first, count at the end; first 8 and Show all), Needs
  attention (each line opens its page). Facilitator and Adviser: "Organization: ... Change", Members, Pending
  applications, Unpaid fees, Events this week, links to Applications and Payments (and Events for the
  Facilitator), Members per organization. Advisers see "View only". Not managing any organization says so.
- **AD-02**: search; System Admin: Add organization, the Fee column, Members / Edit / Remove; Facilitator:
  their organizations, Members / Edit; Adviser: Members only. Remove asks first and shows what goes with it
  (members, events, applications, payment records); with issued certificates it explains that it cannot be
  removed (the backend refuses too).
- **AD-03**: System Admin: every field. Facilitator: name, category, approval and fee are shown read-only and
  sent back unchanged (the backend refuses any change to them); they edit description, interests, contact and
  social links. "Name is required.", the 250-character limits, fee as a number, links starting with http(s)://
  are checked before saving; the backend's messages (duplicate name, ...) show next to their field.
- **AD-04**: Name / Student ID / Joined / Fee (Paid, Unpaid, No fee), Summary for everyone, Remove for the System
  Administrator: the delete icon asks first and offers an optional reason (No reason, Inactive, Left the
  university, Asked to leave, Did not pay the fee, Other with a note of up to 150 characters). The student gets a
  MEMBERSHIP notification "You were removed from {org}. Reason: ..." that opens My organizations. Messages,
  payments, participation and certificates are kept. Needs the backend change and migration of 30 Nov.
- Remove on AD-02 and AD-04 is your delete icon (`assets/icons/delete.png`) on a red disc with a red glow, at
  the top right of each row (above Members / Edit) or phone card (`IconButton` in `components/icon.tsx`).
- **AD-05** (System Admin, Adviser): starts empty; search by name or Student ID; one match opens at once, several
  give a list; "No student found for that search." (p46). The summary: name, ID, View only, the five numbers
  and the interests. Facilitators get the same summary from the Summary buttons (a dialog), as the spec says.
- **AD-06**: Pending (n) / Approved / Rejected, an organization filter ("All organizations" by default), Approve /
  Reject (System Admin, Facilitator), Summary. Approving adds the member at once.
- **AD-07**: the record form (System Admin, Facilitator) needs one organization: Member (chosen from its members,
  with their fee status), Amount (the organization's fee filled in), Date (today in Manila), Record. Mark paid on
  unpaid rows. Advisers: the list only.
- Tables become stacked cards on phone (`components/data-table.tsx`); row buttons are the new small button size
  (40 px tall plus touch area).

### ASSUMED in slice 4A
- Logo and cover upload: built in the final slice (see below).
- Applications and Payments start on "All organizations"; the dashboard starts on the first organization by name.
- Confirmation texts: "{org} was saved.", "{org} was removed.", "{name} is now a member of {org}.", "{name}'s
  application to {org} was rejected.", "{name}'s fee for {org} is marked paid.", "Recorded {amount} from {name}
  for {org}.", "{name} was removed from {org}."
- Texts not in the wireframes: "You don't manage any organization yet...", "No approved applications yet.", "No
  rejected applications.", "No member matches your search.", "Search by name or Student ID to see a student's
  summary.", "Choose an organization above to record a payment.", "Check the fields marked in red."
- Approve and Reject do not ask first (the spec asks for confirmations on Leave, Remove and Delete only).

## Slice 4B: Chat Moderation, Events and the staff My Profile (AD-08 to AD-12)
No backend change: the slice 1C and 1D endpoints as they are. System Administrator: everything here;
Facilitator: their own organizations; Advisers and students get SYS-01 for Chat Moderation and Events.

| Screen | File | Endpoints |
|---|---|---|
| AD-08 Chat Moderation | `app/admin/chat-moderation.tsx` | `GET /api/admin/chats`, `GET /chats/{roomId}/messages?before=`, `DELETE /chats/messages/{id}` |
| AD-09 Events | `app/admin/events.tsx` | `GET /events?orgId=` |
| AD-10 Create event | `app/admin/events/new.tsx` | `POST /events` |
| AD-11 Event detail | `app/admin/events/[eventId].tsx` | `GET` and `DELETE /events/{id}`, `POST` and `DELETE .../participants`, `PUT .../attendance`, `POST .../certificates` and `.../certificates/{studentId}`, `GET /certificates/{id}` (View) |
| AD-12 My Profile | `app/admin/profile.tsx`, `components/password-card.tsx` | `GET` and `PUT /profile`, `POST /profile/password` |

- **AD-08**: "Room: Developers Guild (organization)  Change" (System Admin: Lobby, the five interest rooms and
  every organization room) or "Organization: ...  Change" (Facilitator, p40). Direct messages are never listed.
  Time / Sender / Message, oldest first like the room, "Show older messages" for earlier pages. Message text is
  shown as plain text, never as HTML. Delete is your delete icon; it asks first and says the message is removed
  for everyone and cannot be undone. Empty room: "No messages in this room." (p46).
- **AD-09**: Title / Organization / Date / People / Certificates / Open, newest first, an organization filter when
  there are several, Create event. Empty: "No events yet. Create your first event." (p46).
- **AD-10**: Title, Organization (fixed when there is only one), Date (YYYY-MM-DD), Description; Save event /
  Cancel. Title required, title and description up to 250 characters, a real date (past dates allowed, as the
  backend allows). After saving, the new event opens. No edit mode (spec section 4).
- **AD-11**: tabs Participants and attendance / Certificates (p35, p36).
  - "Member  Role: Attendee  Add": only members of the event's organization who are not added yet.
  - Attended is a Yes / No switch per row; changes are counted ("1 unsaved change") and Save attendance sends
    only the changed rows. Saving Yes can award the First Event / 5 / 10 badges (backend).
  - Remove (delete icon) asks first; someone with a certificate cannot be removed and stays Yes (backend rules).
  - Certificates: View (opens the printable certificate), Generate, or Not eligible; Generate for all attendees
    reports what was created and uses the spec's sentence for anyone absent: "Sam Perez has no recorded
    attendance, so no certificate was created." Generating waits until attendance is saved.
  - Delete event: the delete icon next to the tabs, only while allowed (up to 3 days before the date, your rule);
    it shows "Can be deleted until ..." and asks first. An event with certificates is refused by the backend.
- **AD-12**: tabs Profile / Security (p37). Admin ID, Role and Managed organizations are greyed and read-only
  ("All organizations" for the System Admin); Display name (1-30) and Save update the sidebar at once. Security
  is the same card as the student's (current password + new password of 8+). Facilitators and Advisers also
  pick their avatar here; the System Administrator has none.
- `DataTable` can now show a corner icon without other row buttons (the message Delete).

### ASSUMED in slice 4B
- Chat Moderation opens on the first room in the chat list order (Lobby for the System Admin, the first
  organization by name for a Facilitator); messages are not refreshed automatically (reopen or delete to refresh).
- The event description is shown under the event's title on AD-11 (the wireframe has no place for it).
- Generate (one or all) is disabled while attendance has unsaved changes.
- The Delete event icon and "Can be deleted until {date}" (the wireframes have no delete; it follows your 3-day rule).
- Texts not in the wireframes: "No rooms to moderate yet.", "Message from {name} deleted.", "That message was
  already deleted.", "Event created. Add participants below.", "{name} was added.", "{name} was removed from
  {event}.", "Attendance saved.", "Save attendance first. Certificates use the saved attendance.", "{type} {id}
  was created for {name}.", "Created {n} certificates. {n} were already issued.", "{event} was deleted.",
  "No participants yet. Add members of the organization above.", "You have no organization to create an event
  for.", "Choose a member.", "Choose an organization.", "Use the date format YYYY-MM-DD, for example 2026-03-12."
- Role names on AD-12: System Administrator, Organization Facilitator, Faculty Adviser.

## Final slice: uploads, the last open items and the full pass
- **AD-03 logo and cover upload** (`components/image-upload.tsx`, `lib/images.ts`, `apiUpload` in `api/client.ts`):
  "Upload logo" / "Upload cover photo" (then "Change ..."), for the System Admin and for Facilitators on their own
  organizations. It opens the photo library (a file dialog on the web), checks JPEG / PNG / WebP and 2 MB first, sends
  the picture to `POST /api/admin/organizations/{id}/logo` or `/cover`, and shows it at once. The backend checks again
  (the type from the file's bytes) and stores it in your public Supabase bucket `org-media`. "Add organization" says
  "Save the organization first, then add its logo and cover photo."
- New dependency `expo-image-picker` ~58.0.10 (the SDK 58 version, included in Expo Go): run `npm install` after
  copying `package.json` and `package-lock.json`. `app.json` gets its plugin with the photo-library text and no
  camera or microphone permission.
- **PUB-04** (and the landing FAQ): "Contact the System Administrator at the wORGit System Administrator's office
  with your Student ID." (`SUPPORT_CONTACT` in `src/config.ts`; your answer of 30 Nov.)
- **iOS icon**: `app.json` no longer points iOS at `assets/expo.icon` (the Expo template's icon); iOS now uses the
  same wORGit `assets/images/icon.png` as Android and the web. The `assets/expo.icon` folder is unused and can be deleted.
- **p46 empty states** word for word: "You haven’t joined any yet." (curly apostrophe as in p46) and the Matches
  line above; `__tests__/final.test.ts` checks all twelve p46 texts in their screens.

### ASSUMED in the final slice
- Uploads only on an existing organization (after its first save); no "remove picture" (only replace).
- iOS: the picker hands over JPEG instead of HEIC (`preferredAssetRepresentationMode: Compatible`).
- Upload messages: "Logo saved.", "Cover photo saved.", the backend's four messages, and the hint "JPEG, PNG or
  WebP, up to 2 MB. A new picture is saved at once and replaces the old one."

## Deploying on Vercel (1 Dec)
The web app is the `web` service of the repository-root `vercel.json`: `npm ci`, then
`EXPO_PUBLIC_API_URL=/ npx expo export --platform web`, served from `dist` with every unknown path answered by
`index.html` (deep links such as `/admin/events/{id}` work on reload). `EXPO_PUBLIC_API_URL=/` makes the app call
`/api/...` on its own address, where Vercel routes to the backend. Steps: `DEPLOY_VERCEL.md` at the repository root.
Checked with a local imitation of that routing (same-origin `/api`, SPA fallback): the 4B, upload and 3B
click-throughs pass (90 checks). For Expo Go, set `EXPO_PUBLIC_API_URL` to the deployed address in `.env`.

## Open
- Nothing open in the app itself. The decisions still worth confirming are in FINAL_SUMMARY.md.

## Verification status
In the authoring sandbox: `tsc` clean (with typed routes), ESLint (eslint-config-expo) clean, 34 unit tests pass,
`expo export --platform web` builds. The web build was driven in headless Chrome against a mock API at 1440,
1024, 768, 375 and 320 px: every screen renders, no sideways scrolling at 320 px, login errors show inline,
the session survives a reload, logout works, and wrong-role pages open SYS-01. Not yet run: Android/iOS
(Expo Go or a device) and the real backend; please try both.
Lavender redesign and avatars: `tsc`, ESLint and 37 unit tests pass; the web build was driven in headless Chrome
against a mock API that answers like the new backend: gender question, choosing an avatar (sidebar and header
update at once), the System Administrator's initials, phone menu, tablet sidebar, and no sideways page scrolling
from 320 to 2560 px. Nunito is confirmed loaded on web. Not yet run: a phone or emulator, and the real backend.
Slice 3A: `tsc`, ESLint and 47 unit tests pass (10 new: dates, relative times in Manila days, initials,
notification targets per role, the chart's helpers). The web build was driven in headless Chrome against a
mock API that answers like the backend: search, category chips, Join, Apply, the three tabs, Leave with
Cancel and confirm, rejoin, an unknown organization -> SYS-04, Unread filter, opening a notification, Mark
all as read (bell drops to 0), the facilitator's AD-13 -> AD-06, and the database-down states (dashboard and
notifications inline, organizations -> SYS-03). All 3A pages at 320, 375, 768, 1024, 1440 and 1920 px: no
sideways scrolling and no console errors. Not yet run against the real backend.
Slice 3B: `tsc`, ESLint and 57 unit tests pass (10 new: message rules and counting, merging polled messages,
Manila message times, filters, sections, previews, the locked panel text, links). 27 checks in headless
Chrome against the mock API: ranking and hidden students, Connect (message, bell +1), the Connected tab,
Message -> Direct room, the Lobby by default, HTML shown as text, empty and 312/300 errors, sending, a message
from someone else arriving by polling, Direct filter, search, older messages, the locked panel -> Edit
interests -> save -> the room opens, at least one interest, bio too long, profile saved (sidebar name
updates), wrong current password, short new password, password updated, unknown room -> SYS-01. Peers, Chats
(list, room, locked room) and My Profile at 320, 375, 768, 1024 and 1920 px: no sideways scrolling, no
console errors. Not yet run against the real backend or on a phone.
Slice 3C: `tsc`, ESLint and 61 unit tests pass (4 new). Report and certificates at 320, 375, 768, 1024, 1440
and 1920 px: no sideways scrolling, no console errors; the no-events report; View opens the certificate and
Back returns to the report; an unknown certificate opens SYS-04; printing gives one A4 landscape page with
only the certificate. The 3A and 3B click-throughs still pass.
Slice 4A: `tsc`, ESLint and 70 unit tests pass (9 new: the role table, subtitles, amounts, dates, routes). 42
checks in headless Chrome against a mock API that answers like the backend, as all three roles: System Admin
(dashboard and Needs attention, add organization with every validation, duplicate name, remove blocked by
certificates, remove with counts, members, summary dialog, remove member, approve, reject, status tabs, mark
paid, record with member, amount and date checks, student search, not found, several results, summary),
Facilitator (organization switch, own list without add or remove, locked fields, save, no add page, no
summary page, record form) and Adviser (view only everywhere, no edit page, summary limited to their
students). Every 4A page for all three roles at 320, 375, 768, 1024 and 1920 px: no sideways scrolling, no
console errors. Not yet run against the real backend.
Slice 4B: `tsc`, ESLint and 82 unit tests pass (12 new: room labels, the not-eligible note and the spec sentence,
changed-rows-only attendance, the event form checks, access per role, event links). 53 checks in headless Chrome
against a mock API that answers like the backend: moderation (rooms per role, plain-text messages, delete with
Cancel and confirm), events (list, filter, create with every check, opening the new event), participants (member
list, Organizer and Attendee, Yes / No with the unsaved count, Save attendance, remove, locked rows for
certificate holders), certificates (one, all with the absent sentence, View), delete (refused with certificates,
allowed before the 3-day limit, hidden after it), unknown event -> SYS-04, profile (read-only fields, display
name, password checks) for all three staff roles, and SYS-01 for Advisers and students. Every 4B page for the
System Admin and a Facilitator at 320, 375, 768, 1024, 1440 and 1920 px: no sideways scrolling, no console
errors. The 3A, 3B, 4A and member removal checks still pass. Not yet run against the real backend.
Final slice: `tsc`, ESLint and 99 unit tests pass (17 new: picture rules, the contact text, the twelve p46 empty
states word for word). Uploads in headless Chrome against a mock API that checks like the backend (11 checks): new
organization asks to save first, PNG logo, JPEG cover, over 2 MB refused before sending, a GIF named .png refused by
its content, pictures kept after reload, a Facilitator on their own organization, the student page showing them, and
"Uploads are not set up yet." All earlier click-throughs pass again on the final build (3A 18, 3B 27, 4A 40, member
removal 8, 4B 53). Full pass: every one of the 29 screens for the public, a student, the System Admin, a
Facilitator and an Adviser at 320, 375, 640 (200% zoom of 1280), 768, 1024, 1440 and 1920 px (388 page loads): no
sideways scrolling, no page errors, nothing cut off at the right edge; wrong-role pages open SYS-01 (17 checks).
`expo export` builds the web, iOS and Android bundles. Not yet run: a phone or emulator, and the real backend.
