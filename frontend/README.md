# wORGit app (slice 2: app shell, lavender redesign and avatars)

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
- Font: the platform's system sans (the spec leaves the font open).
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
- The weekly chart data (`week`, `weekPoints` on `GET /api/student/dashboard`) is ready; the chart itself is
  drawn when ST-01 is built in slice 3A.
- ASSUMED: "Later" on the gender question; Logout moved below the divider next to Minimize; the phone menu may
  now use up to 75% of the screen height (it holds the avatar card too).

## Open
- PUB-04 contact text: `SUPPORT_CONTACT` in `src/config.ts` is still the spec's "[office / email]" placeholder.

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
