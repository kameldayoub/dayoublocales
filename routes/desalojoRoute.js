const express = require('express');
const router = express.Router();
const desalojoController = require('../controllers/desalojoController');

// Endpoint final: POST /api/desalojo/generar
router.post('/generar', desalojoController.generarDesalojo);

module.exports = router;