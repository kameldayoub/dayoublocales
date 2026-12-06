const comodatoService = require('../services/comodatoService');

async function generarComodato(req, res) {
  try {
    const {
      local,
      tipo,
      nombre,
      apellido,
      cuit,
      calle_comodatario,
      numero_comodatario,
      ciudad_comodatario,
      genero,
      calle_inmueble,
      numero_inmueble,
      fecha_inicio,
      fecha_fin,
      plazo_meses,
      plazo_meses_numero
    } = req.body;

    // 1. Validar campos obligatorios
    const camposRequeridos = {
      local,
      nombre,
      apellido,
      cuit,
      calle_comodatario,
      numero_comodatario,
      ciudad_comodatario,
      genero,
      calle_inmueble,
      numero_inmueble,
      fecha_inicio,
      fecha_fin,
      plazo_meses
    };

    const faltantes = Object.entries(camposRequeridos)
      .filter(([, valor]) => !valor || String(valor).trim() === '')
      .map(([campo]) => campo);

    if (faltantes.length > 0) {
      return res.status(400).json({
        error: `Faltan campos obligatorios: ${faltantes.join(', ')}`
      });
    }

    // 2. Validar valores permitidos
    // Planta 1 = comercial. Planta 2 = residencial (Local 6 al 9; el 5 está clausurado).
    // Planta 3 (Local 10 al 14) está clausurada y no se acepta.
    const LOCALES_POR_TIPO = {
      comercial: ['Local 1', 'Local 2', 'Local 3', 'Local 4', 'Local 9'],
      residencial: ['Local 6', 'Local 7', 'Local 8', 'Local 9']
    };
    const tipoContrato = tipo === 'residencial' ? 'residencial' : 'comercial';
    const localesValidos = LOCALES_POR_TIPO[tipoContrato];
    if (!localesValidos.includes(local)) {
      return res.status(400).json({ error: 'El local seleccionado no es válido.' });
    }

    if (genero !== 'Hombre' && genero !== 'Mujer') {
      return res.status(400).json({ error: 'El género debe ser Hombre o Mujer.' });
    }

    // 3. Validar coherencia de fechas
    const inicio = new Date(`${fecha_inicio}T00:00:00`);
    const fin = new Date(`${fecha_fin}T00:00:00`);

    if (Number.isNaN(inicio.getTime()) || Number.isNaN(fin.getTime())) {
      return res.status(400).json({ error: 'El formato de las fechas no es válido.' });
    }

    if (fin <= inicio) {
      return res.status(400).json({
        error: 'La fecha de finalización debe ser posterior a la fecha de inicio.'
      });
    }

    // 4. Armar objeto limpio y llamar al service
    const datosValidados = {
      local: local.trim(),
      nombre: nombre.trim(),
      apellido: apellido.trim(),
      cuit: cuit.trim(),
      calle_comodatario: calle_comodatario.trim(),
      numero_comodatario: String(numero_comodatario).trim(),
      ciudad_comodatario: ciudad_comodatario.trim(),
      genero,
      calle_inmueble: calle_inmueble.trim(),
      numero_inmueble: String(numero_inmueble).trim(),
      fecha_inicio,
      fecha_fin,
      plazo_meses: plazo_meses.trim(),
      plazo_meses_numero: Number(plazo_meses_numero) || 0
    };

    const crearPdf = tipoContrato === 'residencial'
      ? comodatoService.crearPdfComodatoResidencial
      : comodatoService.crearPdfComodato;

    if (typeof crearPdf !== 'function') {
      return res.status(501).json({
        error: 'El comodato para departamentos todavía no está disponible.'
      });
    }

    const { pdfBuffer, nombreArchivo } = await crearPdf(datosValidados);

    // Guardar el comodato en la base de datos. Si falla, igual se entrega el PDF.
    let guardado = true;
    try {
      await comodatoService.guardarComodato({ ...datosValidados, tipo: tipoContrato }, pdfBuffer, nombreArchivo);
    } catch (errorDb) {
      guardado = false;
      console.error('No se pudo guardar el comodato en la base de datos:', errorDb);
    }
    res.setHeader('X-Guardado', guardado ? 'si' : 'no');

    // 5. Devolver el PDF listo para descargar
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);
    return res.send(pdfBuffer);
  } catch (error) {
    console.error('Error en comodatoController:', error);
    return res.status(500).json({
      error: 'Ocurrió un error interno al generar el PDF del comodato.'
    });
  }
}

module.exports = {
  generarComodato
};