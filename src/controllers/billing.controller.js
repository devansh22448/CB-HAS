function isValidId(value) {
  return /^[1-9]\d*$/.test(String(value));
}

const invoiceSelect = `
  SELECT i.id, i.appointment_id, i.patient_id, u.name AS patient_name,
         i.amount, i.status, i.due_at, i.paid_at, i.created_at
  FROM invoices i JOIN users u ON u.id = i.patient_id
`;

export function createBillingController({ pool }) {
  return {
    list: async (request, response) => {
      const whereClause = request.auth.role === "admin" ? "" : "WHERE i.patient_id = ?";
      const [invoices] = await pool.execute(
        `${invoiceSelect} ${whereClause} ORDER BY i.created_at DESC`,
        request.auth.role === "admin" ? [] : [request.auth.userId],
      );
      return response.json({ invoices });
    },

    create: async (request, response) => {
      const { appointmentId, amount, dueAt = null } = request.body ?? {};
      if (!isValidId(appointmentId)) {
        return response.status(400).json({ error: "A valid appointmentId is required" });
      }
      if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0 || amount > 10000000) {
        return response.status(400).json({ error: "Amount must be a positive number no greater than 10000000" });
      }
      if (dueAt !== null && (
        typeof dueAt !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dueAt) ||
        Number.isNaN(Date.parse(`${dueAt}T00:00:00Z`))
      )) {
        return response.status(400).json({ error: "dueAt must be a date in YYYY-MM-DD format" });
      }

      const [appointments] = await pool.execute(
        "SELECT id, patient_id, status FROM appointments WHERE id = ? LIMIT 1",
        [appointmentId],
      );
      const appointment = appointments[0];
      if (!appointment) {
        return response.status(404).json({ error: "Appointment not found" });
      }
      if (appointment.status !== "completed") {
        return response.status(409).json({ error: "Invoices require a completed appointment" });
      }

      try {
        const [result] = await pool.execute(
          "INSERT INTO invoices (appointment_id, patient_id, amount, due_at) VALUES (?, ?, ?, ?)",
          [appointmentId, appointment.patient_id, amount.toFixed(2), dueAt],
        );
        const [invoices] = await pool.execute(
          `${invoiceSelect} WHERE i.id = ? LIMIT 1`,
          [result.insertId],
        );
        return response.status(201).json({ invoice: invoices[0] });
      } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
          return response.status(409).json({ error: "An invoice already exists for this appointment" });
        }
        throw error;
      }
    },

    updateStatus: async (request, response) => {
      if (!isValidId(request.params.invoiceId)) {
        return response.status(400).json({ error: "A valid invoice ID is required" });
      }
      const { status } = request.body ?? {};
      if (!["paid", "void"].includes(status)) {
        return response.status(400).json({ error: "Status must be paid or void" });
      }

      const [result] = await pool.execute(
        "UPDATE invoices SET status = ?, paid_at = CASE WHEN ? = 'paid' THEN CURRENT_TIMESTAMP ELSE NULL END WHERE id = ? AND status = 'unpaid'",
        [status, status, request.params.invoiceId],
      );
      if (result.affectedRows !== 1) {
        return response.status(404).json({ error: "Unpaid invoice not found" });
      }
      const [invoices] = await pool.execute(
        `${invoiceSelect} WHERE i.id = ? LIMIT 1`,
        [request.params.invoiceId],
      );
      return response.json({ invoice: invoices[0] });
    },
  };
}
