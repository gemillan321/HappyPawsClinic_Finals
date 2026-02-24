const express = require('express');
const { listPets, createPet, updatePet, deletePet } = require('../controllers/petController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, authorize('CLIENT', 'ADMIN', 'VET'), listPets);
router.post('/', authenticate, authorize('CLIENT', 'ADMIN'), createPet);
router.put('/:id', authenticate, authorize('CLIENT', 'ADMIN'), updatePet);
router.delete('/:id', authenticate, authorize('CLIENT', 'ADMIN'), deletePet);

module.exports = router;

