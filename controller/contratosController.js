const crypto = require('crypto');
const contratosService = require('../services/contratosService');

const hash = (texto) => crypto.createHash('sha256').update(String(texto)).digest();

// Los contratos tienen datos personales: se piden con una clave (variable ADMIN_PASSWORD).
function verificarClave(req, res, next) {
  const esperada = (process.env.ADMIN_PASSWORD || '').trim();
  if (!esperada) {
    return res.status(500).json({ error: 'El acceso a contratos no está configurado en el servidor.' });
  }
  const recibida = (req.get('x-admin-key') || '').trim();
  if (!crypto.timingSafeEqual(hash(recibida), hash(esperada))) {
    return res.status(401).json({ error: 'Clave incorrecta.' });
  }
  next();
}

async function contratosPorLocal(req, res) {
  try {
    const local = String(req.params.local || '').trim();
    if (!/^(Local|Departamento) \d{1,2}$/.test(local)) {
      return res.status(400).json({ error: 'Local no válido.' });
    }
    res.set('Cache-Control', 'no-store');
    return res.json(await contratosService.buscarPorLocal(local));
  } catch (error) {
    console.error('Error en contratosController:', error);
    return res.status(500).json({ error: 'No se pudieron consultar los contratos.' });
  }
}

module.exports = { verificarClave, contratosPorLocal };
