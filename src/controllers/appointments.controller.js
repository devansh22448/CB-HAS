function isValidFutureDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) {
    return false;
  }
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.getTime() > Date.now();
}

function isValidId(value) {
  return /^[1-9]\d*$/.test(String(value));
}

const appointmentSelect = `
  SELECT a.id, a.patient_id, p.name AS patient_name,
         a.doctor_id, d.name AS doctor_name, a.appointment_at,
         a.reason, a.status, a.created_at, a.updated_at
  FROM appointments a
  JOIN users p ON p.id = a.patient_id
  JOIN users d ON d.id = a.doctor_id
`;

export function createAppointmentsController({ pool }) {
  return {
    create: async (request, response) => {
      const { doctorId, appointmentAt, reason, patientId } = request.body ?? {};
      if (request.auth.role === "doctor") {
        return response.status(403).json({ error: "Doctors cannot book appointments as patients" });
      }
      if (request.auth.role === "patient" && patientId !== undefined) {
        return response.status(400).json({ error: "Patients can only book appointments for themselves" });
      }
      const targetPatientId = request.auth.role === "admin"
        ? patientId
        : request.auth.userId;
      if (!isValidId(targetPatientId)) {
        return response.status(400).json({
          error: "Admins must provide a valid patientId when booking for a patient",
        });
      }
      if (!isValidId(doctorId)) {
        return response.status(400).json({ error: "A valid doctorId is required" });
      }
      if (!isValidFutureDate(appointmentAt)) {
        return response.status(400).json({
          error: "appointmentAt must be a future ISO 8601 date-time with a timezone",
        });
      }
      if (typeof reason !== "string" || !reason.trim() || reason.trim().length > 500) {
        return response.status(400).json({ error: "Reason must be between 1 and 500 characters" });
      }

      const [doctors] = await pool.execute(
        "SELECT id FROM users WHERE id = ? AND role = 'doctor' LIMIT 1",
        [doctorId],
      );
      if (!doctors[0]) {
        return response.status(404).json({ error: "Doctor not found" });
      }
      const [patients] = await pool.execute(
        "SELECT id FROM users WHERE id = ? AND role = 'patient' LIMIT 1",
        [targetPatientId],
      );
      if (!patients[0]) {
        return response.status(404).json({ error: "Patient not found" });
      }

      try {
        const [result] = await pool.execute(
          "INSERT INTO appointments (patient_id, doctor_id, appointment_at, reason) VALUES (?, ?, ?, ?)",
          [targetPatientId, doctorId, new Date(appointmentAt), reason.trim()],
        );
        const [appointments] = await pool.execute(
          `${appointmentSelect} WHERE a.id = ? LIMIT 1`,
          [result.insertId],
        );
        return response.status(201).json({ appointment: appointments[0] });
      } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
          return response.status(409).json({
            error: "That doctor already has an appointment at the requested time",
          });
        }
        throw error;
      }
    },

    list: async (request, response) => {
      let whereClause = "";
      if (request.auth.role === "patient") {
        whereClause = "WHERE a.patient_id = ?";
      } else if (request.auth.role === "doctor") {
        whereClause = "WHERE a.doctor_id = ?";
      }

      const [appointments] = await pool.execute(
        `${appointmentSelect} ${whereClause} ORDER BY a.appointment_at DESC`,
        request.auth.role === "admin" ? [] : [request.auth.userId],
      );
      return response.json({ appointments });
    },

    getById: async (request, response) => {
      if (!isValidId(request.params.appointmentId)) {
        return response.status(400).json({ error: "A valid appointment ID is required" });
      }

      let scope = "";
      const parameters = [request.params.appointmentId];
      if (request.auth.role === "patient") {
        scope = "AND a.patient_id = ?";
        parameters.push(request.auth.userId);
      } else if (request.auth.role === "doctor") {
        scope = "AND a.doctor_id = ?";
        parameters.push(request.auth.userId);
      }

      const [appointments] = await pool.execute(
        `${appointmentSelect} WHERE a.id = ? ${scope} LIMIT 1`,
        parameters,
      );
      if (!appointments[0]) {
        return response.status(404).json({ error: "Appointment not found" });
      }
      return response.json({ appointment: appointments[0] });
    },

    updateStatus: async (request, response) => {
      if (!isValidId(request.params.appointmentId)) {
        return response.status(400).json({ error: "A valid appointment ID is required" });
      }
      const { status } = request.body ?? {};
      const allowedStatuses = request.auth.role === "patient"
        ? ["cancelled"]
        : ["confirmed", "cancelled", "completed"];
      if (!allowedStatuses.includes(status)) {
        return response.status(400).json({
          error: `Status must be one of: ${allowedStatuses.join(", ")}`,
        });
      }

      let scope = "";
      const parameters = [status, request.params.appointmentId];
      if (request.auth.role === "patient") {
        scope = "AND patient_id = ? AND status IN ('pending', 'confirmed')";
        parameters.push(request.auth.userId);
      } else if (request.auth.role === "doctor") {
        if (status === "confirmed") {
          scope = "AND doctor_id = ? AND status = 'pending'";
        } else if (status === "completed") {
          scope = "AND doctor_id = ? AND status = 'confirmed'";
        } else {
          scope = "AND doctor_id = ? AND status IN ('pending', 'confirmed')";
        }
        parameters.push(request.auth.userId);
      }

      const [result] = await pool.execute(
        `UPDATE appointments SET status = ? WHERE id = ? ${scope}`,
        parameters,
      );
      if (result.affectedRows !== 1) {
        return response.status(404).json({
          error: "Appointment not found or cannot be updated by this account",
        });
      }

      const [appointments] = await pool.execute(
        `${appointmentSelect} WHERE a.id = ? LIMIT 1`,
        [request.params.appointmentId],
      );
      return response.json({ appointment: appointments[0] });
    },
  };
}
