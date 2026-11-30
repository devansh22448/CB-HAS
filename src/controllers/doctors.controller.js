export function createDoctorsController({ pool }) {
  return {
    list: async (_request, response) => {
      const [doctors] = await pool.execute(`
        SELECT u.id, u.name, p.specialty, p.department, p.bio, p.consultation_fee
        FROM users u
        LEFT JOIN doctor_profiles p ON p.user_id = u.id
        WHERE u.role = 'doctor'
        ORDER BY u.name
      `);
      return response.json({ doctors });
    },

    getById: async (request, response) => {
      if (!/^[1-9]\d*$/.test(request.params.doctorId)) {
        return response.status(400).json({ error: "A valid doctor ID is required" });
      }

      const [doctors] = await pool.execute(`
        SELECT u.id, u.name, p.specialty, p.department, p.bio, p.consultation_fee
        FROM users u
        LEFT JOIN doctor_profiles p ON p.user_id = u.id
        WHERE u.id = ? AND u.role = 'doctor'
        LIMIT 1
      `, [request.params.doctorId]);

      if (!doctors[0]) {
        return response.status(404).json({ error: "Doctor not found" });
      }
      return response.json({ doctor: doctors[0] });
    },
  };
}
