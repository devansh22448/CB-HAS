# AWS Infrastructure Setup

This section documents the AWS setup completed for the Hospital Appointment System. The screenshots below are the actual AWS console screenshots.

## 1. IAM Security – MFA Enabled

The IAM dashboard screenshot shows:
- Root user MFA is enabled.
- Root user has no active access keys.
- AWS security recommendations count is 0.

![IAM MFA enabled](assets/iam-mfa.png)

## 2. Amazon S3 Bucket Created

The S3 screenshot shows that the following bucket was successfully created:
- **Bucket name:** `hospital-appointment-assets-2026-266868108288-ap-south-1-an`
- **AWS Region:** Asia Pacific (Mumbai) – `ap-south-1`
- **Bucket type:** General purpose

The bucket was configured with Block Public Access enabled and default SSE-S3 encryption during creation. No sample file upload is shown in this screenshot.

![S3 bucket created](assets/s3-bucket.png)

## 3. Amazon EC2 Instance

The EC2 screenshot shows the instance created for the project:
- **Instance name:** Hospital-Appointment-Server
- **Instance type:** `t3.micro`
- **AWS Region:** Asia Pacific (Mumbai) – `ap-south-1`
- **Instance state in screenshot:** Stopped

The instance was launched using Ubuntu Server 24.04 LTS (64-bit x86) with an 8 GiB gp3 root volume. It is stopped currently; the screenshot does not show an active application deployment.

![EC2 instance stopped](assets/ec2-stopped.png)

## Hospital Management API

This Express API uses MySQL for account storage. Use Node.js 18 or later, copy
`.env.example` to `.env`, and set the real `DATABASE_URL`, `JWT_SECRET` (at
least 32 characters), and `ADMIN_BOOTSTRAP_KEY` in `.env`. Never commit `.env`
or share its secrets in chat. Install dependencies and start the API:

```sh
Copy-Item .env.example .env
npm install
npm start
```

The codebase uses native ES modules (`import`/`export`) and separates HTTP
routes from request handling:

- `src/routes/` defines API endpoints and middleware order.
- `src/controllers/` handles request validation, database operations, and
  responses.
- `src/middleware/` contains authentication and role authorization.
- `src/constants/` and `src/utils/` hold shared roles and auth helpers.
- `src/validators/` contains request input validation.
- `src/db.js` configures the MySQL pool and initializes the hospital tables.

On startup the API creates missing tables for users, doctor profiles,
appointments, prescriptions, and invoices. The server listens on port `3000`
by default; set `PORT` to change it. `GET /` and `GET /health` provide service
status.

### Authentication endpoints

- `POST /api/auth/register` creates a patient account. Public callers cannot
  choose their own role.
- `POST /api/auth/login` authenticates a patient, doctor, or admin and returns a
  signed bearer token.
- `GET /api/auth/me` returns the authenticated user's profile and role.
- `POST /api/auth/bootstrap-admin` creates the first admin only. Supply
  `x-admin-bootstrap-key` matching `ADMIN_BOOTSTRAP_KEY`. It is one-time and
  returns `409` once an admin exists.
- `GET /api/admin/users`, `POST /api/admin/users`, and
  `PATCH /api/admin/users/:userId/role` require an admin token. Any newly
  created account defaults to patient. An admin can promote an existing patient
  to doctor with `{"role":"doctor"}`; direct doctor creation and role changes by
  non-admins are rejected.
- `GET /api/doctors` and `GET /api/doctors/:doctorId` list doctor profiles for
  authenticated users. Admins maintain a doctor's profile with
  `PUT /api/admin/doctors/:doctorId/profile`.
- `POST /api/appointments` lets a patient book a future appointment. Admins may
  book for a patient by including `patientId`. `GET /api/appointments` returns
  all appointments to admins, only the patient's own to patients, and only the
  doctor's own to doctors. Use `GET /api/appointments/:appointmentId` for a
  single appointment. Patients can cancel pending/confirmed appointments;
  doctors manage their appointments through pending → confirmed → completed,
  with cancellation allowed before completion. Exact doctor/time duplicates
  are rejected.
- `POST /api/appointments/:appointmentId/prescriptions` allows only the
  assigned doctor to record a prescription after the appointment is completed.
  Include clinician-authored medicine names, instructions, and quantities.
  `GET /api/appointments/:appointmentId/prescriptions` is scoped to the
  appointment's patient or doctor (admins can also access it). This API does
  not diagnose, select medicines, or generate dosage instructions.
- `GET /api/billing` lets patients see only their own invoices; admins can see
  all invoices. Admins can create an invoice for a completed appointment with
  `POST /api/billing` and mark an unpaid invoice paid or void using
  `PATCH /api/billing/:invoiceId/status`. This records billing status only; it
  does not process payments.

Send tokens in the `Authorization: Bearer <token>` header. Passwords are
hashed with bcrypt and tokens expire after one hour. The database URI and keys
are loaded from environment variables, not source files.

### Synthetic demo data

After setting `DATABASE_URL` and a local-only `DEMO_PASSWORD` (12 to 72 bytes)
in `.env`, run:

```sh
npm run seed:demo
```

The seed script refuses to run with `NODE_ENV=production` and creates fictional
accounts at `admin.demo@example.test`, `patient.demo@example.test`, and
`doctor.demo@example.test`, all using the configured `DEMO_PASSWORD`. It adds a
synthetic doctor profile, completed appointment, clinician-authored example
prescription, and unpaid invoice. The script is idempotent and does not reset
existing account passwords. Do not use demo data in production.

Run the API tests with:

```sh
npm test
```
