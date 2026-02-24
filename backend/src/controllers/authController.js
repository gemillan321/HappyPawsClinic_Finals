const bcrypt = require('bcrypt');
const pool = require('../config/db');
const { signToken } = require('../utils/jwt');

const SALT_ROUNDS = 10;

// CLIENT registration: creates Login row (Role CLIENT) and Owner row in a transaction
async function registerClient(req, res, next) {
  const {
    firstName,
    lastName,
    middleInitial,
    email,
    password,
    phone,
    tel,
    address,
  } = req.body;

  if (!firstName || !lastName || !email || !password || !phone || !address) {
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
      [`${firstName} ${lastName}`, email, hashed, 'CLIENT']
    );
    const userId = userResult.insertId;

    await connection.query(
      `INSERT INTO Owner (User_ID, Owner_FName, Owner_LName, Owner_MI, Phone_Num, Tel_Num, Address)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        firstName,
        lastName,
        middleInitial || null,
        phone,
        tel || null,
        address,
      ]
    );

    await connection.commit();

    const token = signToken({ userId, role: 'CLIENT', email });

    return res.status(201).json({
      token,
      user: {
        userId,
        name: `${firstName} ${lastName}`,
        email,
        role: 'CLIENT',
      },
    });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
}

// Login for CLIENT, ADMIN, VET
async function login(req, res, next) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT User_ID, Name, Email, Password, Role FROM Login WHERE Email = ?',
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const user = rows[0];
    const passwordMatches = await bcrypt.compare(password, user.Password);
    if (!passwordMatches) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const token = signToken({
      userId: user.User_ID,
      role: user.Role,
      email: user.Email,
    });

    return res.json({
      token,
      user: {
        userId: user.User_ID,
        name: user.Name,
        email: user.Email,
        role: user.Role,
      },
    });
  } catch (err) {
    next(err);
  }
}

// Current authenticated user profile (basic)
async function me(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT User_ID, Name, Email, Role FROM Login WHERE User_ID = ?',
      [req.user.userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const user = rows[0];
    return res.json({
      user: {
        userId: user.User_ID,
        name: user.Name,
        email: user.Email,
        role: user.Role,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  registerClient,
  login,
  me,
};

