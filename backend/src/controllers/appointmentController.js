const pool = require('../config/db');

// Helper: ensure pet belongs to logged-in client
async function assertPetBelongsToUser(petId, userId) {
  const [rows] = await pool.query(
    `SELECT p.Pet_ID
     FROM Pet p
     JOIN Owner o ON p.Owner_ID = o.Owner_ID
     WHERE p.Pet_ID = ? AND o.User_ID = ?`,
    [petId, userId]
  );
  if (rows.length === 0) {
    const error = new Error('You can only book appointments for your own pets.');
    error.status = 403;
    throw error;
  }
}

// CLIENT: list own appointments (past and upcoming)
async function listMyAppointments(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT a.App_ID, a.Start_Time, a.End_Time, a.Status,
              p.Pet_ID, p.Pet_Name,
              v.Vet_ID, v.Vet_FName, v.Vet_LName, v.Vet_Spec,
              s.Service_ID, s.Service_Name, s.Fee
       FROM Appointment a
       JOIN Pet p ON a.Pet_ID = p.Pet_ID
       JOIN Owner o ON p.Owner_ID = o.Owner_ID
       JOIN Vet v ON a.Vet_ID = v.Vet_ID
       JOIN Service s ON a.Service_ID = s.Service_ID
       WHERE o.User_ID = ?
       ORDER BY a.Start_Time DESC`,
      [req.user.userId]
    );

    return res.json(rows);
  } catch (err) {
    next(err);
  }
}

// ADMIN: list all appointments
async function listAllAppointments(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT a.App_ID, a.Start_Time, a.End_Time, a.Status,
              p.Pet_ID, p.Pet_Name,
              o.Owner_FName, o.Owner_LName,
              v.Vet_ID, v.Vet_FName, v.Vet_LName, v.Vet_Spec,
              s.Service_ID, s.Service_Name, s.Fee
       FROM Appointment a
       JOIN Pet p ON a.Pet_ID = p.Pet_ID
       JOIN Owner o ON p.Owner_ID = o.Owner_ID
       JOIN Vet v ON a.Vet_ID = v.Vet_ID
       JOIN Service s ON a.Service_ID = s.Service_ID
       ORDER BY a.Start_Time DESC`
    );

    return res.json(rows);
  } catch (err) {
    next(err);
  }
}

// VET: list own appointments (appointments assigned to this vet)
async function listMyVetAppointments(req, res, next) {
  try {
    // Get Vet_ID from User_ID
    const [vetRows] = await pool.query(
      `SELECT v.Vet_ID
       FROM Vet v
       JOIN Employee e ON v.Employee_ID = e.Employee_ID
       WHERE e.User_ID = ?`,
      [req.user.userId]
    );

    if (vetRows.length === 0) {
      return res.status(404).json({ message: 'Vet profile not found.' });
    }

    const vetId = vetRows[0].Vet_ID;

    const [rows] = await pool.query(
      `SELECT a.App_ID, a.Start_Time, a.End_Time, a.Status,
              p.Pet_ID, p.Pet_Name,
              o.Owner_FName, o.Owner_LName,
              v.Vet_ID, v.Vet_FName, v.Vet_LName, v.Vet_Spec,
              s.Service_ID, s.Service_Name, s.Fee
       FROM Appointment a
       JOIN Pet p ON a.Pet_ID = p.Pet_ID
       JOIN Owner o ON p.Owner_ID = o.Owner_ID
       JOIN Vet v ON a.Vet_ID = v.Vet_ID
       JOIN Service s ON a.Service_ID = s.Service_ID
       WHERE a.Vet_ID = ?
       ORDER BY a.Start_Time DESC`,
      [vetId]
    );

    return res.json(rows);
  } catch (err) {
    next(err);
  }
}

