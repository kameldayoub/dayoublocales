const desalojoService = require("../services/desalojoService");
const unidades = require("../services/unidades");

async function generarDesalojo(req, res) {
  try {
    const {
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
    };

    const faltantes = Object.entries(camposRequeridos)
      .filter(([, valor]) => !valor || String(valor).trim() === "")
      .map(([campo]) => campo);

    if (faltantes.length > 0) {
      return res.status(400).json({
        error: `Faltan campos obligatorios: ${faltantes.join(", ")}`,
      });
    }

    // 2. Validar valores permitidos
    // Locales y departamentos habilitados: ver services/unidades.js
    if (!unidades.TODAS.includes(local)) {
      return res
        .status(400)
        .json({ error: "El local o departamento seleccionado no es válido." });
    }

    if (genero !== "Hombre" && genero !== "Mujer") {
      return res
        .status(400)
        .json({ error: "El género debe ser Hombre o Mujer." });
    }

    // 3. Armar objeto limpio y llamar al service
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
    };

    const tipoContrato = unidades.tipoDe(datosValidados.local);

    const { pdfBuffer, nombreArchivo } =
      await desalojoService.crearPdfDesalojo(datosValidados);

    // Guardar el contrato en la base de datos. Si falla, igual se entrega el PDF.
    let guardado = true;
    try {
      await desalojoService.guardarDesalojo(
        { ...datosValidados, tipo: tipoContrato },
        pdfBuffer,
        nombreArchivo,
      );
    } catch (errorDb) {
      guardado = false;
      console.error("No se pudo guardar el desalojo en la base de datos:", errorDb);
    }
    res.setHeader("X-Guardado", guardado ? "si" : "no");

    // 4. Enviar PDF para descarga
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${nombreArchivo}"`,
    );
    return res.send(pdfBuffer);
  } catch (error) {
    console.error("Error en desalojoController:", error);
    return res.status(500).json({
      error: "Ocurrió un error interno al generar el PDF de desocupación.",
    });
  }
}

module.exports = {
  generarDesalojo,
};