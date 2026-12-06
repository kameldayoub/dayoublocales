const desalojoService = require("../services/desalojoService");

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
    // Planta 1: Local 1 al 4. Planta 2: Local 6 al 9 (el 5 está clausurado).
    // Planta 3 (Local 10 al 14) está clausurada y no se acepta.
    const localesValidos = [
      "Local 1",
      "Local 2",
      "Local 3",
      "Local 4",
      "Local 6",
      "Local 7",
      "Local 8",
      "Local 9",
    ];
    if (!localesValidos.includes(local)) {
      return res
        .status(400)
        .json({ error: "El local seleccionado no es válido." });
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

    const { pdfBuffer, nombreArchivo } =
      await desalojoService.crearPdfDesalojo(datosValidados);

    // Guardar el contrato en la base de datos. Si falla, igual se entrega el PDF.
    let guardado = true;
    try {
      await desalojoService.guardarDesalojo(datosValidados, pdfBuffer, nombreArchivo);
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