// CLIENT: book appointment using BookAppointment stored procedure
async function bookAppointment(req, res, next) {
  const { petId, vetId, serviceId, startTime } = req.body;

  if (!petId || !vetId || !serviceId || !startTime) {
    return res.status(400).json({ message: 'Missing required fields.' });
  }

  // Validate that startTime is on a 30-minute interval (minutes must be 00 or 30)
  try {
    // Parse datetime string (expecting "YYYY-MM-DD HH:mm:ss" or "YYYY-MM-DDTHH:mm:ss")
    let normalizedStartTime;
    if (startTime.includes('T')) {
      // ISO format: "YYYY-MM-DDTHH:mm:ss"
      normalizedStartTime = startTime.replace('T', ' ').slice(0, 19);
    } else {
      // Already in MySQL format: "YYYY-MM-DD HH:mm:ss"
      normalizedStartTime = startTime.slice(0, 19);
    }

    // Parse to validate
    const [datePart, timePart] = normalizedStartTime.split(' ');
    if (!datePart || !timePart) {
      return res.status(400).json({ message: 'Invalid date/time format.' });
    }

    const [hours, minutes] = timePart.split(':').map(Number);
    if (isNaN(hours) || isNaN(minutes)) {
      return res.status(400).json({ message: 'Invalid time format.' });
    }

    if (minutes !== 0 && minutes !== 30) {
      return res.status(400).json({ 
        message: 'Appointments can only be booked at 30-minute intervals (e.g., 1:00, 1:30, 2:00).' 
      });
    }

    // Ensure seconds are 00
    normalizedStartTime = `${datePart} ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;

    if (req.user.role === 'CLIENT') {
      await assertPetBelongsToUser(petId, req.user.userId);
    }

    await pool.query('CALL BookAppointment(?, ?, ?, ?)', [
      petId,
      vetId,
      serviceId,
      normalizedStartTime,
    ]);

    // Set default status to 'Ongoing' for the new appointment (in case DB/procedure doesn't)
    const [inserted] = await pool.query(
      `SELECT App_ID FROM Appointment
       WHERE Pet_ID = ? AND Vet_ID = ? AND Service_ID = ? AND Start_Time = ?
       ORDER BY App_ID DESC LIMIT 1`,
      [petId, vetId, serviceId, normalizedStartTime]
    );
    if (inserted.length > 0) {
      await pool.query(
        `UPDATE Appointment SET Status = 'Ongoing' WHERE App_ID = ?`,
        [inserted[0].App_ID]
      );
    }

    // Fetch the newly created appointment with Status
    const [rows] = await pool.query(
      `SELECT a.App_ID, a.Start_Time, a.End_Time, a.Status,
              p.Pet_ID, p.Pet_Name,
              v.Vet_ID, v.Vet_FName, v.Vet_LName, v.Vet_Spec,
              s.Service_ID, s.Service_Name, s.Fee
       FROM Appointment a
       JOIN Pet p ON a.Pet_ID = p.Pet_ID
       JOIN Vet v ON a.Vet_ID = v.Vet_ID
       JOIN Service s ON a.Service_ID = s.Service_ID
       WHERE a.Pet_ID = ? AND a.Vet_ID = ? AND a.Service_ID = ?
         AND a.Start_Time = ?
       ORDER BY a.App_ID DESC
       LIMIT 1`,
      [petId, vetId, serviceId, normalizedStartTime]
    );

    return res.status(201).json(rows[0] || { message: 'Appointment booked.' });
  } catch (err) {
    // Check if it's a booking conflict error from stored procedure
    if (err.sqlState === '45000' || err.code === 'ER_SIGNAL_EXCEPTION') {
      const errorMessage = err.message || '';
      if (errorMessage.includes('already booked') || errorMessage.includes('booked')) {
        return res.status(400).json({ 
          message: 'Vet is already booked for this time, choose another time' 
        });
      }
      // Return the stored procedure error message
      return res.status(400).json({ message: errorMessage });
    }
    next(err);
  }
}

// Check if a vet is available at a specific time
async function checkAvailability(req, res, next) {
  const { vetId, startTime } = req.query;

  if (!vetId || !startTime) {
    return res.status(400).json({ message: 'Vet ID and start time are required.' });
  }

  try {
    // Parse and normalize datetime
    let normalizedStartTime;
    if (startTime.includes('T')) {
      normalizedStartTime = startTime.replace('T', ' ').slice(0, 19);
    } else {
      normalizedStartTime = startTime.slice(0, 19);
    }

    const [datePart, timePart] = normalizedStartTime.split(' ');
    const [hours, minutes] = timePart.split(':').map(Number);
    normalizedStartTime = `${datePart} ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;

    // Get service duration to calculate end time
    // We need serviceId, but for now, check if there's any overlap
    // This is a simplified check - ideally we'd need the service duration
    const [existing] = await pool.query(
      `SELECT a.App_ID
       FROM Appointment a
       WHERE a.Vet_ID = ?
       AND (
         (? BETWEEN a.Start_Time AND a.End_Time)
         OR (? BETWEEN a.Start_Time AND a.End_Time)
         OR (a.Start_Time BETWEEN ? AND DATE_ADD(?, INTERVAL 30 MINUTE))
       )`,
      [vetId, normalizedStartTime, normalizedStartTime, normalizedStartTime, normalizedStartTime]
    );
    // const [existing] = await pool.query(
    //   `SELECT a.App_ID
    //    FROM Appointment a
    //    WHERE a.Vet_ID = ?
    //    AND (
    //      a.Start_Time < DATE_ADD(?, INTERVAL 30 MINUTE)
    //      AND a.End_Time > ?
    //    )`,
       
    //   [vetId, normalizedStartTime, normalizedStartTime]
    // );

    return res.json({ available: existing.length === 0 });
  } catch (err) {
    next(err);
  }
}

