const bcrypt = require('bcrypt');
const pool = require('../config/db');

const SALT_ROUNDS = 10;

// ADMIN: create another ADMIN user (with Employee row)
async function createAdmin(req, res, next) {
  const { firstName, lastName, email, password } = req.body;

  if (!firstName || !lastName || !email || !password) {
    return res.status(400).json({ message: 'Missing required fields.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [existing] = await connection.query(
      'SELECT User_ID FROM Login WHERE Email = ?',
      [email]
    );
    if (existing.length > 0) {
      await connection.rollback();
      return res.status(400).json({ message: 'Email is already registered.' });
    }

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);

    const [userResult] = await connection.query(
      'INSERT INTO Login (Name, Email, Password, Role) VALUES (?, ?, ?, ?)',
      [`${firstName} ${lastName}`, email, hashed, 'ADMIN']
    );
    const userId = userResult.insertId;
    let User_IDs;
    const [employeeResult] = await connection.query(
      'INSERT INTO Employee (User_ID) VALUES (?)',
      // [userId]
      [User_IDs]
    );

    await connection.commit();

    return res.status(201).json({
      userId,
      employeeId: employeeResult.insertId,
      name: `${firstName} ${lastName}`,
      email,
      role: 'ADMIN',
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
}

// ADMIN: create Vet (Login + Employee + Vet)
async function createVet(req, res, next) {
  const { firstName, lastName, email, password, specialization } = req.body;

  if (!firstName || !lastName || !email || !password || !specialization) {
    return res.status(400).json({ message: 'Missing required fields.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [existing] = await connection.query(
      'SELECT User_ID FROM Login WHERE Email = ?',
      [email]
    );
    if (existing.length > 0) {
      await connection.rollback();
      return res.status(400).json({ message: 'Email is already registered.' });
    }

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);

    const [userResult] = await connection.query(
      'INSERT INTO Login (Name, Email, Password, Role) VALUES (?, ?, ?, ?)',
      [`${firstName} ${lastName}`, email, hashed, 'VET']
    );
    const userId = userResult.insertId;

    const [employeeResult] = await connection.query(
      'INSERT INTO Employee (User_ID) VALUES (?)',
      [userId]
    );
    const employeeId = employeeResult.insertId;

    const [vetResult] = await connection.query(
      `INSERT INTO Vet (Employee_ID, Vet_FName, Vet_LName, Vet_Spec)
       VALUES (?, ?, ?, ?)`,
      [employeeId, firstName, lastName, specialization]
    );

    await connection.commit();

    return res.status(201).json({
      userId,
      employeeId,
      vetId: vetResult.insertId,
      name: `${firstName} ${lastName}`,
      email,
      role: 'VET',
      specialization,
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
}

// ADMIN: list vets (for appointment booking and management)
async function listVets(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT v.Vet_ID, v.Vet_FName, v.Vet_LName, v.Vet_Spec,
              e.Employee_ID, l.User_ID, l.Email
       FROM Vet v
       JOIN Employee e ON v.Employee_ID = e.Employee_ID
       JOIN Login l ON e.User_ID = l.User_ID`
    );
    return res.json(rows);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createAdmin,
  createVet,
  listVets,
};

