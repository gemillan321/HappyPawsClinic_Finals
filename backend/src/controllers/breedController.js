const pool = require('../config/db');

// List all breeds (public - no auth required for dropdown)
async function listBreeds(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT * FROM Breed ORDER BY Species, Breed_Name');
    return res.json(rows);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listBreeds,
};
