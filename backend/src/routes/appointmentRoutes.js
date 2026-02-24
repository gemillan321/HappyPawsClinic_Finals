const express = require('express');
const {
  listMyAppointments,
  listAllAppointments,
  listMyVetAppointments,
  bookAppointment,
  checkAvailability,
  updateMyAppointment,
  updateAppointmentStatus,
} = require('../controllers/appointmentController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// CLIENT
router.get('/my', authenticate, authorize('CLIENT'), listMyAppointments);
router.get('/check-availability', authenticate, authorize('CLIENT'), checkAvailability);
router.post('/', authenticate, authorize('CLIENT'), bookAppointment);
router.patch('/my/:id', authenticate, authorize('CLIENT'), updateMyAppointment);

// VET
router.get('/vet/my', authenticate, authorize('VET'), listMyVetAppointments);

// ADMIN
router.get('/', authenticate, authorize('ADMIN'), listAllAppointments);

// ADMIN & VET: change appointment status
router.patch('/:id/status', authenticate, authorize('ADMIN', 'VET'), updateAppointmentStatus);

module.exports = router;

