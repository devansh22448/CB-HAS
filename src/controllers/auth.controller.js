import bcrypt from "bcryptjs";
import { timingSafeEqual } from "node:crypto";
import { createToken, toPublicUser } from "../utils/auth.js";
import { normalizeCredentials, validateCredentials } from "../validators/auth.validator.js";

const BOOTSTRAP_LOCK_NAME = "hospital_appointment_first_admin";

async function insertUser(connection, user) {
  const passwordHash = await bcrypt.hash(user.password, 12);
  const [result] = await connection.execute(
    "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
    [user.name, user.email, passwordHash, user.role],
  );

  return {
    id: result.insertId,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function hasValidBootstrapKey(providedKey, configuredKey) {
  if (!providedKey || !configuredKey) {
    return false;
  }

  const provided = Buffer.from(providedKey);
  const expected = Buffer.from(configuredKey);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

function duplicateEmailResponse(error, response) {
  if (error.code === "ER_DUP_ENTRY") {
    return response.status(409).json({ error: "Email is already registered" });
  }
  throw error;
}

export function createAuthController({ pool, jwtSecret, adminBootstrapKey }) {
  return {
    register: async (request, response) => {
      const validationError = validateCredentials(request.body);
      if (validationError) {
        return response.status(400).json({ error: validationError });
      }
      if (Object.hasOwn(request.body, "role")) {
        return response.status(400).json({
          error: "Public registration is limited to the patient role",
        });
      }

      try {
        const user = await insertUser(
          pool,
          normalizeCredentials(request.body, "patient"),
        );
        return response.status(201).json({
          user,
          token: createToken(user, jwtSecret),
        });
      } catch (error) {
        return duplicateEmailResponse(error, response);
      }
    },

    login: async (request, response) => {
      const body = request.body;
      if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body) ||
        typeof body.email !== "string" ||
        typeof body.password !== "string"
      ) {
        return response.status(400).json({ error: "Email and password are required" });
      }

      const [rows] = await pool.execute(
        "SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ? LIMIT 1",
        [body.email.trim().toLowerCase()],
      );
      const user = rows[0];
      if (!user || !(await bcrypt.compare(body.password, user.password_hash))) {
        return response.status(401).json({ error: "Invalid email or password" });
      }

      return response.json({
        user: toPublicUser(user),
        token: createToken(user, jwtSecret),
      });
    },

    getCurrentUser: async (request, response) => {
      const [rows] = await pool.execute(
        "SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1",
        [request.auth.userId],
      );
      if (!rows[0]) {
        return response.status(401).json({ error: "Account is no longer available" });
      }

      return response.json({ user: toPublicUser(rows[0]) });
    },

    bootstrapAdmin: async (request, response) => {
      if (!adminBootstrapKey) {
        return response.status(404).json({ error: "Not found" });
      }
      if (!hasValidBootstrapKey(
        request.get("x-admin-bootstrap-key"),
        adminBootstrapKey,
      )) {
        return response.status(401).json({ error: "Invalid bootstrap key" });
      }

      const validationError = validateCredentials(request.body);
      if (validationError) {
        return response.status(400).json({ error: validationError });
      }

      const connection = await pool.getConnection();
      const [lockRows] = await connection.query(
        "SELECT GET_LOCK(?, 5) AS acquired",
        [BOOTSTRAP_LOCK_NAME],
      );
      if (Number(lockRows[0].acquired) !== 1) {
        connection.release();
        return response.status(503).json({ error: "Admin bootstrap is busy; try again" });
      }

      try {
        const [admins] = await connection.execute(
          "SELECT id FROM users WHERE role = 'admin' LIMIT 1",
        );
        if (admins.length > 0) {
          return response.status(409).json({ error: "An admin account already exists" });
        }

        const user = await insertUser(
          connection,
          normalizeCredentials(request.body, "admin"),
        );
        return response.status(201).json({
          user,
          token: createToken(user, jwtSecret),
        });
      } catch (error) {
        return duplicateEmailResponse(error, response);
      } finally {
        try {
          await connection.query("SELECT RELEASE_LOCK(?)", [BOOTSTRAP_LOCK_NAME]);
        } finally {
          connection.release();
        }
      }
    },
  };
}
