const express = require('express');
const { createAdmin, createVet, listVets } = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/admins', authenticate, authorize('ADMIN'), createAdmin);
router.post('/vets', authenticate, authorize('ADMIN'), createVet);
// router.get('/vets', authenticate, authorize('ADMIN', 'CLIENT'), listVets);
router.get('/vets', authenticate, authorize('ADMIN', 'CLIENT', 'VET'), listVets);
module.exports = router;

