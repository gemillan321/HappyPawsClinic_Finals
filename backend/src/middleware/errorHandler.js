function errorHandler(err, req, res, next) {
  // Basic logging for backend only
  console.error(err);

  // Known application errors can set status and message
  if (err.status && err.message) {
    return res.status(err.status).json({ message: err.message });
  }

  // Handle MySQL duplicate key errors without exposing raw SQL
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(400).json({ message: 'Duplicate value violates unique constraint.' });
  }

  // Custom SQLSTATE from stored procedures, e.g., BookAppointment conflict
  if (err.sqlState === '45000' || err.code === 'ER_SIGNAL_EXCEPTION') {
    const errorMessage = err.message || 'Database business rule violation.';
    // Extract the actual message from MySQL error if wrapped
    const match = errorMessage.match(/Vet is already booked/i);
    if (match) {
      return res.status(400).json({ message: 'Vet is already booked for this time, choose another time' });
    }
    return res.status(400).json({ message: errorMessage });
  }

  // Generic fallback
  return res.status(500).json({ message: 'Internal server error.' });
}

module.exports = errorHandler;

