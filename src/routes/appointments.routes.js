import { Router } from "express";
import { createAppointmentsController } from "../controllers/appointments.controller.js";
import { createPrescriptionsController } from "../controllers/prescriptions.controller.js";
import {
  createAuthenticationMiddleware,
  requireRole,
} from "../middleware/auth.middleware.js";

export function createAppointmentsRouter({ pool, jwtSecret }) {
  const router = Router();
  const appointments = createAppointmentsController({ pool });
  const prescriptions = createPrescriptionsController({ pool });

  router.use(createAuthenticationMiddleware(jwtSecret));
  router.post("/", requireRole("patient"), appointments.create);
  router.get("/", appointments.list);
  router.get("/:appointmentId/prescriptions", prescriptions.listForAppointment);
  router.post(
    "/:appointmentId/prescriptions",
    requireRole("doctor"),
    prescriptions.create,
  );
  router.get("/:appointmentId", appointments.getById);
  router.patch("/:appointmentId/status", appointments.updateStatus);

  return router;
}
