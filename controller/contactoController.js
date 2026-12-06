const contactoService = require('../services/contactoService');

// Planta 1: Local 1 al 4. Planta 2: Local 6 al 9. El 5 y la Planta 3 están clausurados.
const LOCALES_VALIDOS = ['Local 1', 'Local 2', 'Local 3', 'Local 4', 'Local 6', 'Local 7', 'Local 8', 'Local 9'];

function limpiar(valor, max) {
  return String(valor ?? '').trim().slice(0, max);
}

async function enviarContacto(req, res) {
  try {
    const b = req.body || {};

    // Campo trampa para bots: si viene completo, se ignora sin avisar.
    if (limpiar(b.web, 100)) return res.json({ ok: true });

    const local = limpiar(b.local, 20);
    const nombre = limpiar(b.nombre, 80);
    const apellido = limpiar(b.apellido, 80);
    const contacto = limpiar(b.contacto, 120);
    const mensaje = limpiar(b.mensaje, 2000);
    const dni = limpiar(b.dni, 20).replace(/[.\s]/g, '');
    const cuilNumeros = limpiar(b.cuil, 20).replace(/[-.\s]/g, '');

    if (!LOCALES_VALIDOS.includes(local)) {
      return res.status(400).json({ error: 'El local seleccionado no es válido.' });
    }
    if (b.mascota !== 'si' && b.mascota !== 'no') {
      return res.status(400).json({ error: 'Indicá si va a tener mascota.' });
    }
    if (b.convivencia !== 'solo' && b.convivencia !== 'acompanado') {
      return res.status(400).json({ error: 'Indicá si va a vivir solo o en compañía.' });
    }
    if (!nombre || !apellido || contacto.length < 5) {
      return res.status(400).json({ error: 'Completá nombre, apellido y un dato de contacto.' });
    }
    if (!/^\d{7,8}$/.test(dni)) {
      return res.status(400).json({ error: 'El DNI debe tener 7 u 8 números.' });
    }
    if (!/^\d{11}$/.test(cuilNumeros)) {
      return res.status(400).json({ error: 'El CUIL debe tener 11 números.' });
    }

    const datos = {
      local,
      mascota: b.mascota === 'si',
      convivencia: b.convivencia,
      nombre,
      apellido,
      dni,
      cuil: `${cuilNumeros.slice(0, 2)}-${cuilNumeros.slice(2, 10)}-${cuilNumeros.slice(10)}`,
      contacto,
      mensaje
    };

    // 1. Guardar en la base de datos
    const { id } = await contactoService.guardarContacto(datos);

    // 2. Enviar el mail. Si falla, la consulta ya quedó guardada (email_enviado = false).
    try {
      await contactoService.enviarCorreo(datos);
      await contactoService.marcarEmailEnviado(id);
    } catch (errorMail) {
      console.error('No se pudo enviar el mail de contacto:', errorMail);
    }

    return res.json({ ok: true });
  } catch (error) {
    console.error('Error en contactoController:', error);
    return res.status(500).json({ error: 'No pudimos registrar tu consulta. Probá de nuevo en unos minutos.' });
  }
}

module.exports = { enviarContacto };
