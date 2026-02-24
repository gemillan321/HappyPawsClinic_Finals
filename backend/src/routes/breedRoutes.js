const express = require('express');
const { listBreeds } = require('../controllers/breedController');

const router = express.Router();

router.get('/', listBreeds);

module.exports = router;
