const express = require('express');
const router = express.Router();
const contactoController = require('../controller/contactoController');

// POST /api/contacto
router.post('/', contactoController.enviarContacto);

module.exports = router;
