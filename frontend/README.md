# Careflow frontend — first milestone

This directory contains the React/Vite frontend for authentication and the three role dashboards. The Express backend and database schema remain unchanged.

## Requirements

- Node.js 18 or newer
- The existing Hospital Management API running locally on port 3000 (or another URL set in `BACKEND_URL`)

## Run locally

From this directory:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

The development server is Vite, normally at `http://localhost:5173`. Its `/api` proxy forwards requests to `BACKEND_URL`, defaulting to `http://localhost:3000`. Start the API separately from the repository root with its configured `.env`.

The API also needs its own root `.env`: copy the repository-root `.env.example` to `.env` and set valid `DATABASE_URL` and `JWT_SECRET` values before starting it. Without a running, configured API and reachable MySQL database, login and registration cannot complete. Keep these secrets local; do not put backend secrets in `frontend/.env` or `VITE_*` variables.

For a production build, run `npm run build` and serve `dist/`. By default the frontend expects `/api` on the same origin; configure the hosting reverse proxy to forward `/api` to the backend. `VITE_API_BASE_URL` can instead set an API base URL at build time. The existing API does not configure CORS, so a separate cross-origin deployment needs a same-origin proxy or backend CORS configuration (the backend is intentionally not changed here).

## Verified API integration map

All paths below are relative to `/api`. Protected requests send `Authorization: Bearer <token>`. The frontend stores the short-lived token in `sessionStorage`, revalidates the account through `/auth/me` on reload, and clears the session on authenticated `401` responses.

| Frontend use | Method and path | Backend behavior |
| --- | --- | --- |
| Sign in | `POST /auth/login` | Accepts email/password; responds with `{ user, token }`. |
| Patient sign-up | `POST /auth/register` | Creates a patient only; responds with `{ user, token }`. |
| Restore / verify session | `GET /auth/me` | Returns `{ user }`, including the current `role`. |
| Admin dashboard account summary and list | `GET /admin/users` | Admin-only; returns `{ users }`. |
| All role dashboards appointment summary | `GET /appointments` | Returns `{ appointments }`, scoped by backend role. |
| Doctor dashboard profile | `GET /doctors/:doctorId` | Authenticated; returns `{ doctor }` for the requested doctor ID. |
| Patient dashboard invoices | `GET /billing` | Patient-only; returns `{ invoices }`. |

Authenticated dashboards derive counts and summaries only from API responses. The development preview below shows no fabricated records or statistics. Appointment viewing is read-only in this milestone.

## Development-only dashboard preview

Run the Vite development server and open `/__preview` to choose a role, or use `/__preview/admin`, `/__preview/doctor`, and `/__preview/patient` directly. The preview routes are included only when `import.meta.env.DEV` is true and are absent from production routing.

Preview mode is for visual testing only: it does not set or persist an authenticated user, does not call the API, and does not grant access to protected `/dashboard/*` routes. It clearly marks the page as a development preview and shows live metrics/profile/activity as unavailable. Use the sidebar role links to switch layouts.

## Backend-supported account provisioning and gaps

- Public self-registration is patient-only. Admin and doctor users can sign in once provisioned by the backend.
- Initial admin setup is available only through `POST /auth/bootstrap-admin`, which requires the server-side `ADMIN_BOOTSTRAP_KEY` in `x-admin-bootstrap-key`. This secret must not be shipped to a browser, so the frontend intentionally does not expose admin bootstrap.
- The backend allows an admin to promote a patient to doctor and update doctor profiles, but the milestone dashboard is read-only and does not add account-management forms.
- The admin controller has invoice listing logic, but the billing router restricts `GET /billing` to patients. As a result, admin invoice dashboard data is not available to this frontend.
- The backend currently has no dedicated profile-edit or dashboard-statistics endpoint. Profile identity comes from `/auth/me`; visible counts are computed from returned users and appointments.
- The backend does not enable CORS. For deployments on different origins, provide a same-origin `/api` reverse proxy; no backend files were modified to add CORS.

## Scope and verification

Only sign-in, patient registration, protected role routes, session logout, account/profile display, and read-only dashboard summaries are included. Appointment booking, discovery, calendars, scheduling, and appointment management are outside this milestone.

Login and patient registration UI, request payloads for the existing API, client-side validation, loading states, retained form values on failure, and connection/server error messages are implemented. Successful login/registration and live protected dashboard data require the backend and database to be available; these could not be verified while database configuration is pending. No fake authentication success is used.

From this directory, `npm run build` validates the frontend production bundle. From the repository root, `npm test` runs the existing backend API tests.
