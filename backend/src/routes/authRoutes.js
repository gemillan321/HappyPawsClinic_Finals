const express = require('express');
const { registerClient, login, me } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.post('/register', registerClient);
router.post('/login', login);
router.get('/me', authenticate, me);

module.exports = router;

