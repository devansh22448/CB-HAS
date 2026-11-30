import { Router } from "express";
import { createAuthController } from "../controllers/auth.controller.js";
import { createAuthenticationMiddleware } from "../middleware/auth.middleware.js";

export function createAuthRouter({ pool, jwtSecret, adminBootstrapKey }) {
  const router = Router();
  const controller = createAuthController({ pool, jwtSecret, adminBootstrapKey });
  const authenticate = createAuthenticationMiddleware(jwtSecret);

  router.post("/register", controller.register);
  router.post("/login", controller.login);
  router.get("/me", authenticate, controller.getCurrentUser);
  router.post("/bootstrap-admin", controller.bootstrapAdmin);

  return router;
}
