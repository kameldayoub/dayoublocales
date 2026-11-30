const express = require('express');
const router = express.Router();
const comodatoController = require('../controller/comodatoController');

// Endpoint final: POST /api/comodato/generar
router.post('/generar', comodatoController.generarComodato);

module.exports = router;