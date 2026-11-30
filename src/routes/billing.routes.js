import { Router } from "express";
import { createBillingController } from "../controllers/billing.controller.js";
import {
  createAuthenticationMiddleware,
  requireRole,
} from "../middleware/auth.middleware.js";

export function createBillingRouter({ pool, jwtSecret }) {
  const router = Router();
  const controller = createBillingController({ pool });

  router.use(createAuthenticationMiddleware(jwtSecret));
  router.get("/", requireRole("patient"), controller.list);
  router.post("/", requireRole("admin"), controller.create);
  router.patch("/:invoiceId/status", requireRole("admin"), controller.updateStatus);

  return router;
}
