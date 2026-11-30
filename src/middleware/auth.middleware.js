import jwt from "jsonwebtoken";
import { ROLES } from "../constants/roles.js";

export function createAuthenticationMiddleware(jwtSecret) {
  return (request, response, next) => {
    const authorization = request.get("authorization");
    const match = authorization && authorization.match(/^Bearer\s+(.+)$/i);

    if (!match) {
      return response.status(401).json({ error: "Authentication required" });
    }

    try {
      const payload = jwt.verify(match[1], jwtSecret);
      if (
        typeof payload === "string" ||
        !payload.sub ||
        !ROLES.includes(payload.role)
      ) {
        return response.status(401).json({ error: "Invalid or expired token" });
      }

      request.auth = {
        userId: payload.sub,
        role: payload.role,
      };
      return next();
    } catch (_error) {
      return response.status(401).json({ error: "Invalid or expired token" });
    }
  };
}

export function requireRole(...allowedRoles) {
  return (request, response, next) => {
    if (!request.auth) {
      return response.status(401).json({ error: "Authentication required" });
    }

    if (request.auth.role !== "admin" && !allowedRoles.includes(request.auth.role)) {
      return response.status(403).json({ error: "Insufficient permissions" });
    }

    return next();
  };
}
