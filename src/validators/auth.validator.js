import { ROLES } from "../constants/roles.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateCredentials(body, { includeRole = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "A JSON object is required";
  }

  const { name, email, password } = body;
  if (typeof name !== "string" || name.trim().length < 1 || name.trim().length > 100) {
    return "Name must be between 1 and 100 characters";
  }

  if (
    typeof email !== "string" ||
    email.length > 254 ||
    !EMAIL_PATTERN.test(email.trim())
  ) {
    return "A valid email address is required";
  }

  if (
    typeof password !== "string" ||
    password.length < 12 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return "Password must be at least 12 characters and no more than 72 bytes";
  }

  if (includeRole && !ROLES.includes(body.role)) {
    return `Role must be one of: ${ROLES.join(", ")}`;
  }

  return null;
}

export function normalizeCredentials(body, role) {
  return {
    name: body.name.trim(),
    email: body.email.trim().toLowerCase(),
    password: body.password,
    role,
  };
}
