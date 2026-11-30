import express from "express";
import { createAdminRouter } from "./routes/admin.routes.js";
import { createAppointmentsRouter } from "./routes/appointments.routes.js";
import { createAuthRouter } from "./routes/auth.routes.js";
import { createBillingRouter } from "./routes/billing.routes.js";
import { createDoctorsRouter } from "./routes/doctors.routes.js";

export function createApp({ pool, jwtSecret, adminBootstrapKey }) {
  if (!pool) {
    throw new Error("A MySQL connection pool is required");
  }
  if (!jwtSecret) {
    throw new Error("JWT_SECRET must be configured");
  }

  const app = express();

  app.use(express.json({ limit: "10kb" }));

  app.get("/", (_request, response) => {
    response.json({
      name: "Hospital Appointment System API",
      status: "running",
    });
  });

  app.get("/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.use(
    "/api/auth",
    createAuthRouter({ pool, jwtSecret, adminBootstrapKey }),
  );
  app.use("/api/admin", createAdminRouter({ pool, jwtSecret }));
  app.use("/api/doctors", createDoctorsRouter({ pool, jwtSecret }));
  app.use("/api/appointments", createAppointmentsRouter({ pool, jwtSecret }));
  app.use("/api/billing", createBillingRouter({ pool, jwtSecret }));

  app.use((error, _request, response, _next) => {
    if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
      return response.status(400).json({ error: "Request body must be valid JSON" });
    }

    console.error("Request failed:", error);
    return response.status(500).json({ error: "Internal server error" });
  });

  return app;
}
