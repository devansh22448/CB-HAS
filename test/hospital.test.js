import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createApp } from "../src/app.js";
import { createToken } from "../src/utils/auth.js";

class ClinicPool {
  constructor() {
    this.users = [
      { id: 1, name: "Synthetic Admin", role: "admin" },
      { id: 2, name: "Synthetic Patient", role: "patient" },
      { id: 3, name: "Synthetic Doctor", role: "doctor" },
      { id: 4, name: "Other Synthetic Patient", role: "patient" },
    ];
    this.appointments = [];
    this.prescriptions = [];
    this.items = [];
    this.invoices = [];
    this.nextAppointmentId = 1;
    this.nextPrescriptionId = 1;
    this.nextInvoiceId = 1;
  }

  async execute(sql, parameters = []) {
    if (sql.includes("SELECT u.id, u.name, p.specialty")) {
      return [[{
        id: 3,
        name: "Synthetic Doctor",
        specialty: "General Practice",
        department: "Primary Care",
        bio: "Synthetic test profile",
        consultation_fee: "50.00",
      }]];
    }

    if (sql.includes("SELECT id FROM users WHERE id = ? AND role = 'doctor'")) {
      return [this.users.filter(
        (user) => user.id === Number(parameters[0]) && user.role === "doctor",
      )];
    }
    if (sql.includes("SELECT id FROM users WHERE id = ? AND role = 'patient'")) {
      return [this.users.filter(
        (user) => user.id === Number(parameters[0]) && user.role === "patient",
      )];
    }

    if (sql.startsWith("INSERT INTO appointments")) {
      const [patientId, doctorId, appointmentAt, reason] = parameters;
      if (this.appointments.some((appointment) =>
        appointment.doctor_id === Number(doctorId) &&
        new Date(appointment.appointment_at).getTime() === new Date(appointmentAt).getTime() &&
        appointment.status !== "cancelled"
      )) {
        const error = new Error("Appointment slot conflict");
        error.code = "ER_DUP_ENTRY";
        throw error;
      }
      const appointment = {
        id: this.nextAppointmentId++,
        patient_id: Number(patientId),
        doctor_id: Number(doctorId),
        appointment_at: appointmentAt,
        reason,
        status: "pending",
        created_at: new Date(),
        updated_at: new Date(),
      };
      this.appointments.push(appointment);
      return [{ insertId: appointment.id }];
    }

    if (sql.startsWith("UPDATE appointments SET status")) {
      const [status, appointmentId, scopeId] = parameters;
      const appointment = this.appointments.find((item) => {
        if (item.id !== Number(appointmentId)) return false;
        if (sql.includes("patient_id = ?")) {
          return item.patient_id === Number(scopeId) &&
            ["pending", "confirmed"].includes(item.status);
        }
        if (sql.includes("doctor_id = ?")) {
          if (sql.includes("status = 'pending'")) {
            return item.doctor_id === Number(scopeId) && item.status === "pending";
          }
          if (sql.includes("status = 'confirmed'")) {
            return item.doctor_id === Number(scopeId) && item.status === "confirmed";
          }
          return item.doctor_id === Number(scopeId) &&
            ["pending", "confirmed"].includes(item.status);
        }
        return true;
      });
      if (!appointment) return [{ affectedRows: 0 }];
      appointment.status = status;
      return [{ affectedRows: 1 }];
    }

    if (sql.includes("FROM appointments a")) {
      let matches = [...this.appointments];
      let parameterIndex = 0;
      if (sql.includes("a.id = ?")) {
        matches = matches.filter((item) => item.id === Number(parameters[parameterIndex++]));
      }
      if (sql.includes("a.patient_id = ?")) {
        matches = matches.filter((item) => item.patient_id === Number(parameters[parameterIndex++]));
      }
      if (sql.includes("a.doctor_id = ?")) {
        matches = matches.filter((item) => item.doctor_id === Number(parameters[parameterIndex++]));
      }
      return [matches.map((item) => ({
        ...item,
        patient_name: this.users.find((user) => user.id === item.patient_id).name,
        doctor_name: this.users.find((user) => user.id === item.doctor_id).name,
      }))];
    }

    if (sql.includes("SELECT id, doctor_id, status FROM appointments")) {
      return [this.appointments.filter((item) => item.id === Number(parameters[0]))];
    }
    if (sql.includes("SELECT id, patient_id, status FROM appointments")) {
      return [this.appointments.filter((item) => item.id === Number(parameters[0]))];
    }

    if (sql.startsWith("INSERT INTO prescriptions")) {
      const [appointmentId, authoredBy, notes] = parameters;
      const prescription = {
        id: this.nextPrescriptionId++,
        appointment_id: Number(appointmentId),
        authored_by: Number(authoredBy),
        notes,
        created_at: new Date(),
      };
      this.prescriptions.push(prescription);
      return [{ insertId: prescription.id }];
    }

    if (sql.startsWith("INSERT INTO prescription_items")) {
      const [prescriptionId, name, instructions, quantity] = parameters;
      const medicine = {
        id: this.items.length + 1,
        prescription_id: Number(prescriptionId),
        name,
        instructions,
        quantity,
      };
      this.items.push(medicine);
      return [{ insertId: medicine.id }];
    }

    if (sql.includes("FROM prescriptions p")) {
      const [appointmentId, scopedUserId] = parameters;
      const appointment = this.appointments.find((item) => item.id === Number(appointmentId));
      if (!appointment) return [[]];
      if (sql.includes("a.patient_id = ?") && appointment.patient_id !== Number(scopedUserId)) return [[]];
      if (sql.includes("a.doctor_id = ?") && appointment.doctor_id !== Number(scopedUserId)) return [[]];
      return [this.prescriptions.filter((item) => item.appointment_id === Number(appointmentId))];
    }

    if (sql.includes("FROM prescription_items")) {
      return [this.items
        .filter((item) => item.prescription_id === Number(parameters[0]))
        .map(({ id, name, instructions, quantity }) => ({ id, name, instructions, quantity }))];
    }

    if (sql.startsWith("INSERT INTO invoices")) {
      const [appointmentId, patientId, amount, dueAt] = parameters;
      const invoice = {
        id: this.nextInvoiceId++,
        appointment_id: Number(appointmentId),
        patient_id: Number(patientId),
        amount,
        status: "unpaid",
        due_at: dueAt,
        paid_at: null,
        created_at: new Date(),
      };
      this.invoices.push(invoice);
      return [{ insertId: invoice.id }];
    }

    if (sql.startsWith("UPDATE invoices SET status")) {
      const [status, , invoiceId] = parameters;
      const invoice = this.invoices.find(
        (item) => item.id === Number(invoiceId) && item.status === "unpaid",
      );
      if (!invoice) return [{ affectedRows: 0 }];
      invoice.status = status;
      invoice.paid_at = status === "paid" ? new Date() : null;
      return [{ affectedRows: 1 }];
    }

    if (sql.includes("FROM invoices i")) {
      let matches = [...this.invoices];
      if (sql.includes("WHERE i.id = ?")) {
        matches = matches.filter((item) => item.id === Number(parameters[0]));
      } else if (sql.includes("WHERE i.patient_id = ?")) {
        matches = matches.filter((item) => item.patient_id === Number(parameters[0]));
      }
      return [matches.map((item) => ({
        ...item,
        patient_name: this.users.find((user) => user.id === item.patient_id).name,
      }))];
    }

    throw new Error(`Unexpected SQL in clinic test: ${sql}`);
  }

