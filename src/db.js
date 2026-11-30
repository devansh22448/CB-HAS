import mysql from "mysql2/promise";

export function createDatabasePool(databaseUrl) {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL must be configured");
  }

  return mysql.createPool(databaseUrl);
}

export async function initializeDatabase(pool) {
  const statements = [
    `CREATE TABLE IF NOT EXISTS users (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(254) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role ENUM('admin', 'doctor', 'patient') NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`,
    `CREATE TABLE IF NOT EXISTS doctor_profiles (
      user_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
      specialty VARCHAR(100) NOT NULL,
      department VARCHAR(100) NOT NULL,
      bio TEXT NULL,
      consultation_fee DECIMAL(10, 2) NOT NULL DEFAULT 0,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_doctor_profiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`,
    `CREATE TABLE IF NOT EXISTS appointments (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      patient_id BIGINT UNSIGNED NOT NULL,
      doctor_id BIGINT UNSIGNED NOT NULL,
      appointment_at DATETIME NOT NULL,
      reason VARCHAR(500) NOT NULL,
      status ENUM('pending', 'confirmed', 'cancelled', 'completed') NOT NULL DEFAULT 'pending',
      active_appointment_at DATETIME
        GENERATED ALWAYS AS (
          CASE WHEN status = 'cancelled' THEN NULL ELSE appointment_at END
        ) STORED,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_appointment_doctor_time (doctor_id, active_appointment_at),
      KEY idx_appointments_patient (patient_id, appointment_at),
      KEY idx_appointments_doctor (doctor_id, appointment_at),
      CONSTRAINT fk_appointments_patient FOREIGN KEY (patient_id) REFERENCES users(id),
      CONSTRAINT fk_appointments_doctor FOREIGN KEY (doctor_id) REFERENCES users(id)
    ) ENGINE=InnoDB`,
    `CREATE TABLE IF NOT EXISTS prescriptions (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      appointment_id BIGINT UNSIGNED NOT NULL UNIQUE,
      authored_by BIGINT UNSIGNED NOT NULL,
      notes TEXT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_prescriptions_appointment FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
      CONSTRAINT fk_prescriptions_author FOREIGN KEY (authored_by) REFERENCES users(id)
    ) ENGINE=InnoDB`,
    `CREATE TABLE IF NOT EXISTS prescription_items (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      prescription_id BIGINT UNSIGNED NOT NULL,
      medicine_name VARCHAR(150) NOT NULL,
      instructions VARCHAR(500) NOT NULL,
      quantity VARCHAR(80) NOT NULL,
      KEY idx_prescription_items_prescription (prescription_id),
      CONSTRAINT fk_prescription_items_prescription FOREIGN KEY (prescription_id) REFERENCES prescriptions(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`,
    `CREATE TABLE IF NOT EXISTS invoices (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      appointment_id BIGINT UNSIGNED NOT NULL UNIQUE,
      patient_id BIGINT UNSIGNED NOT NULL,
      amount DECIMAL(10, 2) NOT NULL,
      status ENUM('unpaid', 'paid', 'void') NOT NULL DEFAULT 'unpaid',
      due_at DATE NULL,
      paid_at DATETIME NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      KEY idx_invoices_patient (patient_id, created_at),
      CONSTRAINT fk_invoices_appointment FOREIGN KEY (appointment_id) REFERENCES appointments(id),
      CONSTRAINT fk_invoices_patient FOREIGN KEY (patient_id) REFERENCES users(id)
    ) ENGINE=InnoDB`,
  ];

  for (const statement of statements) {
    await pool.execute(statement);
  }
}
