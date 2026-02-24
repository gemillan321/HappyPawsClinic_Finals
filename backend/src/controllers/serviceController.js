const pool = require('../config/db');

// List all services (public)
async function listServices(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT * FROM Service');
    return res.json(rows);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listServices,
};

