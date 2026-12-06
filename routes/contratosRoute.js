const express = require('express');
const router = express.Router();
const contratosController = require('../controller/contratosController');

// GET /api/contratos/verificar  (comprueba la clave)
router.get('/verificar', contratosController.verificarClave, (req, res) => res.json({ ok: true }));

// GET /api/contratos/local/Local 4
router.get('/local/:local', contratosController.verificarClave, contratosController.contratosPorLocal);

module.exports = router;