  async getConnection() {
    return {
      execute: this.execute.bind(this),
      beginTransaction: async () => {},
      commit: async () => {},
      rollback: async () => {},
      release() {},
    };
  }
}

const jwtSecret = "clinic-test-secret-at-least-thirty-two-characters";
const pool = new ClinicPool();
const app = createApp({ pool, jwtSecret, adminBootstrapKey: "unused" });
const patientToken = createToken({ id: 2, role: "patient" }, jwtSecret);
const otherPatientToken = createToken({ id: 4, role: "patient" }, jwtSecret);
const doctorToken = createToken({ id: 3, role: "doctor" }, jwtSecret);
const adminToken = createToken({ id: 1, role: "admin" }, jwtSecret);
let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("doctor directory and appointment booking are role-scoped", async () => {
  const doctorsResponse = await fetch(`${baseUrl}/api/doctors`, {
    headers: { authorization: `Bearer ${patientToken}` },
  });
  assert.equal(doctorsResponse.status, 200);
  assert.equal((await doctorsResponse.json()).doctors[0].id, 3);

  const appointmentAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const booking = await fetch(`${baseUrl}/api/appointments`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${patientToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      doctorId: 3,
      appointmentAt,
      reason: "Synthetic test visit",
    }),
  });
  const bookingBody = await booking.json();
  assert.equal(booking.status, 201);
  assert.equal(bookingBody.appointment.status, "pending");

  const conflict = await fetch(`${baseUrl}/api/appointments`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${patientToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      doctorId: 3,
      appointmentAt,
      reason: "Duplicate synthetic visit",
    }),
  });
  assert.equal(conflict.status, 409);

  const doctorAppointments = await fetch(`${baseUrl}/api/appointments`, {
    headers: { authorization: `Bearer ${doctorToken}` },
  });
  assert.equal((await doctorAppointments.json()).appointments.length, 1);

  const otherPatientView = await fetch(
    `${baseUrl}/api/appointments/${bookingBody.appointment.id}`,
    { headers: { authorization: `Bearer ${otherPatientToken}` } },
  );
  assert.equal(otherPatientView.status, 404);

  const patientCannotComplete = await fetch(
    `${baseUrl}/api/appointments/${bookingBody.appointment.id}/status`,
    {
      method: "PATCH",
      headers: {
        authorization: `Bearer ${patientToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ status: "completed" }),
    },
  );
  assert.equal(patientCannotComplete.status, 400);
});

test("doctor-authored prescriptions and admin billing work for completed visits", async () => {
  const appointment = pool.appointments[0];
  const markConfirmed = await fetch(
    `${baseUrl}/api/appointments/${appointment.id}/status`,
    {
      method: "PATCH",
      headers: {
        authorization: `Bearer ${doctorToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ status: "confirmed" }),
    },
  );
  assert.equal(markConfirmed.status, 200);

  const markCompleted = await fetch(
    `${baseUrl}/api/appointments/${appointment.id}/status`,
    {
      method: "PATCH",
      headers: {
        authorization: `Bearer ${doctorToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ status: "completed" }),
    },
  );
  assert.equal(markCompleted.status, 200);

  const prescriptionResponse = await fetch(
    `${baseUrl}/api/appointments/${appointment.id}/prescriptions`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${doctorToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        notes: "Clinician-authored test note",
        medicines: [{
          name: "Synthetic medicine",
          instructions: "Clinician-authored instructions",
          quantity: "test quantity",
        }],
      }),
    },
  );
  assert.equal(prescriptionResponse.status, 201);

  const patientCannotAuthor = await fetch(
    `${baseUrl}/api/appointments/${appointment.id}/prescriptions`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${patientToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        medicines: [{
          name: "Synthetic medicine",
          instructions: "Not a patient-authored instruction",
          quantity: "test quantity",
        }],
      }),
    },
  );
  assert.equal(patientCannotAuthor.status, 403);

  const patientPrescription = await fetch(
    `${baseUrl}/api/appointments/${appointment.id}/prescriptions`,
    { headers: { authorization: `Bearer ${patientToken}` } },
  );
  const prescriptionBody = await patientPrescription.json();
  assert.equal(patientPrescription.status, 200);
  assert.equal(prescriptionBody.prescription.medicines[0].name, "Synthetic medicine");

  const invoiceResponse = await fetch(`${baseUrl}/api/billing`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${adminToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      appointmentId: appointment.id,
      amount: 50,
      dueAt: "2026-12-31",
    }),
  });
  assert.equal(invoiceResponse.status, 201);

  const patientInvoices = await fetch(`${baseUrl}/api/billing`, {
    headers: { authorization: `Bearer ${patientToken}` },
  });
  assert.equal((await patientInvoices.json()).invoices.length, 1);

  const markPaid = await fetch(`${baseUrl}/api/billing/1/status`, {
    method: "PATCH",
    headers: {
      authorization: `Bearer ${adminToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ status: "paid" }),
  });
  assert.equal(markPaid.status, 200);
  assert.equal((await markPaid.json()).invoice.status, "paid");
});
