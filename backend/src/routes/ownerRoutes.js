const express = require('express');
const { getMyOwnerProfile, listOwners, createOwner } = require('../controllers/ownerController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// CLIENT
router.get('/me', authenticate, authorize('CLIENT'), getMyOwnerProfile);

// ADMIN
router.get('/', authenticate, authorize('ADMIN'), listOwners);
router.post('/', authenticate, authorize('ADMIN'), createOwner);

module.exports = router;

