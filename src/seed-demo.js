import "dotenv/config";
import bcrypt from "bcryptjs";
import { createDatabasePool, initializeDatabase } from "./db.js";

const demoUsers = [
  { name: "Demo Administrator", email: "admin.demo@example.test", role: "admin" },
  { name: "Demo Patient", email: "patient.demo@example.test", role: "patient" },
  { name: "Demo Doctor", email: "doctor.demo@example.test", role: "doctor" },
];

async function findOrCreateUser(pool, user, passwordHash) {
  const [existing] = await pool.execute(
    "SELECT id, role FROM users WHERE email = ? LIMIT 1",
    [user.email],
  );
  if (existing[0]) {
    if (existing[0].role !== user.role) {
      throw new Error(`Demo account ${user.email} exists with an unexpected role`);
    }
    return existing[0].id;
  }

  const [result] = await pool.execute(
    "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
    [user.name, user.email, passwordHash, user.role],
  );
  return result.insertId;
}

async function seedDemoData() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Demo seeding is disabled when NODE_ENV=production");
  }
  const demoPassword = process.env.DEMO_PASSWORD;
  if (!demoPassword || demoPassword.length < 12 || Buffer.byteLength(demoPassword, "utf8") > 72) {
    throw new Error("Set DEMO_PASSWORD to a local-only password of 12 to 72 bytes");
  }

  const pool = createDatabasePool(process.env.DATABASE_URL);
  try {
    await initializeDatabase(pool);
    const passwordHash = await bcrypt.hash(demoPassword, 12);
    const [adminId, patientId, doctorId] = await Promise.all(
      demoUsers.map((user) => findOrCreateUser(pool, user, passwordHash)),
    );

    await pool.execute(
      `INSERT INTO doctor_profiles (user_id, specialty, department, bio, consultation_fee)
       VALUES (?, 'General Practice', 'Primary Care', 'Synthetic local demo profile.', 50.00)
       ON DUPLICATE KEY UPDATE specialty = VALUES(specialty),
         department = VALUES(department), bio = VALUES(bio)`,
      [doctorId],
    );

    const [appointmentResult] = await pool.execute(
      `INSERT INTO appointments (patient_id, doctor_id, appointment_at, reason, status)
       VALUES (?, ?, '2026-01-15 10:00:00', 'Synthetic demo consultation', 'completed')
       ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
      [patientId, doctorId],
    );
    const appointmentId = appointmentResult.insertId;

    const [prescriptionResult] = await pool.execute(
      `INSERT INTO prescriptions (appointment_id, authored_by, notes)
       VALUES (?, ?, 'Synthetic example only; not medical advice.')
       ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
      [appointmentId, doctorId],
    );
    const prescriptionId = prescriptionResult.insertId;
    const [items] = await pool.execute(
      "SELECT id FROM prescription_items WHERE prescription_id = ? LIMIT 1",
      [prescriptionId],
    );
    if (items.length === 0) {
      await pool.execute(
        `INSERT INTO prescription_items
         (prescription_id, medicine_name, instructions, quantity)
         VALUES (?, 'Demo saline', 'Synthetic example; follow clinician instructions.', '1 demo unit')`,
        [prescriptionId],
      );
    }

    await pool.execute(
      `INSERT INTO invoices (appointment_id, patient_id, amount, status, due_at)
       VALUES (?, ?, 50.00, 'unpaid', '2026-12-31')
       ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
      [appointmentId, patientId],
    );

    console.log("Synthetic demo data is ready:");
    console.log(`  Admin:   ${demoUsers[0].email}`);
    console.log(`  Patient: ${demoUsers[1].email}`);
    console.log(`  Doctor:  ${demoUsers[2].email}`);
    console.log(`  Password for all demo users: value of DEMO_PASSWORD`);
    console.log(`  Admin account ID: ${adminId}`);
  } finally {
    await pool.end();
  }
}

seedDemoData().catch((error) => {
  console.error("Failed to seed demo data:", error);
  process.exitCode = 1;
});
