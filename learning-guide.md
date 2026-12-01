# Carevia Learning Guide

How the Carevia healthcare dashboard was built, step by step: the process, every package and why it is
needed, every folder and file, the key ideas, the bugs we hit, and how to extend it.

> **Reminder.** Carevia is a **portfolio project** with fictional data. It runs in two modes:
> **demo mode** (everything in the browser, no real security) and **Appwrite mode** (real sign-in, a real database and
> server-side permissions). Even in Appwrite mode some rules (appointment conflicts, invoice maths, "doctors see only their
> own patients") are still checked in the browser (section 16.4). A real clinical product needs a hardened backend, legal and
> compliance review, and real patient data must never be entered. Nothing here claims HIPAA, GDPR or similar compliance.

---

## Table of contents

1. [What we built](#1-what-we-built)
2. [Tools you need](#2-tools-you-need)
3. [The build process, step by step](#3-the-build-process-step-by-step)
4. [Packages and why each one is needed](#4-packages-and-why-each-one-is-needed)
5. [Configuration files explained](#5-configuration-files-explained)
6. [Architecture and data flow](#6-architecture-and-data-flow)
7. [Folder and file reference](#7-folder-and-file-reference)
8. [Key concepts with examples](#8-key-concepts-with-examples)
9. [Feature by feature: how each module works](#9-feature-by-feature-how-each-module-works)
10. [Testing](#10-testing)
11. [Bugs we hit and what they taught us](#11-bugs-we-hit-and-what-they-taught-us)
12. [How to add a new feature (recipe)](#12-how-to-add-a-new-feature-recipe)
13. [Moving to a real backend](#13-moving-to-a-real-backend)
14. [Commands and troubleshooting](#14-commands-and-troubleshooting)
15. [Glossary](#15-glossary)
16. [Appwrite backend: how it was added](#16-appwrite-backend-how-it-was-added)
17. [Sign-up and account approval (Appwrite Function)](#17-sign-up-and-account-approval-appwrite-function)
18. [Deploying: GitHub, Vercel and keeping Appwrite in sync](#18-deploying-github-vercel-and-keeping-appwrite-in-sync)
19. [Small UI decisions worth knowing](#19-small-ui-decisions-worth-knowing)
20. [Security checklist](#20-security-checklist)

---

## 1. What we built

**Carevia** is an admin dashboard for a clinic or hospital. It was designed in a PDF and six HTML files
(`html_code/`), and rebuilt as a real React application.

Modules:

| Module | What a user can do |
|---|---|
| Login | **Demo mode:** pick one of five demo users (no passwords), optional demo two-step code. **Appwrite mode:** email + password with **Sign in / Sign up** tabs. |
| Sign-up and approval | Anyone can sign up; the account has no access until a Super Admin picks a role (Appwrite mode only). |
| Dashboard | Stat tiles, charts, schedule, upcoming visits, registrations, transactions, doctor availability, activity. |
| Appointments | Day / week / upcoming views, filters, book, edit, reschedule, cancel, no-show, check-in, waiting room, open slots, **conflict prevention**. |
| Patients | List with search, filters, pagination; register, edit, archive, restore, delete; profile with Summary, Visit notes, Prescriptions, Access tabs. |
| Doctors | Cards, profile, availability schedule editor, appointment statistics, activate / deactivate. |
| Staff and departments | Directory with filters, licence expiry flags, departments (add / edit / delete), staff details. |
| Billing | Invoices, payments, claims, printable invoice, void / delete, CSV export. |
| Reports | Six reports with date range, charts, tables, CSV export. |
| Access and audit | Role matrix, custom roles with preview, pending chart requests, **new accounts to approve**, security rules, audit log. |
| Settings | Accent colour (design token), clinic name, reset demo data (demo mode only). |
| Header | Search, notifications, a **live date and time** from the user's device, and a page-specific action button. |

Roles (all fictional demo users):

| User | Role |
|---|---|
| Samir Qureshi | Super Admin |
| Nadia Grant | Hospital Administrator |
| Dr. Helen Ellis | Doctor |
| Rhea Kapoor | Receptionist |
| Owen Castillo | Billing Staff |

The **data** uses a demo clock fixed to **Monday 30 November 2026, 10:26** (`src/constants/demo.js`) so the seeded
appointments, invoices and charts always match the design instead of drifting with the real date. The **header** shows
the real date and time. They can therefore differ by design (the Dashboard card says "Demo clock: ..."). Moving every
screen to the real date would mean re-seeding the data relative to today.

In Appwrite mode the five demo accounts are real Appwrite users (the role is an Appwrite *label*); new people can sign up
and wait for approval (section 17).

---

## 2. Tools you need

| Tool | Why |
|---|---|
| **Node.js 20+** (we used 24) | Runs Vite, tests and the build. Several packages require Node 20 or newer. |
| **npm** | Installs packages. |
| **VS Code** (recommended) | Editor. The `jsconfig.json` makes `@/` imports work in it. |
| **A modern browser** | Chrome, Edge or Firefox. The CSS uses `color-mix()`, which needs a recent browser. |
| **Git** | Version control, and the trigger for automatic deploys (a push to GitHub makes Vercel rebuild). |
| **GitHub account** | Hosts the code; Vercel watches the repository. |
| **Vercel account** (free) | Hosts the built site on a free `*.vercel.app` domain. |
| **Appwrite Cloud account** (free) | The backend: database, sign-in, permissions, Functions. Region used: Singapore. |
| **Claude in Chrome** (optional) | Used to run the written browser test prompts and the Appwrite/Vercel console checks. |

Check versions:

```bash
node -v
npm -v
```

---

## 3. The build process, step by step

This is the order the app was actually built in. Follow the same order when you build something similar.

### Step 0: Inspect before changing anything

- Read `package.json`, config files, `src/`, and the design files.
- Find out what is installed and what is missing.
- Findings that shaped the plan: Vite + React 19 + Tailwind 3 were installed; testing packages were missing;
  the HTML design files depend on a missing `support.js` template runtime, so they were used **only as a
  visual and data reference**, not copied.
- Why: changing code before you understand the project causes rework.

### Step 1: Decide the product and scope

- Name: **Carevia** (from the design).
- Build the six designed screens first, then add doctors, reports, settings, records and prescriptions in the same style.
- Keep Tailwind v3 (stable, already configured), a green default accent, five roles.

### Step 2: Project setup

1. Install the missing dev packages (Vitest, jsdom, Testing Library).
2. Remove packages not needed in a JavaScript project (`@types/react`, `@types/react-dom`, stray `react-redux`).
3. Create **design tokens** (`src/styles/tokens.css`) so every colour lives in one file.
4. Map tokens to Tailwind class names (`tailwind.config.js`).
5. Load the font (Urbanist) from Google Fonts in `index.html`.
6. Configure Vite: the `@` alias to `src/`, and the Vitest block (jsdom environment, setup file).
7. Create the services: Axios client, TanStack Query client, endpoints.
8. Add `.env.example`, `README.md`, `jsconfig.json`.

### Step 3: Foundations (constants, utilities, data)

- `constants/`: statuses (labels + badge colours), permissions, demo clock.
- `utils/`: dates, times, money formatting, CSV, ids, colours, chart colours.
- `data/`: **fictional seed data**, generated deterministically (no `Math.random`) so every browser starts
  identically and tests are repeatable.

### Step 4: Data layer

- A **repository** per entity (`list / get / create / update / remove`).
  - `mockRepository` keeps demo data in `localStorage`.
  - `apiRepository` talks to a real backend with Axios.
  - One switch (`VITE_DATA_SOURCE`) picks which one.
- `createEntityHooks` wraps a repository in TanStack Query hooks (`useList`, `useCreate`, ...).
- Pages never touch `localStorage` or Axios directly.

### Step 5: Shared UI components

Build the small reusable pieces **before** pages: Button, Input, Select, Textarea, Field, Badge, Avatar, Card,
BarcodeMeter, StatTile, SearchField, FilterPills, Tabs, Switch, Modal, ConfirmDialog, DataTable, Pagination,
Loader, EmptyState, ErrorMessage, QueryBoundary, Toasts.

### Step 6: Application shell

- Route table (`routeConfig.js`) is the single source for sidebar, header action button and breadcrumbs.
- `DashboardLayout` = collapsible sidebar + header + breadcrumbs + page area; a drawer on mobile.
- Search, notification menu, user card, "access requests" card.

### Step 7: Authentication and permissions

- `AuthProvider` (React Context) holds the signed-in demo user.
- `PERMISSIONS` and `ROLE_PERMISSIONS` define what each role can do.
- `ProtectedRoute` (must be signed in) and `PermissionRoute` (must have a permission).
- The sidebar, header button and page buttons all call `can(permission)`.

### Step 8: Domain logic as pure functions

Business rules are plain functions with tests, **not** buried in components:

- `scheduling.js` (conflicts, shifts, open slots)
- `invoiceMath.js` (totals, balance, status)
- `stats.js` and `reportStats.js` (dashboard and report numbers)
- `staffUtils.js` (on-shift, licence status)

### Step 9: Feature pages, one module at a time

Dashboard, Appointments, Patients (+ records, prescriptions, access), Doctors, Staff and departments, Billing,
Access and audit, Reports, Settings. After each module: lint, tests, build.

### Step 10: Tests

Unit tests for the pure logic, plus "flow tests" that render the whole app and click through it like a user.

### Step 11: Quality pass and bug fixing

- Lint, tests, build, then a **manual browser test** (done with a testing prompt in Claude in Chrome).
- The testing found real bugs (see section 11). Each fix got a regression test.

### Step 12: Documentation

`README.md`, `BROWSER_TEST_PROMPT.md`, and this guide.

### Step 13: Connect a real backend (Appwrite)

Add one more repository behind the same interface, real sign-in, a setup script and permissions (section 16).
Run `npm run appwrite:check` (offline), then `appwrite:setup`, then `appwrite:verify`.

### Step 14: Sign-up and approval

A sign-up form, a "waiting for approval" screen, and an Appwrite Function that lets a Super Admin assign roles
safely (section 17).

### Step 15: Deploy

Push to GitHub, connect the repo to Vercel, add the four public `VITE_*` variables, add the Vercel hostname as an
Appwrite Web platform (section 18).

### Step 16: Test the live site

Use the written Claude-in-Chrome prompts: demo mode, bug re-checks, Appwrite mode (cache leak between users, redirects,
permissions), and the sign-up/approval flow.

---

## 4. Packages and why each one is needed

### 4.1 Runtime packages (`dependencies`)

| Package | Version | Why we need it | Where it is used |
|---|---|---|---|
| **react** | ^19.3.1 | The UI library. Components, hooks, state. | Everywhere |
| **react-dom** | ^19.3.1 | Renders React into the browser page; `createPortal` for modals. | `main.jsx`, `Modal.jsx` |
| **react-router-dom** | ^7.18.7 | Client-side routing: URLs, links, redirects, route guards, `?new=1` query params. | `routes/`, `Sidebar`, pages |
| **@tanstack/react-query** | ^5.108.4 | **Server-state** management: fetching, caching, refetching, loading and error states, mutations that refresh the cache. Chosen instead of Redux. | `hooks/createEntityHooks.js`, `queryClient.js` |
| **@tanstack/react-table** | ^9.3.1 | A **headless** table engine (it builds header/row/cell models; we write the HTML). | `components/ui/DataTable.jsx` |
| **axios** | ^1.21.1 | HTTP client with interceptors for a consistent error shape. Used when a real backend exists. | `services/apiClient.js`, `apiRepository.js` |
| **react-hook-form** | ^7.92.0 | Fast, simple form state: register inputs, errors, submit, dynamic field lists (`useFieldArray`). | All `*Form.jsx` files |
| **zod** | ^4.6.7 | Schema validation: describe valid data once, get friendly error messages. | `*Schema.js` files |
| **@hookform/resolvers** | ^7.0.10 | The bridge that lets react-hook-form use a Zod schema (`zodResolver`). | All forms |
| **recharts** | ^3.11.3 | Charts (area, line, bar, pie) built from React components. | Dashboard cards, Reports |
| **date-fns** | ^4.4.0 | Date maths and formatting without mutating dates (`format`, `parseISO`, `addDays`, `startOfWeek`). | `utils/date.js`, charts, pages |
| **lucide-react** | ^1.84.0 | Consistent icon set as React components. | Layout, buttons, cards |
| **appwrite** | ^29.5.0 | The **web SDK** for the Appwrite backend: `Account` (sign-up, sessions), `TablesDB` (rows), `Functions` (call the approval function). Imported lazily so demo mode never downloads it. | `services/appwrite/client.js` |

> **Why not Redux?** Server data lives in TanStack Query. Small global client state (who is signed in, toasts) uses
> React Context. Redux would add code without solving a problem we have.

### 4.2 Development packages (`devDependencies`)

| Package | Why |
|---|---|
| **vite** (^8.4.0) | Dev server (instant start, hot reload) and production bundler. |
| **@vitejs/plugin-react** | Lets Vite compile JSX and enables React fast refresh. |
| **tailwindcss** (^3.4.19) | Utility-first CSS. We use v3 (stable, config-file based). |
| **postcss** + **autoprefixer** | Tailwind runs as a PostCSS plugin; autoprefixer adds vendor prefixes. |
| **eslint** (^10) + **@eslint/js** | Finds bugs and style problems. |
| **eslint-plugin-react-hooks** | Enforces the Rules of Hooks and catches impure render code (it caught `Date.now()` in render). |
| **eslint-plugin-react-refresh** | Warns when a file mixes components with non-component exports (breaks fast refresh). |
| **globals** | Tells ESLint which globals exist (browser for the app, Node for the `functions/` folder). |
| **node-appwrite** (^32.5.0) | The **server SDK**. Used only by `scripts/` (setup, verify, function deploy) and inside the Appwrite Function. It needs a secret API key, so it never runs in the browser. |
| **vitest** (^5.1.2) | Test runner that shares Vite's config. |
| **jsdom** | A simulated browser DOM so React components can render inside tests. |
| **@testing-library/react** | Render components and query them the way a user sees them (by role, label, text). |
| **@testing-library/jest-dom** | Extra matchers: `toBeInTheDocument()`, `toBeDisabled()`, `toHaveTextContent()`. |
| **@testing-library/user-event** | Realistic typing, clicking, selecting. |

### 4.3 Install commands (for a brand new project)

```bash
npm create vite@latest healthcare-dashboard -- --template react
cd healthcare-dashboard

npm install react-router-dom @tanstack/react-query @tanstack/react-table axios \
  react-hook-form zod @hookform/resolvers recharts date-fns lucide-react

npm install -D tailwindcss@3 postcss autoprefixer \
  vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event

# Appwrite backend
npm install appwrite          # web SDK (runs in the browser)
npm install -D node-appwrite  # server SDK (scripts and the function only)
```

Always check peer dependencies and current versions with `npm view <package> version` before installing.

---

## 5. Configuration files explained

### `package.json`
Scripts: `dev`, `build`, `lint`, `preview`, `test` (run once), `test:watch`, and the Appwrite scripts
`appwrite:check` (offline dry run), `appwrite:setup`, `appwrite:verify`, `appwrite:function` (deploy the approval function).
`"type": "module"` makes `.js` config files use `import/export`.

### `vite.config.js`
```js
import { defineConfig } from 'vitest/config'   // vitest's defineConfig also understands the `test` block
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    environment: 'jsdom', setupFiles: './src/test/setup.js', css: false, testTimeout: 20000,
    env: { VITE_DATA_SOURCE: 'mock' },   // tests must NEVER talk to a real backend
  },
})
```
- **alias `@`** → write `@/components/ui/Button` instead of `../../../components/ui/Button`.
- **jsdom** → tests get a fake browser.
- **setupFiles** → runs before each test file (jest-dom matchers, ResizeObserver stub, cleanup).
- **testTimeout** → full-app tests load lazy pages and charts, which can take a few seconds.
- **env `VITE_DATA_SOURCE: 'mock'`** → once `.env.local` said `appwrite`, tests started calling the real backend and failed
  in bulk. This line forces the local demo data whatever is in `.env.local`.

### `jsconfig.json`
Only for the **editor**: it teaches VS Code that `@/*` means `src/*`, so Go to Definition and autocomplete work.
(Vite and Vitest use their own alias in `vite.config.js`.)

### `tailwind.config.js`
Scans `index.html` and `src/**/*.{js,jsx}` for class names and maps **design tokens** to Tailwind colours:
```js
const channel = (name) => `rgb(var(--color-${name}) / <alpha-value>)`   // supports bg-accent/20
colors: { accent: { DEFAULT: channel('accent'), soft: 'var(--color-accent-soft)', strong: ... }, ... }
```

### `postcss.config.js`
Runs Tailwind then Autoprefixer.

### `eslint.config.js`
ESLint 10 "flat config": recommended rules + React hooks rules + React refresh rules, with `dist` ignored. A second
block gives files under `functions/` Node globals (`process`), because the Appwrite Function runs on Node, not in a browser.

### `vercel.json`
Tells Vercel how to build and serve the app: framework `vite`, build command, output folder `dist`; a **rewrite** that sends every
path to `index.html` (so deep links like `/patients/p-001` and a page refresh work); and **security headers**
(`X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` with camera/microphone/location off).

### `.gitignore`
Keeps secrets out of git: `.env`, `.env.local`, `.env.*.local`, `.appwrite-demo-credentials.local.txt` (the generated demo
passwords), plus `node_modules` and `dist`.

### `functions/manage-users/`
The Appwrite Function (its own `package.json`, `src/main.js`, `src/main.test.js`). See section 17.

### `index.html`
Loads the Urbanist font from Google Fonts (`preconnect` + stylesheet) and the page title/description.

### `.env.example`
```
VITE_DATA_SOURCE=mock             # mock = local demo data, appwrite = Appwrite backend, api = your own REST API
VITE_API_BASE_URL=http://localhost:4000/api
VITE_APPWRITE_ENDPOINT=https://<region>.cloud.appwrite.io/v1
VITE_APPWRITE_PROJECT_ID=<project id>
VITE_APPWRITE_DATABASE_ID=carevia
# APPWRITE_API_KEY=...            # SECRET: only for the Node scripts, never in the browser or on Vercel
```
Copy to **`.env.local`** (git-ignored). **Never put secrets in `VITE_` variables**: they are bundled into the browser code.
The endpoint, project id and database id are public identifiers, not secrets. The same four `VITE_*` values go into Vercel.
Vite reads them **at build time**, so after changing a Vercel variable you must redeploy.

### `src/styles/tokens.css` and `src/index.css`
`tokens.css` = the colour and font variables. `index.css` imports it, adds Tailwind layers, base styles, a
visible focus ring, and `.no-print` print rules.

---

## 6. Architecture and data flow

### 6.1 The layers

```
Page / component
   │  uses
   ▼
TanStack Query hook          hooks/useEntities.js  (created by createEntityHooks)
   │  calls
   ▼
Repository (same interface)  services/repositories/index.js
   ├── mockRepository      → localStorage (fictional demo data)       [VITE_DATA_SOURCE=mock, default]
   ├── appwriteRepository  → Appwrite database (as the signed-in user) [VITE_DATA_SOURCE=appwrite]
   └── apiRepository       → Axios → your own REST backend             [VITE_DATA_SOURCE=api]
```

**Why this matters:** to move to a real backend you change the repository, not the 40 screens above it. That is
exactly how Appwrite was added (section 16).

Two other server-side paths exist next to the repositories:
```
Sign in / sign up / restore session   services/appwrite/appwriteAuth.js  → Appwrite Account
Approve / assign role / reject        services/appwrite/accountAdmin.js  → Appwrite Function "manage-users"
```

### 6.2 Where logic lives

| Kind of code | Location | Why |
|---|---|---|
| Looks and layout | `components/`, pages | Visual, changes often |
| Business rules (conflicts, totals, stats) | `features/*/utils/*.js` | Pure functions: easy to test, reuse and trust |
| Validation | `*Schema.js` (Zod) | One definition of "valid" |
| Data access | `services/repositories/` | Swappable |
| Global client state | `context/` | Small: auth, toasts |
| Server state | TanStack Query | Caching, loading, errors |

### 6.3 Request / render flow for a typical screen

1. A page calls `entities.invoices.useList()`.
2. TanStack Query asks the repository for the list (cache key `['invoices']`).
3. While loading, `QueryBoundary` shows a loader; on failure an error with retry.
4. The page filters/sorts/paginates the array in memory and passes rows to `DataTable`.
5. A mutation (`useUpdate`) writes through the repository and **invalidates** `['invoices']`, so every screen
   showing invoices refreshes automatically.

### 6.4 Provider tree (`App.jsx`)

```
QueryClientProvider        server state
  └─ ToastProvider         toast messages
      └─ AuthProvider      signed-in user + can()
          └─ BrowserRouter routing
              ├─ ThemeSync (applies the saved accent colour)
              └─ AppRoutes
```

### 6.5 Route guarding

```
/login                      public (sign in / sign up / "waiting for approval")
(ProtectedRoute)            must be signed in (shows a loader while the Appwrite session is restored)
  (DashboardLayout)         sidebar + header
    (PermissionRoute X)     must have permission X, else "no access" page
      /patients, /billing, ...
```
Route guards only hide things in the UI. **They are not security**: a user could bypass them in the browser. In
Appwrite mode the real protection is the table permissions on the server (section 16.3).

After sign-out, `sessionEnded` stops the next user being sent to the previous user's last page, and `allowedPath()`
(in `routeConfig.js`) makes sure the redirect target is a page the new user may actually open.

---

## 7. Folder and file reference

```
Healthcare Dashboard/
├─ html_code/                 original design files (reference only)
├─ public/                    static files served as-is (favicon)
├─ index.html                 HTML shell
├─ src/ ...                   the application (below)
├─ functions/manage-users/    Appwrite Function: approve / assign role / reject accounts (Node, server side)
├─ scripts/                   Node scripts: setup-appwrite, verify-appwrite, deploy-function
├─ README.md, learning-guide.md, BROWSER_TEST_PROMPT.md
└─ config files               vite, tailwind, postcss, eslint, jsconfig, vercel.json, package.json,
                              .env.example, .gitignore   (.env.local is yours and git-ignored)
```

### 7.0 `scripts/` and `functions/`

| File | Purpose |
|---|---|
| `scripts/setup-appwrite.mjs` | Creates the database, 12 tables, columns, indexes, permissions, seed rows and five demo users (with generated passwords written to a git-ignored file). Idempotent. `--dry-run` checks everything offline. Uses `vite`'s `ssrLoadModule` so it can import the app's own `@/` modules. |
| `scripts/verify-appwrite.mjs` | Read-only health check of the backend (tables, permissions, users, counts). |
| `scripts/deploy-function.mjs` | Creates or updates the `manage-users` function, packs the folder with `tar`, uploads it, and waits for the build. |
| `functions/manage-users/src/main.js` | The function code (section 17). |
| `functions/manage-users/src/main.test.js` | Tests the function's security rules with a mocked SDK. |

### 7.1 `src/` top level

| File | Purpose |
|---|---|
| `main.jsx` | Entry point: mounts `<App />` into `#root`, imports `index.css`. |
| `App.jsx` | Provider tree + routes (section 6.4). |
| `index.css` | Imports tokens, Tailwind layers, base/print/focus styles. |

### 7.2 `src/styles/`
- `tokens.css`: every colour and the font as CSS variables, plus derived shades via `color-mix()`.

### 7.3 `src/constants/`
| File | Purpose |
|---|---|
| `demo.js` | Fixed demo date/time and room count. |
| `status.js` | Label + badge tone for appointment, invoice, claim, audit statuses; payment methods, payer types, blood groups, staff roles. |
| `permissions.js` | `ROLES`, `PERMISSIONS`, `ROLE_PERMISSIONS`, `can()`, and `permissionsForLevels()` (turns a custom role's access levels into permissions). |

### 7.4 `src/utils/`
| File | Purpose |
|---|---|
| `date.js` | ISO-date helpers on top of date-fns (`formatDate`, `addDaysIso`, `weekDates`, `ageFromDob`, ...). |
| `time.js` | `HH:mm` to minutes, and `timesOverlap()` for conflict checks. |
| `format.js` | Currency, initials, plural, percent, rounding to 2 decimals. |
| `csv.js` | `toCsv` (with spreadsheet-formula protection) and `downloadCsv`. |
| `id.js` | `uniqueId(prefix)` for new records. |
| `color.js` | Hex ⇄ RGB-channel conversion for the accent token. |
| `chart.js` | `cssColor('accent')` so charts read the same tokens as the CSS; tooltip style. |

### 7.5 `src/data/` (fictional seed data)
| File | Purpose |
|---|---|
| `staffSeed.js` | Departments and staff (with shift days/hours, licence expiry). |
| `patientsSeed.js` | 40 fictional patients (MRNs, DOBs, payers). |
| `scheduleSeed.js` | Generates appointments (deterministic, never double-books) and invoices (payments, claims). |
| `clinicalSeed.js` | Visit notes and prescriptions. |
| `accessSeed.js` | Roles, settings, grants, access requests, audit events. |
| `index.js` | `getSeed()` builds everything once. |

### 7.6 `src/services/`
| File | Purpose |
|---|---|
| `apiClient.js` | Axios instance + `toApiError()` normaliser + response interceptor. |
| `queryClient.js` | TanStack Query defaults (30s fresh in demo mode, 5 minutes in Appwrite mode to save reads; 1 retry; no refetch on window focus). |
| `endpoints.js` | Proposed REST paths (a contract to agree with a backend; not a real backend). |
| `dataSource.js` | Reads `VITE_DATA_SOURCE`; exports `DATA_SOURCE` and `isAppwrite`. |
| `repositories/mockRepository.js` | localStorage-backed repository + `resetDemoData()`. |
| `repositories/apiRepository.js` | Axios-backed repository with the same interface. |
| `repositories/index.js` | Chooses mock, appwrite or api and exports one repository per entity. |
| `appwrite/schema.js` | Table definitions and row conversion/validation (+ `schema.test.js`). |
| `appwrite/access.js` | Role labels and table permission strings (+ `access.test.js`). |
| `appwrite/client.js` | Appwrite SDK client: `account`, `tablesDB`, `functions`. |
| `appwrite/appwriteRepository.js` | Repository for Appwrite tables. |
| `appwrite/appwriteAuth.js` | `restoreSession`, `signIn`, `signUp`, `signOut`, `friendlyAuthError`. |
| `appwrite/accountAdmin.js` | Calls the `manage-users` function: `listAccounts`, `assignRole`, `rejectAccount`. |

### 7.7 `src/hooks/`
| Hook | Purpose |
|---|---|
| `createEntityHooks.js` | Factory: `useList / useCreate / useUpdate / useRemove` with automatic cache invalidation. |
| `useEntities.js` | One set of hooks per entity (`patients`, `appointments`, `staff`, ...). |
| `useLookups.js` | Id → record maps (patient, staff, department) for showing names. |
| `useAuth.js`, `useToast.js` | Read the auth / toast context safely. |
| `useAudit.js` | `record(type, text, patientId)` writes an audit event as the current user. |
| `useSettings.js` | The single settings record + `save()`. |
| `usePagination.js` | Client-side paging that resets to page 1 when filters change (without an effect). |
| `useModalParam.js` | Keeps "create dialog open" in the URL (`?new=1`) so header buttons can deep-link into any page. |
| `useDismissable.js` | Close popovers on outside click / Escape. |
| `useIdleSignOut.js` | Auto sign-out after 15 minutes idle (if the security rule is on). |

### 7.8 `src/context/`
- `authContext.js` (the context object), `AuthProvider.jsx`, `toastContext.js`. `AuthProvider` holds `user`,
  `pendingAccount` (signed in but no role yet), `isLoading` (restoring the Appwrite session), `sessionEnded`, and the custom-role
  `preview`. It exposes `login` (demo), `loginWithPassword`, `register`, `checkApproval`, `logout`, `startPreview`,
  `exitPreview` and `can()`. It **clears the query cache** on every sign-in and sign-out so one user's data can never show for the next. Context objects live in separate files so provider files only export components
  (a fast-refresh requirement).

### 7.9 `src/components/ui/` (reusable building blocks)

| Component | Purpose |
|---|---|
| `Button` | Variants (primary, dark, secondary, outline, danger, ghost) and sizes. |
| `Field`, `Input`, `Select`, `Textarea` | Label + control + hint/error wiring with `aria-invalid` / `aria-describedby`. |
| `Badge`, `StatusBadge` | Coloured pills; `StatusBadge` reads a map from `constants/status.js`. |
| `Avatar` | Initials circle; same name → same colour. |
| `Card`, `CardHeader`, `ArrowLink` | White rounded cards and the corner arrow link. |
| `BarcodeMeter`, `StatTile` | The striped progress bar and statistic card from the design. |
| `SearchField`, `FilterPills`, `Tabs`, `Switch` | Search box, single-choice pills, pill tabs, toggle. |
| `Modal`, `ConfirmDialog` | Accessible dialog (focus trap, Escape, scroll lock, portal) and a confirm wrapper. |
| `DataTable` | TanStack Table v9 renderer with empty state and row click. |
| `Pagination` | "Showing 1-8 of 40" and prev/next. |
| `Loader`, `EmptyState`, `QueryBoundary` | Loading, empty and error handling. |

### 7.10 `src/components/layout/`
`DashboardLayout`, `Sidebar`, `Header`, `Breadcrumbs`, `PageHeader`, `GlobalSearch`, `NotificationMenu`, `Logo`,
`ThemeSync` (applies the accent token). The header contains a small `LiveClock` (real date and time, refreshed every 30 seconds).
The sidebar is sticky with its own scroll, 290px wide (300px on large screens), and nav labels never wrap.

### 7.11 `src/components/feedback/`
`ToastProvider` (toasts) and `ErrorMessage`.

### 7.12 `src/routes/`
| File | Purpose |
|---|---|
| `routeConfig.js` | Navigation list: path, label, icon, permission, header action. |
| `AppRoutes.jsx` | All routes, lazy-loaded pages, permission groups. |
| `ProtectedRoute.jsx` | Redirect to `/login` when signed out. |
| `PermissionRoute.jsx` | Show the "no access" page without the permission. |
| `NotFoundPage.jsx` | 404 inside the layout. |
| `AppRoutes.test.jsx` | The whole-app flow tests. |

### 7.13 `src/features/` (one folder per module)

```
features/<module>/
  pages/        route-level screens
  components/   pieces used only by this module
  utils/        pure logic + Zod schemas (+ tests)
  hooks/        module-specific hooks (only where needed)
```

| Module | Highlights |
|---|---|
| `auth` | `LoginPage` (tabs), `UnauthorizedPage`, `demoUsers.js`, `authSchemas.js` (sign-in and sign-up Zod schemas + tests), components `PasswordLoginForm`, `SignUpForm`, `PendingApproval` (+ `SignUp.test.jsx`). |
| `dashboard` | `DashboardPage` and nine cards; `utils/stats.js` computes every number. |
| `appointments` | `AppointmentsPage`, `AppointmentForm`, `AppointmentDetailsModal`, `WeekCalendar`, `WaitingRoomCard`, `OpenSlotsCard`; `scheduling.js`, `appointmentSchema.js`, `appointmentActions.js`. |
| `patients` | `PatientsPage`, `PatientProfilePage`, `PatientForm`, `PatientSummaryTab`, `AccessTab`, `RestrictedChart`; `usePatientAccess`, `patientSchema`. |
| `medical-records` | `MedicalRecordsTab`, `MedicalRecordForm`, `recordSchemas.js`. |
| `prescriptions` | `PrescriptionsTab`, `PrescriptionForm` (dynamic medication lines). |
| `doctors` | `DoctorsPage`, `DoctorProfilePage`, `ScheduleEditor`, `doctorStats.js`. |
| `staff` | `StaffPage`, `StaffForm`, `StaffDetailsModal`, `staffSchema.js`, `staffUtils.js`. |
| `departments` | `DepartmentForm`, `DepartmentDetailsModal`. |
| `billing` | `BillingPage`, `InvoiceDetailPage`, `InvoiceForm`, `PaymentForm`, `InvoiceDocument` (printable), `invoiceMath.js`, `invoiceSchema.js`. |
| `reports` | `ReportsPage`, `reportStats.js`. |
| `access` | `AccessPage`, `RoleForm`, `AccountApprovals` (Appwrite mode, Super Admin: approve / reject new accounts). |
| `settings` | `SettingsPage`. |

---

## 8. Key concepts with examples

### 8.1 Design tokens: change the colour once, the whole app follows

`src/styles/tokens.css`:
```css
:root {
  --color-accent: 11 127 69;                                   /* RGB channels, space separated */
  --color-accent-strong: color-mix(in srgb, rgb(var(--color-accent)) 75%, black);
  --color-accent-soft:   color-mix(in srgb, rgb(var(--color-accent)) 12%, white);
}
```
`tailwind.config.js` maps those to class names, so components write `bg-accent`, `bg-accent-soft`,
`text-accent-strong`. Nobody writes a hex value in a component.

Why **channels** (`11 127 69`) instead of `#0B7F45`? Tailwind can then add opacity: `bg-accent/20`.
Why `color-mix`? The soft/strong shades are **derived**, so changing one variable re-themes everything.

Charts use the same tokens: `stroke={cssColor('accent')}` → `rgb(var(--color-accent))`.
The Settings page writes the chosen colour to the settings record, and `ThemeSync` sets
`--color-accent` on `<html>`.

**Rule:** accent = brand (buttons, chart series, meters). Success / warning / danger / info = fixed meanings
(status badges). Do not mix them.

### 8.2 The repository pattern

```js
// every repository has the same shape
{ list(), get(id), create(data), update(id, changes), remove(id) }
```
`createMockRepository('patients')` loads from `localStorage` (or the seed on first run) and saves after each
change. `createApiRepository('/patients')` does `apiClient.get/post/patch/delete`.
`repositories/index.js` picks one. UI code only sees the interface.

### 8.3 TanStack Query in this project

```js
// hooks/createEntityHooks.js (simplified)
const useList = () => useQuery({ queryKey: [key], queryFn: () => repository.list() })
const useUpdate = () => useMutation({
  mutationFn: ({ id, changes }) => repository.update(id, changes),
  onSuccess: () => queryClient.invalidateQueries({ queryKey: [key] }),   // refresh everything using [key]
})
```
Usage: `const invoices = entities.invoices.useList()` → `invoices.data`, `invoices.isLoading`, `invoices.isError`.

Important habit: if you write `const list = query.data ?? []` and use `list` as a `useMemo`/`useEffect`
dependency, wrap it in `useMemo`, because `?? []` creates a **new array every render** (ESLint warns about this).

### 8.4 Forms: react-hook-form + Zod

```js
const schema = z.object({
  name: z.string().trim().min(2, 'Enter the full name'),
  dob: z.string().min(1, 'Enter the date of birth').refine(v => v <= today(), 'Date of birth cannot be in the future'),
})
const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues })

<Input label="Full name" error={errors.name?.message} {...register('name')} />
<form onSubmit={handleSubmit(onSubmit)} noValidate>
```
- `noValidate` turns off the browser's own bubbles so our messages show.
- **Dynamic lists** (invoice lines, medications) use `useFieldArray`.
- **Gotcha: array-level errors** (like "add at least one line", or our "total below paid") are stored under
  `errors.items.root.message`, not `errors.items.message`. Missing this made the invoice edit fail silently.
- **Gotcha: disabled inputs** are **not submitted** by react-hook-form (their value becomes `undefined`). For a
  locked field, show read-only text and keep the value in `defaultValues` instead of using `disabled`.
- **Cross-field rules** use `superRefine` (for example "due date not before issue date", appointment conflicts).

### 8.5 Appointment conflict prevention

`features/appointments/utils/scheduling.js`:

```js
timesOverlap(startA, durA, startB, durB)   // a < b + durB && b < a + durA
findConflict(appointments, candidate)       // same clinician OR same patient, same date, overlap, active status
isWithinShift(clinician, date, time, dur)   // working day + whole visit inside shift hours
openSlots(appointments, clinician, date)    // free half-hour starts
```
Details that matter:
- Only **active** statuses block (scheduled, confirmed, checked in, in consultation). Cancelled and no-show free the slot.
- Back-to-back visits (09:00-09:30 then 09:30-10:00) are allowed because the check is strict (`<`).
- When **editing / rescheduling**, the appointment's own id is ignored so it does not clash with itself.
- The form re-checks as you type (`useWatch` + `trigger`) and shows the free times as buttons.
- A real backend must repeat these checks, because browser validation can be bypassed.

### 8.6 Money maths

`features/billing/utils/invoiceMath.js`:
```js
lineTotal = round2(qty * unitPrice)
invoiceTotal = round2(sum of lines)
balanceDue = voided ? 0 : max(0, round2(total - paid))
invoiceStatus: void → paid (balance 0) → overdue (due date passed) → partially_paid → pending
```
`round2` avoids floating-point drift (`0.1 * 3 = 0.30000000000000004`). Status is **derived**, never stored, so it
can never disagree with the payments.

### 8.7 Computed statistics

`features/dashboard/utils/stats.js` and `reports/utils/reportStats.js` are pure functions of the data.
Nothing on a dashboard or report is hardcoded: change the data and the numbers change. Both read the same
appointments and invoices, so the dashboard and the reports always agree.

### 8.8 Role-based access (demo)

```js
can('receptionist', 'billing:view')   // false
```
Used in four places: route guards, the sidebar, header action button, and individual buttons.
Extra rules in the UI:
- **Doctors** only see their own patients and appointments (`usePatientAccess`, `scopeAppointments`).
- Opening a patient outside their care team shows **RestrictedChart**: with the "break-glass" rule on, they give a
  reason (audited) and continue; with it off, they can only request access.
- **Custom roles** (Access page): choose access levels, then **Preview** the app as that role.
  `permissionsForLevels()` converts levels to permissions and `AuthProvider` temporarily uses them.

Storage rule: only the demo user id (and role-preview permission names) go to `sessionStorage`. Never store
passwords, tokens or patient data in browser storage. In Appwrite mode the app stores **nothing**: the Appwrite SDK
manages the session.

In Appwrite mode the role comes from the user's Appwrite **label** (`superAdmin`, `administrator`, `doctor`,
`receptionist`, `billing`), read fresh from Appwrite whenever you sign in or reload. A role changed while you are signed in
shows after the next reload or sign-in. A signed-in account with **no** label is "pending approval" and sees nothing.

### 8.8b Cache hygiene between users
Cached query data belongs to ONE user. `AuthProvider` calls `queryClient.clear()` when a user signs in or out. A QA run caught
that, before this fix, a receptionist who signed in after a billing user could still see the billing cache.

### 8.9 URL-driven dialogs

The header button "New appointment" navigates to `/appointments?new=1`. The Appointments page reads that
query parameter (`useModalParam`) and opens its create dialog. One header, no prop drilling, and the dialog is
linkable.

### 8.10 Lazy loading

`AppRoutes.jsx` uses `React.lazy(() => import(...))` for each page and one `<Suspense>`, so the first screen
loads without downloading chart-heavy pages.

### 8.11 Accessible modal

`Modal.jsx`: rendered through `createPortal`, `role="dialog"`, `aria-modal`, labelled by its title, moves focus
inside, traps Tab, closes on Escape and backdrop click, locks body scroll, and restores focus when closed.

### 8.12 TanStack Table v9 (headless)

```js
const features = tableFeatures({})                        // core only; module scope = stable
const table = useTable({ features, columns, data, getRowId })
// we render <table> ourselves, using table.getHeaderGroups(), table.getRowModel().rows, <table.FlexRender cell={cell}/>
```
Columns are `{ id, header, cell: ({ row }) => ... }`. **Keep `columns` and `data` references stable**
(`useMemo`), or the table recomputes every render. Filtering, search and paging are done upstream
(`usePagination`), and the table only displays the current page.

### 8.13 Charts (Recharts)

`<ResponsiveContainer width="100%" height="100%">` inside a **fixed-height** wrapper, then
`AreaChart / LineChart / BarChart / PieChart`. Tests need a `ResizeObserver` stub (in `test/setup.js`) because
jsdom does not have one. Colours come from tokens via `cssColor()`.

### 8.14 CSV export safety

`utils/csv.js` quotes commas/quotes/newlines and prefixes cells starting with `= + - @` with `'`, preventing
"CSV injection" (spreadsheet formulas running when the file is opened).

### 8.15 Printing an invoice

`InvoiceDocument` is the printable layout; the Print button calls `window.print()`. Elements with the
`.no-print` class (sidebar, header, buttons) are hidden by `@media print` in `index.css`.

### 8.16 Responsive layout

- Mobile first, then `sm:`, `md:`, `lg:`, `xl:` breakpoints.
- Sidebar: collapsible on desktop, drawer below `lg`.
- Tables scroll **inside their card** (`overflow-x-auto`), not the page.
- **Grid gotcha:** a CSS grid column defaults to `min-content` width, so a wide child (long text, a wide table) can
  force the page to scroll sideways. Use `grid-cols-1` (which is `minmax(0, 1fr)`) and give cards `min-w-0`.

### 8.17 React rules the linter enforced

- Do not call impure functions during render (`Date.now()`, `Math.random()`); call them in event handlers or helpers.
- Do not mix component exports with constants/functions in one file (breaks fast refresh); move them to their own file.
- Keep hook dependency arrays honest; memoise values created with `?? []`.

---

## 9. Feature by feature: how each module works

### 9.1 Login (`features/auth`)
- **Demo mode:** shows five demo users. Choosing one calls `login(id)`. If "Two-step sign-in" is on in settings, it asks for a
  6-digit code (any six digits; demo only). A yellow note says it is a demo with no real security.
- **Appwrite mode:** a **Sign in / Sign up** tab switch. Sign in = email + password (Zod: valid email, 8+ characters).
  Sign up = Full name, Email, Password, Confirm password (8 to 64 characters, one letter, one number, passwords must match).
  There is deliberately **no role field**. Errors are translated by `friendlyAuthError` (409 "already exists", 401 "wrong email or
  password", 429 "too many attempts").
- A signed-in account with no role sees `PendingApproval`: "Your account is waiting for approval", with **Check again** (re-reads
  the account from Appwrite) and **Sign out**. It survives a page reload.
- `ProtectedRoute` sends signed-out users here and remembers where they were going (unless they just signed out).

### 9.2 Dashboard
- `DashboardPage` calls the data hooks once, computes everything with `useMemo(() => stats...)`, and renders cards.
- Cards are permission-aware: billing staff see money cards only; doctors see only their own visits.
- Clinic schedule: the last seven days; pick a date to see time slots; counts follow the selected date.

### 9.3 Appointments
- Tiles for the selected day; Day / Week / Upcoming; filters; pagination.
- Details dialog offers only valid next actions (`STATUS_ACTIONS`): scheduled → confirm / check in / cancel / no-show;
  checked in → start; in consultation → complete.
- Waiting room shows checked-in patients with minutes waited (demo clock minus check-in time).
- Open slots card lists free slots with a Book button that pre-fills the form.

### 9.4 Patients
- `usePatientAccess` decides which charts a user may open.
- Register / edit with validation (`patientSchema`): phone pattern, optional valid email, DOB not in the future.
- MRN is generated as the next six-digit number.
- Archive hides a patient (reversible). **Delete** is allowed only when no appointments or invoices refer to them
  (billing history must be kept); it also removes their notes and prescriptions.
- Tabs depend on permissions: Visit notes and Prescriptions need clinical permissions; Access needs access permission.

### 9.5 Visit notes and prescriptions
- Fictional data with a visible disclaimer: no advice, no automated diagnosis, no medication recommendations.
- Prescription form uses `useFieldArray` for medication lines.

### 9.6 Doctors
- Doctors are staff with the Physician role. Availability is derived from shift days/hours, leave and active status.
- `ScheduleEditor` toggles days and hours; bookings are only allowed inside those hours.

### 9.7 Staff and departments
- Licence badge rules: within 60 days = red "Expires…", within 120 days = amber "Renewal due…", else green.
- Department cards show on-shift counts. A department with staff cannot be deleted.
- Staff can be deactivated (hidden from bookings, history kept) or marked on leave.

### 9.8 Billing
- Invoice = items + payments + payer + claim status. Total, paid, balance and status are computed.
- Payment form blocks amounts above the balance.
- Editing cannot drop the total below the amount already paid.
- Void keeps the record (balance 0). Only voided invoices can be deleted.
- "Needs attention" is computed: rejected claims, most overdue invoice, completed visits without an invoice.

### 9.9 Reports
- One date range feeds all six reports. Each report has a chart and a table; CSV export uses the same table definition.

### 9.10 Access and audit
- Pending requests: approving a chart request creates a 7-day access grant.
- Security rules (two-step, auto sign-out, break-glass) are real settings that change app behaviour.
- Actions across the app write audit events through `useAudit`.
- **New accounts** card (Appwrite mode, Super Admin only): lists sign-ups with no role; choose a role, **Approve**, or
  **Reject** (confirmation, then the account is deleted). Both actions are audited. Details in section 17.
- Reading the audit log is Super Admin only; every staff role can add events.

### 9.11 Settings
- Accent colour (presets or hex), clinic name, and **Reset demo data** (restores seed data and signs you out).
  Reset is hidden in Appwrite mode, because it would only touch the browser, not the database.

---

## 10. Testing

### 10.1 Layers

| Layer | Files | What it proves |
|---|---|---|
| Unit tests of pure logic | `*.test.js` beside the code | Maths and rules are right (conflicts, invoices, stats, shifts, permissions, CSV). |
| Component test | `DataTable.test.jsx` | The TanStack v9 wrapper renders rows and clicks. |
| Data sanity | `seed.test.js`, a plausibility test in `stats.test.js` | Seed data is consistent and unbiased. |
| Flow tests | `routes/AppRoutes.test.jsx` | The real app works: login, role navigation, search/pagination, forms, conflicts, billing, access, regressions, switching users. |
| Auth tests | `AuthProvider.test.jsx`, `routeConfig.test.js`, `authSchemas.test.js`, `SignUp.test.jsx` | Sign-in state, redirect rules, sign-up validation (no role field, mismatch, duplicate email), the waiting screen. |
| Backend rule tests | `schema.test.js`, `access.test.js` | Every seed row fits the Appwrite schema; table permissions keep clinical, billing and audit data away from the wrong roles; a stranger who signs up gets nothing. |
| Function tests | `functions/manage-users/src/main.test.js` | The approval function refuses non-admins, never grants Super Admin, never edits a Super Admin or yourself, and only deletes unapproved accounts. Uses a mocked SDK. |

Current total: **18 test files, 128 tests**. All use local demo data (`VITE_DATA_SOURCE=mock` is forced in the Vitest config).

### 10.2 Testing Library habits

- Query like a user: `getByRole('button', { name: 'Save' })`, `getByLabelText(/Phone/)`. Avoid test ids and CSS classes.
- Use `findBy…` (async) for things that appear after loading; `queryBy…` to assert something is **absent**.
- Use `within(dialog)` to scope a query to a dialog.
- Reset state before each test (`resetDemoData()`, clear storage, `queryClient.clear()`).
- Set a signed-in user by writing the session id before rendering, to skip the login screen.

### 10.3 Commands

```bash
npm test            # run once
npm run test:watch  # re-run on change
npm run lint
npm run build
```

### 10.4 What tests cannot tell you

jsdom has no real layout. It cannot catch overflow, overlap or colour problems. That is why we also ran **manual browser
tests** with Claude in Chrome (`BROWSER_TEST_PROMPT.md` plus prompts for Appwrite mode and sign-up), which found the layout,
silent-failure and cache-leak bugs below. Mocked tests also cannot prove a real Appwrite call works: only a run against the
real project (and the live site) can.

---

## 11. Bugs we hit and what they taught us

| Bug | Cause | Lesson |
|---|---|---|
| Invoice edit failed silently | Array-level Zod errors live under `errors.items.root` | Always render array-level errors; test the failing path, not only the happy path. |
| Page scrolled sideways at 390px (dashboard, appointments, access) | Grid columns sized to their content | Use `grid-cols-1` and `min-w-0`; scroll wide tables inside their card. |
| "Reset demo data" kept you signed in | Only data was cleared, not the session | If a message promises something, test that exact promise. |
| "Up 469%" on a dashboard card | Seed data was much sparser for older dates | Bad test data creates "bugs" in correct code; make demo data statistically fair. |
| Duplicate invoice ids after changing seed density | Generated numbers grew into the numbers reserved for named invoices | Keep id ranges separate; a uniqueness test caught it. |
| Disabled `<select>` made validation fail | react-hook-form drops values of disabled inputs | Show locked values as text; keep the value in `defaultValues`. |
| Lint error `Date.now()` in render | Impure call in a component | Move it into a helper (`utils/id.js`). |
| Lint error exporting constants from a component file | Breaks fast refresh | One concern per file. |
| Conflict message only after pressing Book | Validation ran only on submit | Re-validate related fields when any of them changes (`useWatch` + `trigger`). |
| Charts ignored the accent colour | Used the fixed "success" colour | Separate brand colour from status colours. |
| Clinic schedule counts ignored the chosen date | Counts were computed for "today" only | Derive UI numbers from the **selected** state. |
| Tests timed out on first run | Lazy page + charts are slow in jsdom the first time | Raise the async timeout in test setup. |
| Whole test suite failed after adding Appwrite | `.env.local` said `VITE_DATA_SOURCE=appwrite`, so tests hit the real backend | Force `env: { VITE_DATA_SOURCE: 'mock' }` in the Vitest config. |
| Chrome tester saw mock mode | `VITE_DATA_SOURCE` was missing from `.env.local`, and the dev server needs a restart after env changes | Check env vars first; restart `npm run dev`. |
| Sidebar overflowed on short screens | Fixed-height sidebar with no scroll | Sticky wrapper with a height, and `overflow-y-auto` on the aside. |
| Vercel showed the demo login list | `VITE_*` variables were not present at **build** time | Add them in Vercel, then redeploy with the build cache off. |
| Vercel warned "remove the public prefix" | Variable created as type *Secret* with a `VITE_` name | `VITE_` values are public by design; use type **Config**. |
| Previous user's data visible after sign-out | TanStack Query cache survived sign-out | `queryClient.clear()` on sign-in and sign-out. |
| Next user redirected to the previous user's page | The saved "from" location was reused | `sessionEnded` flag and `allowedPath()`. |
| Audit log readable by every signed-in user | The table used the `users` role | Use label-based rules; only Super Admin can read; `access.test.js` forbids `("users")`. |
| Function deploy: "An API key cannot grant scopes it does not hold" | The deploy key lacked `users.read` and `users.write`, which the function itself needs | The deploy key needs those scopes as well as `functions.read` and `functions.write`. |
| Function deploy: `InputFile` undefined | In node-appwrite 32 it is exported from `node-appwrite/file` | Import it from there. |
| `tar` failed: "Cannot connect to C: resolve failed" | GNU tar treats `C:\...` in `-f` as a remote host | Use a relative archive name with `cwd`. |

---

## 12. How to add a new feature (recipe)

Example: add an **Inventory** module.

1. **Data shape.** Decide the fields (`id, name, quantity, reorderLevel`). Add seed rows in `src/data/` and expose
   them in `getSeed()` under `inventory`.
2. **Repository.** In `services/repositories/index.js` add
   `inventory: make('inventory', '/inventory')`.
3. **Hooks.** In `hooks/useEntities.js` add
   `export const inventory = createEntityHooks('inventory', repositories.inventory)`.
4. **Permissions.** Add `INVENTORY_VIEW` / `INVENTORY_WRITE` to `constants/permissions.js` and to the right roles.
5. **Business rules.** Put calculations (for example "low stock") in `features/inventory/utils/` as pure functions
   and write tests first.
6. **Validation.** A Zod schema in `features/inventory/utils/inventorySchema.js`.
7. **Form.** `InventoryForm.jsx` using `useForm` + `zodResolver`, `useToast`, and `useAudit`.
8. **Page.** `InventoryPage.jsx`: `QueryBoundary`, search + filters, `usePagination`, `DataTable`, `Pagination`, and
   the create modal via `useModalParam`.
9. **Route.** Add a lazy import and a guarded `<Route>` in `AppRoutes.jsx`.
10. **Navigation.** Add an entry in `routeConfig.js` (label, icon, permission, header action).
11. **Tests.** Unit tests for the utils; one flow test (open page, validate form, create item).
12. **Run** `npm run lint`, `npm test`, `npm run build`.

---

## 13. Moving to a real backend

> Appwrite is already integrated (section 16). This section is for building **your own** API instead.

1. Build an API that **enforces authentication and authorisation on every request** (the browser can never be trusted).
2. Agree the endpoints and update `services/endpoints.js`.
3. Set `VITE_DATA_SOURCE=api` and `VITE_API_BASE_URL=https://your-api`.
4. Replace the demo login with real authentication (for example secure, HTTP-only cookie sessions).
   Do not store tokens or patient data in `localStorage`.
5. Move the conflict checks, invoice status rules, audit logging and permission rules to the server
   (keep the client versions only for friendly messages).
6. Replace seed-driven demo behaviour (fixed clock, generated data) with real data.
7. Do a security and compliance review (privacy law, logging, retention, encryption, access reviews) before real patients.
8. Static hosting needs a rewrite rule that sends unknown paths to `index.html` so deep links such as
   `/patients/p-001` work.

---

## 14. Commands and troubleshooting

### Daily commands
```bash
npm run dev       # http://localhost:5173
npm test          # run all tests once
npm run lint      # code quality
npm run build     # production build into dist/
npm run preview   # serve the build locally

# Appwrite (need APPWRITE_API_KEY in .env.local; delete the key afterwards)
npm run appwrite:check      # offline validation, no key needed
npm run appwrite:setup      # create / update database, tables, permissions, seed, demo users
npm run appwrite:verify     # read-only health check
npm run appwrite:function   # deploy the manage-users function
```

### Common problems

| Symptom | Likely cause and fix |
|---|---|
| Old data after a code change | The browser still has the previous demo data. Settings → Reset demo data, or clear site storage. |
| `@/...` import not found in the editor | `jsconfig.json` missing/unsaved; restart the TS server. |
| Colours do not change | You wrote a hex colour in a component; use token classes (`bg-accent`). |
| Table re-renders constantly | Unstable `columns`/`data`; wrap in `useMemo`. |
| "Cannot call impure function during render" | Move `Date.now()` / `Math.random()` into a handler or helper. |
| Chart is empty or 0 height | The wrapper needs a fixed height (for example `h-[190px]`). |
| Tests fail with ResizeObserver errors | The stub in `src/test/setup.js` is missing. |
| A test cannot find an element | Use `findBy…` for async content, `within(...)` for dialogs, check the accessible name. |
| Wide page on mobile | A grid column is too wide: add `grid-cols-1` / `min-w-0`; wrap wide tables in `overflow-x-auto`. |
| Login page after refresh | Session is in `sessionStorage` and ends with the tab; sign in again. |
| `npm install` peer-dependency warnings | Check package versions with `npm view <pkg> peerDependencies`. |
| App is in demo mode though you want Appwrite | `VITE_DATA_SOURCE=appwrite` missing from `.env.local` (or Vercel); restart the dev server or redeploy. |
| "Invalid origin" / CORS on sign-in | The site's hostname is not an Appwrite **Web platform**. Add it (hostname only, no `https://`). |
| Signed in but every list is empty | Table permissions: the account has no role label, or you changed `access.js` and did not rerun `npm run appwrite:setup`. |
| "This account has no role" / waiting screen | Normal for a new sign-up. A Super Admin must approve it. |
| Approve button errors "account service is not available" | The function is not deployed or not Ready. Run `npm run appwrite:function`, check Functions > manage-users. |
| `npm run appwrite:*` says "Missing APPWRITE_API_KEY" | The line is absent or misspelled in `.env.local`. |
| Setup fails with 401 / missing scope | The API key lacks a scope. Create a key with the needed scopes. |
| Vercel build is fine but env values are ignored | They are baked at build time: redeploy (cache off) after changing them. |
| Deep link 404 on Vercel | `vercel.json` rewrite missing. |
| Header date differs from the Dashboard "Demo clock" | By design: header is the real clock, the data uses the fixed demo date (section 1). |

### Learning path (suggested order)

1. Read `src/main.jsx`, `App.jsx`, `routes/AppRoutes.jsx`.
2. Read `components/ui/Button.jsx`, `Field.jsx`, `Input.jsx`, `Modal.jsx`.
3. Read `services/repositories/mockRepository.js` and `hooks/createEntityHooks.js`.
4. Read one full feature: `features/patients/` (list, form, schema, profile).
5. Read the pure logic and its tests: `scheduling.js` + `scheduling.test.js`, `invoiceMath.js` + tests.
6. Read `routes/AppRoutes.test.jsx` to see how flows are tested.
7. Change the accent colour in `tokens.css`, add a field to the patient form, then add a small new module (section 12).

---

## 15. Glossary

| Term | Meaning |
|---|---|
| **Design token** | A named design value (colour, font) stored once and reused everywhere. |
| **Headless component** | Logic without markup (TanStack Table); you supply the HTML and CSS. |
| **Server state** | Data that lives on a server and is cached on the client (TanStack Query). |
| **Repository** | An object that hides where data comes from behind `list/get/create/update/remove`. |
| **Mutation** | An operation that changes data (create, update, delete). |
| **Query invalidation** | Marking cached data stale so it is fetched again after a change. |
| **Resolver** | Adapter that lets react-hook-form validate with a schema library. |
| **Schema** | A description of valid data (Zod). |
| **Route guard** | A component that redirects or blocks based on sign-in or permission. |
| **Context** | React feature for sharing a value with many components without passing props. |
| **Portal** | Rendering a component into another DOM place (modals go to `document.body`). |
| **Lazy loading** | Downloading code only when it is needed. |
| **MRN** | Medical record number, identifying a patient inside a clinic. |
| **Break-glass access** | Opening a restricted record in an emergency with a recorded reason. |
| **Audit trail** | A log of who did what and when. |
| **Seed data** | The starting dataset created when no saved data exists. |
| **Regression test** | A test added after a bug so it cannot silently return. |
| **jsdom** | A simulated browser used to run component tests in Node. |
| **CSV injection** | A spreadsheet-formula attack through cell contents; prevented by prefixing risky cells. |
| **BaaS** | Backend as a service (Appwrite): database, auth, permissions and functions without writing a server. |
| **Appwrite label** | A tag on a user that only server code can set. Used here as the role. |
| **Appwrite Function** | Small server-side program that runs on Appwrite; can hold privileges the browser must never have. |
| **API key (server key)** | A secret with chosen scopes for server-side scripts. Never in the browser, never in git, never on Vercel. |
| **Scope** | One permission on an API key (for example `users.write`). A key cannot grant scopes it does not hold. |
| **Platform (Appwrite)** | A website hostname allowed to talk to your project. Others are blocked (CORS). |
| **Pending account** | A signed-up user with no role yet; sees nothing until approved. |
| **Build-time variable** | A `VITE_` value copied into the code when the site is built; changing it needs a rebuild. |
| **Rewrite (Vercel)** | A rule that serves `index.html` for every path so client-side routes work on refresh. |
| **Preview deployment** | A Vercel build of a non-main branch with its own URL, for testing before release. |
| **Row security** | Appwrite option for per-row permissions. Off here: permissions are per table. |

---

## 16. Appwrite backend: how it was added

Because every screen talks to a **repository**, adding a real backend meant adding one more repository,
not rewriting screens.

### 16.1 New packages
| Package | Why |
|---|---|
| `appwrite` (web SDK) | Browser client: sign-in sessions and reading/writing rows as the signed-in user. Loaded lazily (`import('./client')`) so mock mode does not download it. |
| `node-appwrite` (dev) | Server SDK used by the `scripts/` files (setup, verify, deploy function) with a secret API key, and inside the `manage-users` function. Never shipped to the browser. |

### 16.2 New files
| File | Purpose |
|---|---|
| `src/services/dataSource.js` | `VITE_DATA_SOURCE` switch: `mock`, `appwrite` or `api`. |
| `src/services/appwrite/schema.js` | The data model (tables, columns, indexes) plus `toRowData`, `fromRow`, `validateEntity`. Shared by the script and the app. |
| `src/services/appwrite/access.js` | Server-side permission rules per table, built from the same `ROLE_PERMISSIONS`; role labels. |
| `src/services/appwrite/client.js` | The SDK client (endpoint + project id only; never a secret key). |
| `src/services/appwrite/appwriteRepository.js` | `list/get/create/update/remove` with the same interface as the mock repository; paged parallel reads; 401/403 on `list` becomes an empty list. |
| `src/services/appwrite/appwriteAuth.js` | Sign-in, sign-up, sign-out, restore session; converts an Appwrite account (labels, prefs) to `{ user, pending }`. |
| `src/features/auth/components/PasswordLoginForm.jsx` | Real email/password form used when `VITE_DATA_SOURCE=appwrite`. |
| `scripts/setup-appwrite.mjs` | Idempotent setup: database, tables, columns, indexes, permissions, seed, demo users. `--dry-run` validates without a network. |
| `scripts/verify-appwrite.mjs` | Read-only checks that the backend matches what the app expects. |

**Setup recipe (once).** 1) Create an Appwrite Cloud project. 2) Add a Web platform for `localhost`. 3) Put the endpoint, project id and
database id in `.env.local` with `VITE_DATA_SOURCE=appwrite`. 4) Create a short-lived API key with database and users scopes and put
it in `.env.local` as `APPWRITE_API_KEY`. 5) `npm run appwrite:check`, then `npm run appwrite:setup`, then `npm run appwrite:verify`.
6) Save the generated demo passwords from the git-ignored `.appwrite-demo-credentials.local.txt`. 7) **Delete the key** and its line.
Rerun setup only when `schema.js` or `access.js` changes. Setup is safe to repeat.

### 16.3 Key ideas
- **Schema in one place.** The script and the app use the same `TABLES` definition, and a test proves every seed row fits it
  (string lengths, ids, unknown fields). A mismatch fails in tests, not in production.
- **Nested data as JSON text.** Invoice items/payments and prescription items are stored as JSON strings in a text column,
  and `fromRow` parses them back. Booleans and arrays get safe defaults when Appwrite returns `null`.
- **Server-side permissions.** Each table has permission strings such as `read("label:doctor")`. Roles are Appwrite *labels*
  (set only by the server), so a user cannot grant themselves one. `settings` is readable by `any` so the login page can load.
- **Real authentication.** Appwrite sets a session; the app stores nothing itself. The user's role comes from their label and their
  `staffId` from account preferences.
- **Graceful denial.** If a role may not read a table, `list()` returns `[]` instead of throwing, so screens that role cannot see
  do not break shared pages like the dashboard.
- **Cost control.** Appwrite's free plan limits reads, so lists are cached 5 minutes (`staleTime`) in Appwrite mode, and the seed
  loads 30 days of history by default.
- **Secrets.** `VITE_` variables are bundled into the browser, so only the public endpoint and project id use that prefix. The API key
  is `APPWRITE_API_KEY` in a git-ignored `.env.local`, read only by the Node script.

### 16.4 What is still client-side
Doctor "own patients only", billing seeing minimal patient fields, appointment conflict checks and invoice rules. To make these
server-side, add more Appwrite Functions (server code that validates and writes) or row-level permissions. Role assignment is
already server-side (section 17).

---

## 17. Sign-up and account approval (Appwrite Function)

### 17.1 The idea
Self sign-up is fine for a staff app **only if nobody can pick their own role**. So: anyone may create an account, the account has
**no role label**, the server permissions give a role-less account nothing, and a Super Admin later assigns a role.

### 17.2 The flow
```
Sign up form  ──▶ Appwrite Account.create + session
                      │  (no label)
                      ▼
          "Waiting for approval" screen        (Check again / Sign out)
                      │
Super Admin: Access and audit > New accounts
                      │  Approve + choose role
                      ▼
   Appwrite Function "manage-users"  ── checks caller is superAdmin ──▶ sets the label + job title
                      │
New user: Check again / next sign-in ──▶ the app opens with that role's menu
```

### 17.3 Why a Function
A role is a label, and only code holding a **server API key** may change labels. That key must never reach the browser. An Appwrite
Function runs on the server; Appwrite gives it a temporary key (header `x-appwrite-key`) limited to the scopes in its settings
(`users.read`, `users.write`) and tells it who called (`x-appwrite-user-id`).

### 17.4 What the function does (`functions/manage-users/src/main.js`)
| Action | Rule |
|---|---|
| (every call) | Reject if not signed in (401); re-load the caller and reject unless they have `superAdmin` (403). |
| `list` | Return `pending` (no role label), `members`, and the roles that may be assigned. |
| `assign` | Allowed roles only: `administrator`, `doctor`, `receptionist`, `billing`. Never `superAdmin` (create those in the console). Refuses your own account, a Super Admin target, and unknown roles (including tricks like `toString`, via `Object.hasOwn`). Also sets the job title in prefs. |
| `reject` | Deletes only accounts that were never approved. |

Execute permission is `users` (any signed-in user may *call* it), and the code itself only serves Super Admins. A pending user
who calls it just gets 403.

### 17.5 The browser side
- `accountAdmin.js` wraps `functions.createExecution` and turns error responses into readable messages.
- `AccountApprovals.jsx` uses TanStack Query (`['accounts']`) and two mutations; it writes audit events and shows toasts.
- `AuthProvider` has `pendingAccount`, `register`, `checkApproval`. `appwriteAuth` returns `{ user, pending }` instead of throwing for
  role-less accounts (the old behaviour deleted the session and showed an error).

### 17.6 Deploying the function
1. Create an API key with `functions.read`, `functions.write` **and** `users.read`, `users.write` (a key cannot grant scopes it does not hold).
2. Put it in `.env.local` as `APPWRITE_API_KEY`.
3. `npm run appwrite:function` (creates or updates the function, uploads, waits for "Done").
4. Remove the line and **delete the key** in the console.
Check: Functions > manage-users shows the latest deployment **Ready**, scopes are only `users.read` and `users.write`.

### 17.7 Limits and next steps
- Free plan user cap: strangers can use up user slots. Reject spam promptly.
- No email verification yet (needs a verification page and mail setup).
- There is no **patient** role. A patient portal would need per-record permissions and is a separate project.
- Demo mode has no sign-up (it has no passwords).

---

## 18. Deploying: GitHub, Vercel and keeping Appwrite in sync

### 18.1 One-time setup
1. `git init`, commit, create an empty GitHub repository, `git remote add origin ...`, `git push -u origin main`.
   Check `git status` first: `.env.local` and `.appwrite-demo-credentials.local.txt` must **not** be listed.
2. Vercel: Add New Project > import the repository. Vite is detected; `vercel.json` sets the rest.
3. Settings > Environment Variables: add four variables, type **Config** (not Secret), environment Production:
   `VITE_DATA_SOURCE=appwrite`, `VITE_APPWRITE_ENDPOINT`, `VITE_APPWRITE_PROJECT_ID`, `VITE_APPWRITE_DATABASE_ID=carevia`.
   **Never add `APPWRITE_API_KEY` to Vercel.**
4. Redeploy with "Use existing Build Cache" **off** (variables are baked in at build time).
5. Appwrite console > Platforms > Add Web platform with the Vercel hostname only (for example `health-care-dashboard-ashen.vercel.app`).
   Keep `localhost` for development.
6. Hard refresh the live site. The login must show Email and Password, not a demo user list.

### 18.2 Every update afterwards
```
npm run lint && npm test && npm run build
git add . && git commit -m "Describe the change" && git push
```
A push to `main` publishes automatically. Other branches get a preview URL. To undo a bad release: Vercel > Deployments > pick an
older one > Promote to Production.

### 18.3 What changed, and what to do
| Change | Action |
|---|---|
| UI, pages, logic | `git push` only |
| Records created in the app | Nothing (they go straight to Appwrite) |
| New table or column (`schema.js`) | `npm run appwrite:setup`, `appwrite:verify`, **then** push (otherwise the live site writes a missing field) |
| Roles or permissions (`access.js`) | `npm run appwrite:setup`, `appwrite:verify`, then push |
| Function code | `npm run appwrite:function` |
| New demo user | `appwrite:setup` or create in the console and set a label |
| A `VITE_*` variable | Change in Vercel and redeploy (cache off) |
| New domain | Add it as an Appwrite Web platform |

For any server script: create a short-lived key, use it, **delete it**, remove the line from `.env.local`.

### 18.4 Hosting limits worth knowing
Appwrite free plan: limited reads per month and a user cap, so lists are cached for 5 minutes and the seed loads 30 days of
history. Vercel free (hobby) is for personal and non-commercial use.

---

## 19. Small UI decisions worth knowing

- **Live clock.** `Header.jsx` has a `LiveClock` that uses `new Date()` and updates every 30 seconds (cleaned up in the effect). The time shows
  from the `xl` breakpoint up; below `md` the whole pill is hidden. It is separate from the fixed demo clock used for data.
- **Sidebar width.** 290px (`lg`) and 300px (`xl`) so "Staff and departments" fits on one line; labels use `whitespace-nowrap`. The mobile drawer
  is separate and 290px. Collapsed width is 88px.
- **Day / night mode and background presets.** All colours are tokens, so night mode is just a second set of token values:
  `tokens.css` has `:root[data-theme='dark']` (inside `@media screen`, so printed invoices stay light) and background presets
  `:root[data-bg='sand' | 'mint' | 'lavender']` (each with a night variant). The "soft" shades mix into the card surface and the "strong" shades
  into `--tone-contrast` (black by day, white by night), so badges adapt automatically. `utils/appearance.js` is a tiny store that sets
  `data-theme` and `data-bg` on `<html>` and saves the choice in `localStorage` **per device** (a personal preference; the accent stays shared
  in the database). `hooks/useAppearance.js` exposes it, `ThemeSync` applies it (and follows the device when set to System), a script in
  `index.html` applies it before first paint (no flash), the header has a sun/moon button, and Settings > Appearance has Mode and Background.
  Rule that came with it: never write `text-white` on `bg-ink` (ink turns light at night); use `text-surface`. Chart tooltips use the same tokens.
  To add a background: one CSS pair in `tokens.css` plus one entry in `BACKGROUNDS`.
- **Login tabs.** Two pill buttons with `role="tablist"`/`role="tab"` and `aria-selected`; the heading changes between "Sign in to Carevia" and
  "Create your account".
- **Forms.** Sign-up reuses `Input` with `hint` and `error`, `autoComplete="new-password"`, and a disabled button with "Creating account…" while sending.
- **Responsive rules.** `grid-cols-1` and `min-w-0` on grids and cards, wide tables scroll inside their card, and the date pill hides on small screens.

---

## 20. Security checklist

- [ ] Only the four public `VITE_*` values are in Vercel; no API key is on Vercel.
- [ ] `.env.local` and `.appwrite-demo-credentials.local.txt` are git-ignored and were never committed.
- [ ] No API key is left in Appwrite once a script has finished (delete `carevia-setup` and `carevia-function-deploy`). Any key that was pasted into
      a chat or shared anywhere must be deleted.
- [ ] Demo passwords were rotated if shared (`node scripts/setup-appwrite.mjs --reset-passwords`).
- [ ] The function's scopes are only `users.read` and `users.write`.
- [ ] Table permissions follow `access.js`: clinical data to clinical roles, invoices to billing roles, audit log readable only by Super Admin, no rule uses "any signed-in user".
- [ ] The Vercel hostname is a Web platform; unknown hostnames are not.
- [ ] QA test accounts created during testing were deleted.
- [ ] Nobody enters real patient data. This is a portfolio demo, not a compliant system.
