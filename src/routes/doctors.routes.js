import { Router } from "express";
import { createDoctorsController } from "../controllers/doctors.controller.js";
import { createAuthenticationMiddleware } from "../middleware/auth.middleware.js";

export function createDoctorsRouter({ pool, jwtSecret }) {
  const router = Router();
  const controller = createDoctorsController({ pool });

  router.use(createAuthenticationMiddleware(jwtSecret));
  router.get("/", controller.list);
  router.get("/:doctorId", controller.getById);

  return router;
}
