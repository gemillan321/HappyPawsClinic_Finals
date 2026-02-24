const pool = require('../config/db');

// For CLIENT: get their Owner record by User_ID
async function getMyOwnerProfile(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM Owner WHERE User_ID = ?',
      [req.user.userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Owner profile not found.' });
    }

    return res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

// ADMIN: list all owners with basic Login info
async function listOwners(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT o.*, l.Email, l.Name, l.Role
       FROM Owner o
       LEFT JOIN Login l ON o.User_ID = l.User_ID`
    );
    return res.json(rows);
  } catch (err) {
    next(err);
  }
}

// ADMIN: create owner without login (matches AddOwner procedure intent)
async function createOwner(req, res, next) {
  const {
    firstName,
    lastName,
    middleInitial,
    phone,
    tel,
    address,
  } = req.body;

  if (!firstName || !lastName || !phone || !address) {
    return res.status(400).json({ message: 'Missing required fields.' });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO Owner (User_ID, Owner_FName, Owner_LName, Owner_MI, Phone_Num, Tel_Num, Address)
       VALUES (NULL, ?, ?, ?, ?, ?, ?)`,
      [
        firstName,
        lastName,
        middleInitial || null,
        phone,
        tel || null,
        address,
      ]
    );

    const [ownerRows] = await pool.query(
      'SELECT * FROM Owner WHERE Owner_ID = ?',
      [result.insertId]
    );

    return res.status(201).json(ownerRows[0]);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMyOwnerProfile,
  listOwners,
  createOwner,
};

