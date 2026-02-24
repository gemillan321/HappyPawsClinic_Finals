const express = require('express');
const {
  getRecordsForMyPet,
  createMedicalRecord,
  listAllRecords,
  listMyVetRecords,
} = require('../controllers/medicalRecordController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// CLIENT
router.get('/pet/:petId', authenticate, authorize('CLIENT'), getRecordsForMyPet);

// VET
router.get('/vet/my', authenticate, authorize('VET'), listMyVetRecords);

// ADMIN & VET
router.post('/', authenticate, authorize('ADMIN', 'VET'), createMedicalRecord);
router.get('/', authenticate, authorize('ADMIN', 'VET'), listAllRecords);

module.exports = router;

