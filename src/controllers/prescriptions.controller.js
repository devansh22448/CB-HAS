function isValidId(value) {
  return /^[1-9]\d*$/.test(String(value));
}

function validatePrescription(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "A JSON object is required";
  }
  if (body.notes !== undefined && (
    typeof body.notes !== "string" || body.notes.length > 5000
  )) {
    return "Notes must be 5000 characters or fewer";
  }
  if (!Array.isArray(body.medicines) || body.medicines.length < 1 || body.medicines.length > 20) {
    return "Provide between 1 and 20 clinician-authored medicines";
  }
  for (const medicine of body.medicines) {
    if (
      !medicine ||
      typeof medicine.name !== "string" ||
      !medicine.name.trim() ||
      medicine.name.trim().length > 150 ||
      typeof medicine.instructions !== "string" ||
      !medicine.instructions.trim() ||
      medicine.instructions.trim().length > 500 ||
      typeof medicine.quantity !== "string" ||
      !medicine.quantity.trim() ||
      medicine.quantity.trim().length > 80
    ) {
      return "Each medicine needs a name, clinician-written instructions, and quantity";
    }
  }
  return null;
}

export function createPrescriptionsController({ pool }) {
  return {
    create: async (request, response) => {
      if (request.auth.role !== "doctor") {
        return response.status(403).json({
          error: "Prescriptions must be authored by the treating doctor",
        });
      }
      if (!isValidId(request.params.appointmentId)) {
        return response.status(400).json({ error: "A valid appointment ID is required" });
      }
      const validationError = validatePrescription(request.body);
      if (validationError) {
        return response.status(400).json({ error: validationError });
      }

      const [appointments] = await pool.execute(
        "SELECT id, doctor_id, status FROM appointments WHERE id = ? LIMIT 1",
        [request.params.appointmentId],
      );
      const appointment = appointments[0];
      if (!appointment) {
        return response.status(404).json({ error: "Appointment not found" });
      }
      if (
        request.auth.role === "doctor" &&
        String(appointment.doctor_id) !== String(request.auth.userId)
      ) {
        return response.status(403).json({ error: "You can only prescribe for your appointments" });
      }
      if (appointment.status !== "completed") {
        return response.status(409).json({
          error: "Prescriptions can only be added to completed appointments",
        });
      }

      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        const [result] = await connection.execute(
          "INSERT INTO prescriptions (appointment_id, authored_by, notes) VALUES (?, ?, ?)",
          [
            request.params.appointmentId,
            request.auth.userId,
            request.body.notes?.trim() || null,
          ],
        );
        for (const medicine of request.body.medicines) {
          await connection.execute(
            "INSERT INTO prescription_items (prescription_id, medicine_name, instructions, quantity) VALUES (?, ?, ?, ?)",
            [
              result.insertId,
              medicine.name.trim(),
              medicine.instructions.trim(),
              medicine.quantity.trim(),
            ],
          );
        }
        await connection.commit();
        return response.status(201).json({
          prescription: {
            id: result.insertId,
            appointmentId: Number(request.params.appointmentId),
            authoredBy: request.auth.userId,
            notes: request.body.notes?.trim() || null,
            medicines: request.body.medicines.map((medicine) => ({
              name: medicine.name.trim(),
              instructions: medicine.instructions.trim(),
              quantity: medicine.quantity.trim(),
            })),
          },
        });
      } catch (error) {
        await connection.rollback();
        if (error.code === "ER_DUP_ENTRY") {
          return response.status(409).json({
            error: "A prescription already exists for this appointment",
          });
        }
        throw error;
      } finally {
        connection.release();
      }
    },

    listForAppointment: async (request, response) => {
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

      const [prescriptions] = await pool.execute(`
        SELECT p.id, p.appointment_id, p.authored_by, p.notes, p.created_at
        FROM prescriptions p
        JOIN appointments a ON a.id = p.appointment_id
        WHERE p.appointment_id = ? ${scope}
        LIMIT 1
      `, parameters);
      if (!prescriptions[0]) {
        return response.status(404).json({ error: "Prescription not found" });
      }

      const [medicines] = await pool.execute(
        "SELECT id, medicine_name AS name, instructions, quantity FROM prescription_items WHERE prescription_id = ? ORDER BY id",
        [prescriptions[0].id],
      );
      return response.json({ prescription: { ...prescriptions[0], medicines } });
    },
  };
}
