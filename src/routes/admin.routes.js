import { Router } from "express";
import { createAdminController } from "../controllers/admin.controller.js";
import {
  createAuthenticationMiddleware,
  requireRole,
} from "../middleware/auth.middleware.js";

export function createAdminRouter({ pool, jwtSecret }) {
  const router = Router();
  const controller = createAdminController({ pool });

  router.use(createAuthenticationMiddleware(jwtSecret), requireRole("admin"));
  router.get("/users", controller.listUsers);
  router.post("/users", controller.createUser);
  router.patch("/users/:userId/role", controller.promotePatientToDoctor);
  router.put("/doctors/:doctorId/profile", controller.updateDoctorProfile);

  return router;
}
