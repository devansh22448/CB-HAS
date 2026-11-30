import "dotenv/config";
import { createApp } from "./app.js";
import { createDatabasePool, initializeDatabase } from "./db.js";

async function startServer() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be configured with at least 32 characters");
  }

  const pool = createDatabasePool(process.env.DATABASE_URL);
  await initializeDatabase(pool);

  const app = createApp({
    pool,
    jwtSecret: process.env.JWT_SECRET,
    adminBootstrapKey: process.env.ADMIN_BOOTSTRAP_KEY,
  });
  const port = Number(process.env.PORT) || 3000;

  const server = app.listen(port, () => {
    console.log(`Hospital Appointment System API listening on port ${port}`);
  });

  const shutdown = async () => {
    server.close(async (error) => {
      if (error) {
        console.error("Failed to close HTTP server:", error);
        process.exitCode = 1;
      }

      await pool.end();
    });
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

startServer().catch((error) => {
  console.error("Failed to start Hospital Appointment System API:", error);
  process.exitCode = 1;
});
