import bcrypt from "bcryptjs";
import { toPublicUser } from "../utils/auth.js";
import { validateCredentials } from "../validators/auth.validator.js";

export function createAdminController({ pool }) {
  return {
    listUsers: async (_request, response) => {
      const [users] = await pool.execute(
        "SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC",
      );
      return response.json({ users: users.map(toPublicUser) });
    },

    createUser: async (request, response) => {
      const validationError = validateCredentials(request.body);
      if (validationError) {
        return response.status(400).json({ error: validationError });
      }
      if (Object.hasOwn(request.body, "role")) {
        return response.status(400).json({
          error: "New accounts must be patients; promote patients to doctor separately",
        });
      }

      const { name, email, password } = request.body;

      try {
        const passwordHash = await bcrypt.hash(password, 12);
        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();
        const [result] = await pool.execute(
          "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
          [normalizedName, normalizedEmail, passwordHash, "patient"],
        );

        return response.status(201).json({
          user: {
            id: result.insertId,
            name: normalizedName,
            email: normalizedEmail,
            role: "patient",
          },
        });
      } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
          return response.status(409).json({ error: "Email is already registered" });
        }
        throw error;
      }
    },

    promotePatientToDoctor: async (request, response) => {
      if (!/^[1-9]\d*$/.test(request.params.userId)) {
        return response.status(400).json({ error: "A valid user ID is required" });
      }
      if (
        !request.body ||
        typeof request.body !== "object" ||
        Array.isArray(request.body) ||
        request.body.role !== "doctor"
      ) {
        return response.status(400).json({
          error: "The only supported role change is promoting a patient to doctor",
        });
      }

      const [result] = await pool.execute(
        "UPDATE users SET role = 'doctor' WHERE id = ? AND role = 'patient'",
        [request.params.userId],
      );
      if (result.affectedRows === 1) {
        const [users] = await pool.execute(
          "SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1",
          [request.params.userId],
        );
        return response.json({ user: toPublicUser(users[0]) });
      }

      const [users] = await pool.execute(
        "SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1",
        [request.params.userId],
      );
      if (!users[0]) {
        return response.status(404).json({ error: "User not found" });
      }

      return response.status(409).json({
        error: "Only patient accounts can be promoted to doctor",
      });
    },

    updateDoctorProfile: async (request, response) => {
      if (!/^[1-9]\d*$/.test(request.params.doctorId)) {
        return response.status(400).json({ error: "A valid doctor ID is required" });
      }

      const { specialty, department, bio = "", consultationFee = 0 } = request.body ?? {};
      if (
        typeof specialty !== "string" ||
        !specialty.trim() ||
        specialty.trim().length > 100 ||
        typeof department !== "string" ||
        !department.trim() ||
        department.trim().length > 100 ||
        typeof bio !== "string" ||
        bio.length > 5000 ||
        typeof consultationFee !== "number" ||
        !Number.isFinite(consultationFee) ||
        consultationFee < 0 ||
        consultationFee > 10000000
      ) {
        return response.status(400).json({ error: "Invalid doctor profile fields" });
      }

      const [doctors] = await pool.execute(
        "SELECT id FROM users WHERE id = ? AND role = 'doctor' LIMIT 1",
        [request.params.doctorId],
      );
      if (!doctors[0]) {
        return response.status(404).json({ error: "Doctor not found" });
      }

      await pool.execute(
        `INSERT INTO doctor_profiles (user_id, specialty, department, bio, consultation_fee)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE specialty = VALUES(specialty),
           department = VALUES(department), bio = VALUES(bio),
           consultation_fee = VALUES(consultation_fee)`,
        [
          request.params.doctorId,
          specialty.trim(),
          department.trim(),
          bio.trim(),
          consultationFee.toFixed(2),
        ],
      );
      return response.json({ message: "Doctor profile updated" });
    },
  };
}