const VALID_STATUSES = ['Ongoing', 'Complete', 'Cancelled'];

// CLIENT: update own appointment (reschedule) or cancel it
async function updateMyAppointment(req, res, next) {
  const appId = parseInt(req.params.id, 10);
  if (isNaN(appId)) {
    return res.status(400).json({ message: 'Invalid appointment ID.' });
  }

  try {
    // Verify appointment belongs to this client and is Ongoing
    const [mine] = await pool.query(
      `SELECT a.App_ID, a.Pet_ID, a.Vet_ID, a.Service_ID, a.Start_Time, a.Status
       FROM Appointment a
       JOIN Pet p ON a.Pet_ID = p.Pet_ID
       JOIN Owner o ON p.Owner_ID = o.Owner_ID
       WHERE a.App_ID = ? AND o.User_ID = ?`,
      [appId, req.user.userId]
    );

    if (mine.length === 0) {
      return res.status(404).json({ message: 'Appointment not found.' });
    }

    const app = mine[0];
    if (app.Status !== 'Ongoing') {
      return res.status(400).json({ message: 'Only ongoing appointments can be modified or cancelled.' });
    }

    if (req.body.cancel === true) {
      await pool.query(`UPDATE Appointment SET Status = 'Cancelled' WHERE App_ID = ?`, [appId]);
      return res.json({ message: 'Appointment cancelled.' });
    }

    // Reschedule: petId, vetId, serviceId, startTime (all optional but at least one change)
    const { petId, vetId, serviceId, startTime } = req.body;

    let newPetId = app.Pet_ID;
    let newVetId = app.Vet_ID;
    let newServiceId = app.Service_ID;
    let newStartTime = app.Start_Time;

    if (petId != null) {
      await assertPetBelongsToUser(petId, req.user.userId);
      newPetId = petId;
    }
    if (vetId != null) newVetId = vetId;
    if (serviceId != null) newServiceId = serviceId;

    if (startTime != null) {
      let normalizedStartTime;
      if (startTime.includes('T')) {
        normalizedStartTime = startTime.replace('T', ' ').slice(0, 19);
      } else {
        normalizedStartTime = startTime.slice(0, 19);
      }
      const [datePart, timePart] = normalizedStartTime.split(' ');
      const [hours, minutes] = timePart.split(':').map(Number);
      if (minutes !== 0 && minutes !== 30) {
        return res.status(400).json({
          message: 'Appointments can only be at 30-minute intervals (e.g., 1:00, 1:30, 2:00).',
        });
      }
      newStartTime = `${datePart} ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
    }

    // If time/slot changed, check vet availability (exclude current appointment)
    if (newStartTime !== app.Start_Time || newVetId !== app.Vet_ID) {
      const [overlap] = await pool.query(
        `SELECT App_ID FROM Appointment
         WHERE Vet_ID = ? AND App_ID != ?
         AND (
           (? BETWEEN Start_Time AND End_Time)
           OR (? BETWEEN Start_Time AND End_Time)
           OR (Start_Time BETWEEN ? AND DATE_ADD(?, INTERVAL 30 MINUTE))
         )`,
        [newVetId, appId, newStartTime, newStartTime, newStartTime, newStartTime]
      );
      if (overlap.length > 0) {
        return res.status(400).json({ message: 'Vet is already booked for this time, choose another time.' });
      }
    }

    await pool.query(
      `UPDATE Appointment SET Pet_ID = ?, Vet_ID = ?, Service_ID = ?, Start_Time = ?, End_Time = ?
       WHERE App_ID = ?`,
      [newPetId, newVetId, newServiceId, newStartTime, newStartTime, appId]
    );

    // Recompute End_Time from service duration if DB has Duration_Min; otherwise use 30 min
    let mins = 30;
    try {
      const [dur] = await pool.query(
        `SELECT Duration_Min FROM Service WHERE Service_ID = ?`,
        [newServiceId]
      );
      if (dur[0] && dur[0].Duration_Min != null) mins = dur[0].Duration_Min;
    } catch (_) {
      // Service table may not have Duration_Min column
    }
    await pool.query(
      `UPDATE Appointment SET End_Time = DATE_ADD(Start_Time, INTERVAL ? MINUTE) WHERE App_ID = ?`,
      [mins, appId]
    );

    const [updated] = await pool.query(
      `SELECT a.App_ID, a.Start_Time, a.End_Time, a.Status,
              p.Pet_ID, p.Pet_Name,
              v.Vet_ID, v.Vet_FName, v.Vet_LName, v.Vet_Spec,
              s.Service_ID, s.Service_Name, s.Fee
       FROM Appointment a
       JOIN Pet p ON a.Pet_ID = p.Pet_ID
       JOIN Vet v ON a.Vet_ID = v.Vet_ID
       JOIN Service s ON a.Service_ID = s.Service_ID
       WHERE a.App_ID = ?`,
      [appId]
    );

    return res.json(updated[0]);
  } catch (err) {
    next(err);
  }
}

// ADMIN or VET: change appointment status (Ongoing, Complete, Cancelled)
async function updateAppointmentStatus(req, res, next) {
  const appId = parseInt(req.params.id, 10);
  const { status } = req.body;

  if (isNaN(appId)) {
    return res.status(400).json({ message: 'Invalid appointment ID.' });
  }
  if (!status || !VALID_STATUSES.includes(status)) {
    return res.status(400).json({ message: 'Valid status is one of: Ongoing, Complete, Cancelled.' });
  }

  try {
    if (req.user.role === 'VET') {
      const [vetRows] = await pool.query(
        `SELECT Vet_ID FROM Vet v JOIN Employee e ON v.Employee_ID = e.Employee_ID WHERE e.User_ID = ?`,
        [req.user.userId]
      );
      if (vetRows.length === 0) {
        return res.status(404).json({ message: 'Vet profile not found.' });
      }
      const vetId = vetRows[0].Vet_ID;
      const [app] = await pool.query(
        `SELECT App_ID FROM Appointment WHERE App_ID = ? AND Vet_ID = ?`,
        [appId, vetId]
      );
      if (app.length === 0) {
        return res.status(404).json({ message: 'Appointment not found or not assigned to you.' });
      }
    }
    // ADMIN can update any appointment (no extra check)

    await pool.query(`UPDATE Appointment SET Status = ? WHERE App_ID = ?`, [status, appId]);

    const [rows] = await pool.query(
      `SELECT a.App_ID, a.Start_Time, a.End_Time, a.Status,
              p.Pet_ID, p.Pet_Name,
              o.Owner_FName, o.Owner_LName,
              v.Vet_ID, v.Vet_FName, v.Vet_LName, v.Vet_Spec,
              s.Service_ID, s.Service_Name, s.Fee
       FROM Appointment a
       JOIN Pet p ON a.Pet_ID = p.Pet_ID
       JOIN Owner o ON p.Owner_ID = o.Owner_ID
       JOIN Vet v ON a.Vet_ID = v.Vet_ID
       JOIN Service s ON a.Service_ID = s.Service_ID
       WHERE a.App_ID = ?`,
      [appId]
    );

    return res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listMyAppointments,
  listAllAppointments,
  listMyVetAppointments,
  bookAppointment,
  checkAvailability,
  updateMyAppointment,
  updateAppointmentStatus,
};

