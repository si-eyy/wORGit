<div align="center">

<img src="docs/brand/icon.png" alt="wORGit logo" width="120" />

# wORGit

### Find your org. Meet your people. Grow.

A campus-only platform that helps Batangas State University students find the organizations that fit them,
meet peers who share their interests, and practice talking in a safe space, while officers and advisers run
their organizations, events and certificates from one place.

![Java](https://img.shields.io/badge/Java-17-8b5cf6?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.5-8b5cf6?style=for-the-badge&logo=springboot&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Supabase_PostgreSQL-16-a78bfa?style=for-the-badge&logo=postgresql&logoColor=white)
![Expo](https://img.shields.io/badge/Expo_SDK-58-a78bfa?style=for-the-badge&logo=expo&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-c4b5fd?style=for-the-badge&logo=vercel&logoColor=black)

**OOP 101 Final Project** · College of Informatics and Computing Sciences · BatStateU Alangilan<br/>
Built by **Team 13, TriCatchers**

</div>

---

## Table of contents

1. [Project overview](#overview)
2. [Features](#features)
3. [OOP principles applied](#oop-principles)
4. [Project structure and UML](#structure-and-uml)
5. [How to run the program](#how-to-run)
6. [Screenshots and highlights](#screenshots)
7. [Team members](#team-members)
8. [Thank you](#thank-you)
9. [Acknowledgment](#acknowledgment)

---

<a id="overview"></a>

## <img src="frontend/assets/icons/overview.png" width="36" align="absmiddle" alt="" /> Project overview

Joining an organization is one of the best ways to grow in college, but most students never get past the
first step. They don't know which org fits them, they don't know anyone inside, and starting a conversation
with strangers is hard. On the other side, officers keep members, fees, events and certificates in scattered
spreadsheets and group chats.

**wORGit** puts both sides in one app:

* **Students** browse organizations, join or apply, get matched with peers by shared interests, chat in
  topic rooms or privately, and watch their engagement grow into badges and certificates.
* **Staff** (Organization Facilitators, Faculty Advisers and the System Administrator) manage organizations,
  review applications, record payments, moderate chat, run events, mark attendance and issue certificates.

It is **campus only**: there is no public sign up. Every account is a real BatStateU student or staff member,
and each role sees only the screens and data it is allowed to see.

| | |
|---|---|
| **Backend** | Java 17, Spring Boot 3.5, Spring Security with JWT, Spring JDBC (`JdbcClient`) |
| **Database** | PostgreSQL on Supabase (20 tables in the `worgit` schema, plus the avatar catalog) |
| **Storage** | Supabase Storage bucket `org-media` for organization logos and covers |
| **App** | Expo SDK 58 with Expo Router and TypeScript: one codebase for web, iOS and Android |
| **Hosting** | Vercel (static web app plus the Spring Boot API as a container service) |
| **Tests** | JUnit 5 and Mockito on the backend, Jest on the app |

---

<a id="features"></a>

## <img src="frontend/assets/icons/features.png" width="36" align="absmiddle" alt="" /> Features

### For students

| Feature | What it does |
|---|---|
| <img src="frontend/assets/icons/dashboard.png" width="28" align="absmiddle" alt="" /> **Dashboard** | Engagement score, participation rate, weekly activity chart, the next badge, upcoming events of my orgs and the latest notifications. |
| <img src="frontend/assets/icons/organizations.png" width="28" align="absmiddle" alt="" /> **Organizations** | Search and filter by category. Join right away, or apply when the org needs approval. Track *My organizations* and *My applications*. |
| <img src="frontend/assets/icons/peers.png" width="28" align="absmiddle" alt="" /> **Peer Matching** | Students ranked by how many interests they share with you. Connect with one tap and a private room opens. |
| <img src="frontend/assets/icons/chats.png" width="28" align="absmiddle" alt="" /> **Chats** | The campus Lobby, interest rooms, a room for each of my organizations and direct messages. Messages are 1 to 300 characters. |
| <img src="frontend/assets/icons/report.png" width="28" align="absmiddle" alt="" /> **My Engagement Report** | Stats, achievements (*First Event*, *5 Events Attended*, *10 Events Attended*), events joined and certificates earned. |
| <img src="frontend/assets/icons/certificates.png" width="28" align="absmiddle" alt="" /> **Certificates** | Printable Certificate of Participation or Certificate of Appreciation (for organizers), each with its own ID. |
| <img src="frontend/assets/icons/profile.png" width="28" align="absmiddle" alt="" /> **My Profile** | Display name, bio, five interest chips, matching visibility, password change and a freely chosen avatar. |
| <img src="frontend/assets/icons/notifications.png" width="28" align="absmiddle" alt="" /> **Notifications** | Application results, new events, certificates, membership changes and more. |

### For staff

| Feature | System Admin | Facilitator | Adviser |
|---|:---:|:---:|:---:|
| Dashboard with totals and the tiles that need attention | ✔ | ✔ | ✔ (read only) |
| Create, edit and remove organizations, with logo and cover upload | ✔ all fields | ✔ profile content of own org | view |
| Members list and removing a member (with an optional reason) | ✔ | view | view |
| Review applications | ✔ | ✔ own org | view |
| Record payments and mark them paid | ✔ | ✔ own org | view |
| Student Summary page | ✔ | ✔ own students | ✔ |
| Chat Moderation (read and delete messages) | ✔ | ✔ own org rooms | |
| Events: create, generate participants, mark attendance, issue certificates | ✔ | ✔ own org | |
| Notifications | | ✔ | ✔ |

✔ can act · view = can see it but not change it

### Under the hood

* <img src="frontend/assets/icons/locked.png" width="24" align="absmiddle" alt="" /> **Secure login**: BCrypt passwords, an 8 hour JWT, and a lock after 5 failed tries in 15 minutes.
* <img src="frontend/assets/icons/moderation.png" width="24" align="absmiddle" alt="" /> **Permissions on every request**: role and organization scope are read from the database each time, not
  trusted from the token.
* <img src="frontend/assets/icons/error-shape.png" width="24" align="absmiddle" alt="" /> **One error shape**: every failure becomes the same JSON (`status`, `code`, `message`, `field`, `timestamp`) and the
  app turns it into the right screen: Access denied, Invalid request, Service error or Not found.
* <img src="frontend/assets/icons/devices.png" width="24" align="absmiddle" alt="" /> **Responsive**: all 29 screens were checked from 320 px phones up to 1920 px monitors.
* <img src="frontend/assets/icons/palette.png" width="24" align="absmiddle" alt="" /> **Lavender look**: Nunito font, soft "clay" cards, a light sidebar with your avatar, and a cheering "w" logo.

---

<a id="oop-principles"></a>

## <img src="frontend/assets/icons/oop.png" width="36" align="absmiddle" alt="" /> OOP principles applied

wORGit is a Java project first. The four pillars are not just in the diagram; they hold the backend together.

### 1. Encapsulation

> *Keep the data and the rules that protect it inside one class.*

* **Records with validation in the constructor.** `AuthenticatedUser` makes a defensive copy of the set of
  organizations it manages, so nobody outside can change it later.

  ```java
  public record AuthenticatedUser(String userId, String displayName, Role role, Set<UUID> managedOrgIds) {
      public AuthenticatedUser {
          managedOrgIds = managedOrgIds == null ? Set.of() : Set.copyOf(managedOrgIds);
      }
      public boolean canManage(UUID orgId) {
          return role == Role.SYSTEM_ADMINISTRATOR || managedOrgIds.contains(orgId);
      }
  }
  ```

* **The permission matrix is private.** `Permissions` keeps its `MATRIX` (role to capabilities) hidden and only
  exposes `has`, `requireGlobal` and `requireForOrg`. Nobody can grant a capability by accident.
* **The login lock hides its state.** `LoginRateLimiter` keeps failed attempts in a private map. Other classes
  can only call `checkAllowed`, `recordFailure` or `reset`.
* **Certificate fields are `private final`** and read through getters only, so an issued certificate never changes.

### 2. Inheritance

> *Share what is common in a parent, specialize in the child.*

* **The exception tree.** Every error the API can report extends one abstract parent:

  ```java
  public abstract class ApiException extends RuntimeException {
      public abstract int httpStatus();
      public abstract String code();
      public String field() { return null; }
  }

  public class NotFoundException extends ApiException {
      @Override public int httpStatus() { return 404; }
      @Override public String code()    { return "NOT_FOUND"; }
  }
  ```

  The tree has two levels. The validation family shares `InvalidInputException` (400) and overrides only what
  differs, such as the status or the code:

  ```text
  ApiException (abstract)
  ├── InvalidInputException            400 INVALID_INPUT
  │   ├── AuthenticationException          401 AUTHENTICATION_FAILED
  │   ├── InvalidPasswordException         400 INVALID_PASSWORD
  │   ├── InvalidProfileException          400 INVALID_PROFILE
  │   ├── InvalidMessageException          400 INVALID_MESSAGE
  │   ├── DuplicateMembershipException     409 DUPLICATE_MEMBERSHIP
  │   ├── RoomAccessException              403 ROOM_ACCESS
  │   └── CertificateNotEligibleException  422 CERTIFICATE_NOT_ELIGIBLE
  ├── ForbiddenException               403 ACCESS_DENIED
  ├── NotFoundException                404 NOT_FOUND
  ├── TooManyAttemptsException         429 TOO_MANY_ATTEMPTS
  ├── DataStoreException               503 DATA_STORE
  └── StorageUnavailableException      503 STORAGE_UNAVAILABLE
  ```

* **Certificates.** `Certificate.Participation` and `Certificate.Organizer` extend the abstract, `sealed`
  `Certificate` and reuse its constructor and getters.
* **Framework classes.** `JwtAuthFilter extends OncePerRequestFilter`, so it inherits Spring's "run once per
  request" behavior and only adds the token check.

### 3. Polymorphism

> *One call, many behaviors.*

* **Certificates decide their own wording.** The certificate screen calls the same methods on any certificate:

  ```java
  Certificate cert = Certificate.of(type, id, studentId, name, eventId, eventTitle, orgName, issued);
  cert.getTitle();           // "Certificate of Participation" or "Certificate of Appreciation"
  cert.getCertificateText(); // "attended ..." or "for serving as Organizer of ..."
  cert.getRoleLine();        // null or "Role: Event Organizer"
  ```

* **One handler for every error.** `GlobalExceptionHandler` never checks the exact type. It asks the exception:

  ```java
  @ExceptionHandler(ApiException.class)
  public ResponseEntity<ErrorResponse> handleApi(ApiException ex) {
      return build(ex.httpStatus(), ex.code(), ex.getMessage(), ex.field());
  }
  ```

* **Swappable repositories.** Services depend on interfaces such as `OrganizationRepository`. In production the
  object is a `JdbcOrganizationRepository`; in the tests it is an in-memory fake (`FakeWorld`, `FakeEvents`,
  `FakePeople`). The service code is the same in both cases.

### 4. Abstraction

> *Show what something does, hide how it does it.*

* **15 repository interfaces** (`UserRepository`, `ChatRepository`, `EventRepository`, ...) describe *what* data
  the services need. The SQL lives only in the `Jdbc...Repository` classes.
* **`ImageStorage`** says "store these bytes and give me a public URL". `SupabaseImageStorage` hides the REST
  calls, headers and keys:

  ```java
  public interface ImageStorage {
      boolean isConfigured();
      String upload(String path, byte[] content, String contentType);
      void deleteByUrl(String publicUrl);
  }
  ```

* **Abstract classes** `ApiException` and `Certificate` cannot be created on their own; they define the contract
  their children must complete.
* **Layers.** Controllers only speak HTTP, services only hold rules, repositories only talk to the database.
  Each layer sees the one below it through a small, clear surface.

---

<a id="structure-and-uml"></a>

## <img src="frontend/assets/icons/structure.png" width="36" align="absmiddle" alt="" /> Project structure and UML

```text
wORGit/
├── README.md                      you are here
├── vercel.json                    one Vercel project: web app + API container
├── DEPLOY_VERCEL.md               step by step hosting guide
├── docs/
│   ├── uml/                       class diagrams (.png, .svg, Mermaid source .mmd) and the Lab 3 PDF
│   ├── screenshots/               the pictures used below
│   └── team/                      our avatars and name tags
│
├── backend/                       Spring Boot API (Java 17, Maven)
│   ├── pom.xml
│   ├── Dockerfile                 used by Vercel to build the API container
│   ├── db/
│   │   ├── worgit_schema_empty.sql      all tables, checks and triggers
│   │   ├── avatar_catalog.sql           the avatar choices
│   │   └── migrations/                  2026-11-29_avatars.sql, 2026-11-30_membership_notice.sql
│   ├── scripts/                   start-server.ps1 and smoke tests
│   └── src/
│       ├── main/java/edu/bsu/worgit/
│       │   ├── WorgitApplication.java   entry point
│       │   ├── domain/            records, enums, Certificate, Permissions, Rules
│       │   ├── exception/         ApiException and its 13 children
│       │   ├── repository/        15 interfaces + JdbcClient implementations + SupabaseImageStorage
│       │   ├── security/          JWT, login lock, SecurityConfig
│       │   ├── service/           business rules (accounts, orgs, chat, events, reports, images)
│       │   └── web/               REST controllers and GlobalExceptionHandler
│       └── test/java/edu/bsu/worgit/    JUnit 5 tests and in-memory fakes
│
└── frontend/                      Expo app (TypeScript)
    ├── app.json
    ├── package.json
    ├── assets/                    icons, images, avatars
    └── src/
        ├── app/                   screens by route: public pages, (student)/, admin/, certificate/
        ├── components/            app shell, cards, tables, chat room, image upload, week chart
        ├── api/                   typed calls to the backend
        ├── auth/                  token storage and role routing
        ├── lib/                   formatting, chat, events and image helpers
        ├── theme/                 lavender palette and typography
        └── __tests__/             Jest tests
```

### How a request flows

```mermaid
flowchart LR
    A["Expo app<br/>web · iOS · Android"] -->|HTTPS + JWT| B["JwtAuthFilter<br/>SecurityConfig"]
    B --> C["Controller<br/>(web)"]
    C --> D["Service<br/>(rules + Permissions)"]
    D --> E["Repository interface"]
    E --> F["JdbcClient impl"]
    F --> G[("Supabase<br/>PostgreSQL")]
    D --> H["ImageStorage"] --> I[("Supabase Storage<br/>org-media")]
    D -. throws .-> J["ApiException"] -.-> K["GlobalExceptionHandler"] -.->|one JSON error| A
```

### UML class diagram (v5)

This diagram was drawn from the finished code, so it replaces the v4 PlantUML diagram from our proposal.
Things we dropped while building (salt fields, icebreakers, the typing indicator, self registration and
`toHtml`) are gone, and what we added (avatars, image upload, events and attendance, the exception tree) is in.

<p align="center">
  <a href="docs/uml/overview.svg"><img src="docs/uml/overview.png" alt="wORGit v5 class diagram overview" width="100%" /></a>
</p>

**Legend:** `+` public · `-` private · `#` protected · `~` package · <ins>underlined</ins> static ·
*italic* abstract · `<|--` inheritance · `<|..` implements · `*--` composition · `o--` aggregation ·
`-->` association · `..>` dependency

The overview shows the main classes of every package. Each layer also has a full detail view with every field
and method:

<details>
<summary><b>Domain model</b> (records, enums, certificates)</summary>
<br/>
<a href="docs/uml/domain.svg"><img src="docs/uml/domain.png" alt="Domain model" width="60%" /></a>
</details>

<details>
<summary><b>Service layer</b></summary>
<br/>
<a href="docs/uml/services.svg"><img src="docs/uml/services.png" alt="Service layer" width="100%" /></a>
</details>

<details>
<summary><b>Persistence layer</b> (repository interfaces and JDBC implementations)</summary>
<br/>
<a href="docs/uml/persistence.svg"><img src="docs/uml/persistence.png" alt="Persistence layer" width="100%" /></a>
</details>

<details>
<summary><b>Web layer</b> (controllers, security and configuration)</summary>
<br/>
<a href="docs/uml/web.svg"><img src="docs/uml/web.png" alt="Web layer" width="100%" /></a>
</details>

<details>
<summary><b>Exception hierarchy</b></summary>
<br/>
<a href="docs/uml/exceptions.svg"><img src="docs/uml/exceptions.png" alt="Exception hierarchy" width="100%" /></a>
</details>

Files in [`docs/uml`](docs/uml):

* `*.svg`: sharp at any zoom, best for reading.
* `*.png`: for slides and documents.
* `*.mmd`: the Mermaid source. Paste it into [mermaid.live](https://mermaid.live) or import it in draw.io
  (*Arrange > Insert > Advanced > Mermaid*) to edit.
* `wORGit-Lab3-UML.pdf`: the Lab Activity 3 answer page with the diagram in place, plus the five detail views.

---

<a id="how-to-run"></a>

## <img src="frontend/assets/icons/run.png" width="36" align="absmiddle" alt="" /> How to run the program

### What you need

* **Java 17** or newer and **Maven 3.9+**
* **Node.js 20+** and npm
* A **Supabase** project (free tier is fine)
* Optional: **Expo Go** on your phone to try the mobile app

### 1. Set up the database

1. In Supabase, open **SQL Editor** and run, in order:
   1. `backend/db/worgit_schema_empty.sql`
   2. `backend/db/avatar_catalog.sql`
   3. the files in `backend/db/migrations/`, oldest first
2. Add the accounts. There is no sign up page on purpose: the System Administrator inserts every student and
   staff account. Keep your account SQL file **out of the repository**, because it holds passwords.
3. For logo and cover uploads, create a **public** Storage bucket named `org-media`.

### 2. Start the backend

On Windows, from the `backend` folder:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\start-server.ps1
```

The first run asks for the JDBC URL (`jdbc:postgresql://HOST:5432/postgres?currentSchema=worgit`) and the
database user, then makes a random JWT secret. These go in `.worgit-local.json`, which git ignores. The
database password is asked on every start and is never saved.

On any system you can instead set the variables yourself and run Maven:

| Variable | Example |
|---|---|
| `WORGIT_DB_URL` | `jdbc:postgresql://HOST:5432/postgres?currentSchema=worgit` |
| `WORGIT_DB_USER` | `postgres.<project-ref>` |
| `WORGIT_DB_PASSWORD` | your database password |
| `WORGIT_JWT_SECRET` | any random string of at least 32 bytes |

```bash
mvn spring-boot:run
```

The API listens on `http://localhost:8080` and every route starts with `/api` (for example `POST /api/auth/login`).

### 3. Start the app

```bash
cd frontend
npm install
npx expo start
```

* Press **w** to open it in the browser.
* Scan the QR code with **Expo Go** to open it on your phone. On a real phone, copy `.env.example` to `.env`
  and set `EXPO_PUBLIC_API_URL` to your computer's address (for example `http://192.168.1.10:8080`).

### 4. Run the tests

```bash
cd backend  && mvn test          # JUnit 5 + Mockito
cd frontend && npm test          # Jest
cd frontend && npm run typecheck # TypeScript
```

### 5. Put it online

The whole system runs as **one Vercel project**: the web app is a static export and the Spring Boot API runs
as a container service under `/api`. Follow [`DEPLOY_VERCEL.md`](DEPLOY_VERCEL.md) for the environment
variables and the Supabase pooler settings.

---

<a id="screenshots"></a>

## <img src="frontend/assets/icons/screenshots.png" width="36" align="absmiddle" alt="" /> Screenshots and highlights

### First impressions

| Landing page | Login |
|:---:|:---:|
| <img src="docs/screenshots/01-landing.png" width="420" alt="Landing page" /> | <img src="docs/screenshots/02-login.png" width="420" alt="Login" /> |

### The student side

| Dashboard | Organizations |
|:---:|:---:|
| <img src="docs/screenshots/03-student-dashboard.png" width="420" alt="Student dashboard" /> | <img src="docs/screenshots/04-organizations.png" width="420" alt="Organizations" /> |
| **Organization detail** | **Peer Matching** |
| <img src="docs/screenshots/05-organization-detail.png" width="420" alt="Organization detail" /> | <img src="docs/screenshots/06-peer-matching.png" width="420" alt="Peer Matching" /> |
| **Chats** | **My Engagement Report** |
| <img src="docs/screenshots/07-chats.png" width="420" alt="Chats" /> | <img src="docs/screenshots/08-engagement-report.png" width="420" alt="Engagement report" /> |

<p align="center">
  <b>Certificate</b><br/>
  <img src="docs/screenshots/09-certificate.png" width="640" alt="Certificate" />
</p>

### The staff side

| Admin dashboard | Managing organizations |
|:---:|:---:|
| <img src="docs/screenshots/10-admin-dashboard.png" width="420" alt="Admin dashboard" /> | <img src="docs/screenshots/11-admin-organizations.png" width="420" alt="Admin organizations" /> |
| **Event attendance** | **Chat Moderation** |
| <img src="docs/screenshots/12-event-attendance.png" width="420" alt="Event attendance" /> | <img src="docs/screenshots/13-chat-moderation.png" width="420" alt="Chat moderation" /> |

### Made for every screen

| Staff profile and avatar picker | On a phone |
|:---:|:---:|
| <img src="docs/screenshots/14-staff-profile-avatar.png" width="420" alt="Staff profile with avatar picker" /> | <img src="docs/screenshots/15-phone-dashboard.png" width="220" alt="Dashboard on a phone" /> |

### Highlights

* <img src="frontend/assets/icons/devices.png" width="24" align="absmiddle" alt="" /> **29 screens, 4 roles, 1 codebase** for web, iOS and Android.
* <img src="frontend/assets/icons/applications.png" width="24" align="absmiddle" alt="" /> **Tested both ways**: backend unit tests cover every rule and message of the spec, and the app has its own
  Jest suite.
* <img src="frontend/assets/icons/moderation.png" width="24" align="absmiddle" alt="" /> **Nothing leaks across roles**: a Facilitator only ever sees their own organization's members, payments,
  rooms and events.
* <img src="frontend/assets/icons/achievements.png" width="24" align="absmiddle" alt="" /> **Engagement you can see**: score = organizations × 10 + messages × 2 + peers × 5, plus badges at 1, 5 and
  10 events attended.

---

<a id="team-members"></a>

## <img src="frontend/assets/icons/peers.png" width="36" align="absmiddle" alt="" /> Team members

<div align="center">
<p><b>Team 13 · TriCatchers</b></p>
<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/team/avatar-andrea.png" width="140" alt="Andrea avatar" /><br/>
      <b>Andrea L. Valenzuela</b><br/>
      <sub>Project Leader</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/team/avatar-charles.png" width="140" alt="Charles avatar" /><br/>
      <b>Charles V. Amelano</b><br/>
      <sub>Lead Programmer</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/team/avatar-frenzy.png" width="140" alt="Frenzy avatar" /><br/>
      <b>Frenzy Alliah P. Peralta</b><br/>
      <sub>System / Design Lead</sub>
    </td>
  </tr>
  <tr>
    <td align="center"><sub>Kept the team on track, owned the scope and the schedule, and made sure every screen matched what students actually need.</sub></td>
    <td align="center"><sub>Built the Spring Boot backend and the Expo app, wired the database and storage, and shipped it to Vercel.</sub></td>
    <td align="center"><sub>Designed the system and the UML, shaped the lavender look, the wireframes and the user flows.</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/team/nametag-andrea.png" width="100%" alt="Name tag of Andrea L. Valenzuela, Project Leader" /></td>
    <td align="center"><img src="docs/team/nametag-charles.png" width="100%" alt="Name tag of Charles V. Amelano, Lead Programmer" /></td>
    <td align="center"><img src="docs/team/nametag-frenzy.png" width="100%" alt="Name tag of Frenzy Alliah P. Peralta, System / Design Lead" /></td>
  </tr>

</table>

</div>

---

<a id="thank-you"></a>

## <img src="frontend/assets/icons/heart.png" width="36" align="absmiddle" alt="" /> Thank you

Thank you for taking the time to look through wORGit!

We started this project with a simple question: *why do so many students want to join an org but never do?*
Answering it taught us far more than Java syntax. We learned to turn a real campus problem into classes,
interfaces and rules, to argue about where a method belongs, and to rewrite a diagram when the code proved us
wrong. Every abstract class and every interface in here was a small decision we made together.

If wORGit helps even one shy freshman send their first message in the Lobby, it was worth every late night. <img src="frontend/assets/icons/chats.png" width="24" align="absmiddle" alt="" />

---

<a id="acknowledgment"></a>

## <img src="frontend/assets/icons/thanks.png" width="36" align="absmiddle" alt="" /> Acknowledgment

<div align="center">
<table>
  <tr>
    <td align="center" width="200"><img src="docs/instructor/ma_am-fatima.png" width="180" alt="Avatar of our instructor, Fatima Marie P. Agdon, MSCS" /></td>
    <td align="center" width="340"><img src="docs/instructor/prof-namecard.png" width="320" alt="Name card of Fatima Marie P. Agdon, MSCS" /></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><b>Fatima Marie P. Agdon, MSCS</b><br/><sub>Our OOP 101 Instructor</sub></td>
  </tr>
</table>
</div>

Our biggest thank you goes to **Ma'am Fatima Marie P. Agdon, MSCS**, our OOP 101 instructor. Thank you for
the guidance, the patience with our endless questions, and the push to apply OOP to a real problem instead of a
toy one. wORGit started as a lab activity in your class, and it grew because you believed it could.

We are also grateful to:

* **Batangas State University, The National Engineering University, Alangilan Campus**, and the
  **College of Informatics and Computing Sciences**, for the space to learn and build.
* **Our classmates and the student organizations** who shared how they actually find orgs and manage members.
  Their stories shaped every screen.
* **Our families**, for the support, the snacks and the understanding during deadline weeks.
* The open source tools that made this possible: **Spring Boot**, **PostgreSQL**, **Supabase**, **Expo**,
  **React Native**, **Mermaid**, **Vercel**, and **Claude** by Anthropic, which we used as a coding and
  documentation assistant.

<div align="center">
<br/>
<img src="docs/brand/icon.png" width="56" alt="wORGit" /><br/>
<sub>Made with <img src="frontend/assets/icons/heart.png" width="16" align="absmiddle" alt="love" /> by TriCatchers · BatStateU Alangilan · 2026</sub>
</div>
