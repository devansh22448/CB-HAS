import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createApp } from "../src/app.js";
import { requireRole } from "../src/middleware/auth.middleware.js";

class FakePool {
  constructor() {
    this.users = [];
    this.nextId = 1;
  }

  async execute(sql, parameters = []) {
    if (sql.startsWith("INSERT INTO users")) {
      const [name, email, passwordHash, role] = parameters;
      if (this.users.some((user) => user.email === email)) {
        const error = new Error("Duplicate email");
        error.code = "ER_DUP_ENTRY";
        throw error;
      }

      const user = {
        id: this.nextId++,
        name,
        email,
        password_hash: passwordHash,
        role,
        created_at: new Date(),
      };
      this.users.push(user);
      return [{ insertId: user.id }];
    }

    if (sql.startsWith("UPDATE users SET role = 'doctor'")) {
      const user = this.users.find(
        (candidate) =>
          String(candidate.id) === String(parameters[0]) &&
          candidate.role === "patient",
      );
      if (!user) {
        return [{ affectedRows: 0 }];
      }
      user.role = "doctor";
      return [{ affectedRows: 1 }];
    }

    if (sql.includes("WHERE email = ?")) {
      return [[...this.users.filter((user) => user.email === parameters[0])]];
    }

    if (sql.includes("WHERE id = ?")) {
      return [[
        ...this.users.filter(
          (user) => String(user.id) === String(parameters[0]),
        ),
      ]];
    }

    if (sql.includes("WHERE role = 'admin'")) {
      return [[...this.users.filter((user) => user.role === "admin")]];
    }

    if (sql.includes("ORDER BY created_at DESC")) {
      return [[...this.users].reverse()];
    }

    throw new Error(`Unexpected SQL in test: ${sql}`);
  }

  async query(sql) {
    if (sql.includes("GET_LOCK")) {
      return [[{ acquired: 1 }]];
    }
    if (sql.includes("RELEASE_LOCK")) {
      return [[{ released: 1 }]];
    }
    throw new Error(`Unexpected SQL in test: ${sql}`);
  }

  async getConnection() {
    return {
      execute: this.execute.bind(this),
      query: this.query.bind(this),
      release() {},
    };
  }
}

const pool = new FakePool();
const app = createApp({
  pool,
  jwtSecret: "test-secret-with-more-than-32-characters",
  adminBootstrapKey: "test-bootstrap-key",
});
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

test("GET / and GET /health keep reporting service status", async () => {
  const rootResponse = await fetch(baseUrl);
  assert.equal(rootResponse.status, 200);
  assert.deepEqual(await rootResponse.json(), {
    name: "Hospital Appointment System API",
    status: "running",
  });

  const healthResponse = await fetch(`${baseUrl}/health`);
  assert.equal(healthResponse.status, 200);
  assert.deepEqual(await healthResponse.json(), { status: "ok" });
});

test("admin passes role checks for other protected roles", () => {
  const middleware = requireRole("doctor");
  let nextCalled = false;
  const response = {
    status() {
      return this;
    },
    json() {},
  };

  middleware(
    { auth: { userId: "1", role: "admin" } },
    response,
    () => {
      nextCalled = true;
    },
  );

  assert.equal(nextCalled, true);
});

test("public registration creates patient accounts and rejects role escalation", async () => {
  const escalationResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: "Attempted Admin",
      email: "attacker@example.com",
      password: "a-very-long-password",
      role: "admin",
    }),
  });
  assert.equal(escalationResponse.status, 400);

  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: "Patient One",
      email: "PATIENT@example.com",
      password: "a-very-long-password",
    }),
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.user.role, "patient");
  assert.equal(body.user.email, "patient@example.com");
  assert.ok(body.token);
  assert.equal("password_hash" in body.user, false);
});

test("only an admin can promote a patient to doctor", async () => {
  const bootstrap = (name, email) =>
    fetch(`${baseUrl}/api/auth/bootstrap-admin`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-admin-bootstrap-key": "test-bootstrap-key",
      },
      body: JSON.stringify({
        name,
        email,
        password: "another-very-long-password",
      }),
    });

  const bootstrapResponse = await bootstrap("Initial Admin", "admin@example.com");
  const adminBody = await bootstrapResponse.json();
  assert.equal(bootstrapResponse.status, 201);
  assert.equal(adminBody.user.role, "admin");

  const repeatedBootstrap = await bootstrap("Second Admin", "second@example.com");
  assert.equal(repeatedBootstrap.status, 409);

  const promotePatient = await fetch(`${baseUrl}/api/admin/users/1/role`, {
    method: "PATCH",
    headers: {
      authorization: `Bearer ${adminBody.token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ role: "doctor" }),
  });
  const promotedBody = await promotePatient.json();
  assert.equal(promotePatient.status, 200);
  assert.equal(promotedBody.user.role, "doctor");

  const doctorLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: "patient@example.com",
      password: "a-very-long-password",
    }),
  });
  const doctorLoginBody = await doctorLogin.json();
  assert.equal(doctorLogin.status, 200);
  assert.equal(doctorLoginBody.user.role, "doctor");

  const denied = await fetch(`${baseUrl}/api/admin/users`, {
    headers: { authorization: `Bearer ${doctorLoginBody.token}` },
  });
  assert.equal(denied.status, 403);

  const deniedPromotion = await fetch(`${baseUrl}/api/admin/users/1/role`, {
    method: "PATCH",
    headers: {
      authorization: `Bearer ${doctorLoginBody.token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ role: "doctor" }),
  });
  assert.equal(deniedPromotion.status, 403);

  const repeatPromotion = await fetch(`${baseUrl}/api/admin/users/1/role`, {
    method: "PATCH",
    headers: {
      authorization: `Bearer ${adminBody.token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ role: "doctor" }),
  });
  assert.equal(repeatPromotion.status, 409);
});

test("admin-created accounts default to patient and cannot set their own role", async () => {
  const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: "admin@example.com",
      password: "another-very-long-password",
    }),
  });
  const { token } = await adminLogin.json();

  const createPatient = await fetch(`${baseUrl}/api/admin/users`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      name: "Patient Two",
      email: "patient2@example.com",
      password: "patient-two-password",
    }),
  });
  const patientBody = await createPatient.json();
  assert.equal(createPatient.status, 201);
  assert.equal(patientBody.user.role, "patient");

  const directDoctorCreation = await fetch(`${baseUrl}/api/admin/users`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      name: "Doctor Two",
      email: "doctor2@example.com",
      password: "doctor-two-password",
      role: "doctor",
    }),
  });
  assert.equal(directDoctorCreation.status, 400);
});

test("authentication rejects missing and invalid credentials", async () => {
  const missingToken = await fetch(`${baseUrl}/api/auth/me`);
  assert.equal(missingToken.status, 401);

  const invalidLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: "patient@example.com",
      password: "wrong-password",
    }),
  });
  assert.equal(invalidLogin.status, 401);
});
