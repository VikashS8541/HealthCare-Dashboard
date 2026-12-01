# Carevia: Healthcare Management Dashboard

A React admin dashboard for a clinic or hospital: patients, appointments, doctors,
staff and departments, medical records, prescriptions, billing, reports, and
role-based access with an audit trail.

> **Frontend demo.** All data is fictional. Sign-in, roles and permissions are
> simulated in the browser and provide **no real security**. A real deployment
> needs a secured backend that enforces authorization on every request, plus
> legal/compliance review. This project makes no HIPAA, GDPR or similar claims.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit + flow tests (Vitest, React Testing Library)
npm run lint       # ESLint
npm run build      # production build
```

## Demo sign-in

Pick a user on the login screen (no passwords). With "Two-step sign-in" on,
enter any 6 digits.

| User | Role | Can open |
|---|---|---|
| Samir Qureshi | Super Admin | everything, including Access and audit |
| Nadia Grant | Hospital Administrator | everything except Access and audit |
| Dr. Helen Ellis | Doctor | own appointments and patients, clinical notes, prescriptions |
| Rhea Kapoor | Receptionist | patients (no clinical tabs), appointments, doctors |
| Owen Castillo | Billing Staff | billing, reports |

The demo clock is fixed to **30 November 2026, 10:26** so the data matches the
design (`src/constants/demo.js`).

## Re-theming

All colours live in [src/styles/tokens.css](src/styles/tokens.css). Change
`--color-accent` (RGB channels) and every soft/strong shade, chart and badge
follows. You can also change it live in **Settings**. The font is Urbanist from
Google Fonts (`index.html`, `--font-sans`).

## Structure

```
src/
  components/ui/        Button, Input, Select, Modal, Badge, DataTable (TanStack Table v9), Pagination, ...
  components/layout/    Sidebar, Header, Breadcrumbs, DashboardLayout, GlobalSearch, NotificationMenu
  components/feedback/  ToastProvider, ErrorMessage
  features/<module>/    pages, components, utils for: auth, dashboard, appointments, patients,
                        doctors, staff, departments, medical-records, prescriptions, billing,
                        reports, access, settings
  services/             apiClient (Axios), queryClient, endpoints, repositories/
  hooks/ context/       data hooks (TanStack Query), auth + toast context
  routes/               route table, ProtectedRoute, PermissionRoute
  constants/ utils/     statuses, permissions, dates, money, CSV
  data/                 fictional seed data (deterministic)
```

### Data flow

`Page -> TanStack Query hook (hooks/useEntities.js) -> repository -> mock or API`.
Pages never touch `localStorage`. `services/repositories/mockRepository.js` is the
only place that stores demo entities (fictional only). Set `VITE_DATA_SOURCE=api`
and `VITE_API_BASE_URL` to use `apiRepository.js` instead; the UI does not change.
`services/endpoints.js` is a *proposed* contract, not an existing backend.

Business rules live in pure, tested functions: `appointments/utils/scheduling.js`
(conflicts, shifts, open slots), `billing/utils/invoiceMath.js` (totals, status),
`dashboard/utils/stats.js` and `reports/utils/reportStats.js` (all figures are
computed from the data, never hardcoded).

## What is simulated

- Authentication, roles, break-glass access and the audit log run in the browser.
  Real systems must do this on the server for every request.
- Scheduling conflict checks and form validation also need to be repeated on a backend.
- Payments are only recorded; no payment processing exists.
- Only the signed-in demo user id is kept in `sessionStorage`. No passwords or tokens.
- "Reset demo data" in Settings restores the original fictional data.

## Deployment note

This is a single-page app using `BrowserRouter`. Static hosts need a rule that
rewrites unknown paths to `index.html` so deep links such as `/patients/p-001` work.

## Appwrite backend (optional)

The app can use [Appwrite](https://appwrite.io) as its real backend: data in Appwrite
Databases, real email/password sign-in, and permissions enforced **by the server**
(roles are Appwrite user labels). The default stays the browser-only demo.

| `VITE_DATA_SOURCE` | Data | Sign-in |
|---|---|---|
| `mock` (default) | browser `localStorage`, fictional | pick a demo user, no security |
| `appwrite` | Appwrite tables | Appwrite Auth (email + password) |

### One-time setup

1. In the Appwrite console create a project, add a **Web platform** for `localhost`
   (and later your deployed domain), then create an **API key** (Overview > Integrations > API keys)
   with scopes for databases, tables, columns, indexes, rows and users.
2. Create `.env.local` (git-ignored; copy from `.env.example`):
   ```
   VITE_APPWRITE_ENDPOINT=https://sgp.cloud.appwrite.io/v1
   VITE_APPWRITE_PROJECT_ID=<your project id>
   VITE_APPWRITE_DATABASE_ID=carevia
   APPWRITE_API_KEY=<the secret key>      # only used by the setup script, never bundled
   ```
3. Check everything locally first (no network, no key needed):
   `npm run appwrite:check`
4. Create the database, tables, columns, indexes, permissions, seed data and the five demo users:
   `npm run appwrite:setup` (safe to re-run; `--reseed`, `--reset-passwords`, `--history-days=N` are available).
   New demo passwords are printed once and saved to `.appwrite-demo-credentials.local.txt` (git-ignored).
5. Add `VITE_DATA_SOURCE=appwrite` to `.env.local`, restart `npm run dev`, sign in with a demo account.
6. Delete the API key in the console when you no longer need the script.

### What the backend enforces
Table permissions come from `src/services/appwrite/access.js` (derived from the same role/permission
table the UI uses). For example, billing staff cannot read medical records and nobody can edit or delete
audit events, no matter what the browser sends.

### Known limits
- Per-patient scoping for doctors ("own patients only") and billing staff seeing only the patient fields
  they need are still UI rules; making them server-side needs Appwrite Functions or row-level permissions.
- Appointment conflict checks and invoice rules still run in the browser (Appwrite Functions are the next step).
- Free plan: 500K reads a month. Lists are cached for 5 minutes in Appwrite mode and the seed loads
  30 days of history by default.
- Keep all data fictional. This project makes no HIPAA, GDPR or similar compliance claim.
