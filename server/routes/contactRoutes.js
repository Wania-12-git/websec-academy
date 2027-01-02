
const express = require('express');
const contactController = require('../controllers/contactController');

const router = express.Router();

// Submit a contact message
router.post('/', contactController.submit);

module.exports = router;
