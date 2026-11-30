import jwt from "jsonwebtoken";

export function createToken(user, jwtSecret) {
  return jwt.sign(
    { role: user.role },
    jwtSecret,
    { subject: String(user.id), expiresIn: "1h" },
  );
}

export function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.created_at,
  };
}
