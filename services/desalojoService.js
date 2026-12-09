const PDFDocument = require('pdfkit/js/pdfkit.standalone.js');
const { getSupabase } = require('./supabaseClient');
const { subirPdf, borrarPdf } = require('./pdfStorage');

const COMODANTE = {
  nombre: 'MOUNZER DAYOUB',
  dni: '18.866.475',
  cuil: '24-18866475-6',
  domicilio: 'calle Figueroa N° 2052, dpto. 5 planta alta, de la ciudad de Neuquén'
};

function limpiarCalle(texto) {
  return texto.trim().replace(/^calle\s+/i, '');
}

function limpiarNumero(texto) {
  return String(texto).trim().replace(/^(n[°ºo.]?\s*|#\s*)/i, '');
}

// Convierte "Local 4" -> "Local (4)" y "Departamento 3" -> "Departamento (3)"
function formatearLocal(local) {
  const match = local.match(/^(.*?)\s*(\d+)\s*$/);
  return match ? `${match[1] || 'Local'} (${match[2]})` : local;
}

// Con { relleno: true } completa el último renglón con guiones hasta el margen derecho.
function escribirParrafo(doc, segmentos, opciones = {}) {
  const { relleno = false, ...resto } = opciones;
  const config = { align: 'justify', lineGap: 3.5, ...resto };

  segmentos.forEach((seg, index) => {
    const esUltimo = index === segmentos.length - 1;
    doc
      .font(seg.negrita ? 'Times-Bold' : 'Times-Roman')
      .text(seg.texto, {
        ...config,
        continued: relleno || !esUltimo
      });
  });

  if (relleno) {
    doc.font('Times-Roman');
    const anchoUtil = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const usado = doc._wrapper && typeof doc._wrapper.continuedX === 'number' ? doc._wrapper.continuedX : null;

    // Si pdfkit no informa dónde termina el renglón, se usa un relleno corto fijo.
    let guiones = '--------';
    if (usado !== null) {
      const cantidad = Math.floor((anchoUtil - usado) / doc.widthOfString('-')) - 3;
      guiones = cantidad >= 1 ? '-'.repeat(cantidad) : ' ';
    }

    doc.text(guiones, { ...config, continued: false });
  }
}

function crearPdfDesalojo(datos) {
  return new Promise((resolve, reject) => {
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
        numero_inmueble
      } = datos;

      // Adaptación según género del Comodatario
      const esMujer = genero === 'Mujer';
      const nombreComodatario = `${apellido} ${nombre}`.toUpperCase();
      const llamadoComo = esMujer ? 'llamada "Comodataria"' : 'llamado "Comodatario"';
      const parteComodataria = esMujer ? '"Comodataria"' : '"Comodatario"';
      const rolComodatario = esMujer ? 'LA COMODATARIA' : 'EL COMODATARIO';

      // Direcciones armadas con "N°" y "de"
      const direccionComodatario =
        `${limpiarCalle(calle_comodatario)} N° ${limpiarNumero(numero_comodatario)} de ${ciudad_comodatario}`;

      const direccionLocal =
        `${limpiarCalle(calle_inmueble)} N° ${limpiarNumero(numero_inmueble)}`;

      const localFormateado = formatearLocal(local);

      // Nombre limpio del archivo PDF
      const nombreLimpio = `${apellido}_${nombre}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '_');

      const nombreArchivo = `Comodato_Desocupacion_${local.replace(/\s+/g, '')}_${nombreLimpio}.pdf`;

      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 55, bottom: 55, left: 60, right: 60 }
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => {
        resolve({
          pdfBuffer: Buffer.concat(chunks),
          nombreArchivo
        });
      });
      doc.on('error', reject);

      // --- TÍTULO ---
      doc
        .font('Times-Bold')
        .fontSize(14)
        .text('COMODATO DE DESOCUPACIÓN.', { align: 'center', underline: true })
        .moveDown(1.2);

      doc.fontSize(11);

      // --- ENCABEZADO DE PARTES ---
      escribirParrafo(doc, [
        { texto: 'Entre el Sr. ' },
        { texto: COMODANTE.nombre, negrita: true },
        { texto: ', DNI: ' },
        { texto: COMODANTE.dni, negrita: true },
        { texto: ', CUIL: ' },
        { texto: COMODANTE.cuil, negrita: true },
        { texto: ', por una parte, en adelante el ' },
        { texto: 'COMODANTE', negrita: true },
        { texto: ', y por otra, ' },
        { texto: nombreComodatario, negrita: true },
        { texto: ', CUIT: ' },
        { texto: cuit, negrita: true },
        { texto: ', con domicilio en la calle ' },
        { texto: direccionComodatario, negrita: true },
        { texto: `, en adelante ${llamadoComo}, por la otra, celebran el presente Contrato de Comodato, sujeto a las siguientes cláusulas:` }
      ]);
      doc.moveDown(0.75);

      // --- CLÁUSULA 1 (fecha de entrega en blanco para completar) ---
      escribirParrafo(doc, [
        { texto: '1. ', negrita: true },
        { texto: `${rolComodatario} se compromete y obliga a restituir a EL COMODANTE, la propiedad ubicada en calle ` },
        { texto: direccionLocal, negrita: true },
        { texto: ', ' },
        { texto: localFormateado, negrita: true },
        {
          texto:
            ', en la Ciudad de Neuquén, que EL COMODANTE recibe libre de toda ocupación u objetos extraños a la locación ' +
            'y en las condiciones de buen estado y conservación que corresponde por COMODATO para el día ' +
            '___/___/______ y a cuyo fin para ese momento las partes se constituyen en el aludido inmueble.'
        }
      ], { relleno: true });
      doc.moveDown(0.75);

      // --- CLÁUSULA 2 ---
      escribirParrafo(doc, [
        { texto: '2. ', negrita: true },
        { texto: `Se deja constancia que ${rolComodatario} es el único ocupante del inmueble.` }
      ], { relleno: true });
      doc.moveDown(0.75);

      // --- CLÁUSULA 3 ---
      escribirParrafo(doc, [
        { texto: '3. ', negrita: true },
        {
          texto:
            'El presente acuerdo de voluntades no implica, y así lo declaran expresamente las partes, renovación, ' +
            'prórroga ni tácitas reconducciones del contrato de COMODATO celebrado oportunamente por ambas.'
        }
      ], { relleno: true });
      doc.moveDown(0.75);

      // --- CLÁUSULA 4 ---
      escribirParrafo(doc, [
        { texto: '4. ', negrita: true },
        {
          texto:
            `Para el supuesto de incumplimiento de la desocupación en el plazo pactado en la cláusula primera, ` +
            `la parte ${parteComodataria} será responsable por los daños y perjuicios que causare y EL COMODANTE ` +
            'podrá demandar el resarcimiento por los daños y perjuicios por la vía judicial correspondiente para la ' +
            'homologación judicial de conformidad a lo dispuesto en la cláusula siguiente.'
        }
      ], { relleno: true });
      doc.moveDown(0.75);

      // --- CLÁUSULA 5 ---
      escribirParrafo(doc, [
        { texto: '5. ', negrita: true },
        {
          texto:
            'Queda facultado EL COMODANTE para solicitar la homologación judicial de este convenio ante Juez competente ' +
            'a los efectos que se le otorgue fuerza de sentencia y/o iniciar demanda anticipada de desalojo para ' +
            'diligenciado en la oportunidad prevista para la desocupación.'
        }
      ], { relleno: true });
      doc.moveDown(0.75);

      // --- CLÁUSULA 6 (fecha de firma en blanco para completar) ---
      escribirParrafo(doc, [
        { texto: '6. ', negrita: true },
        { texto: 'Las partes constituyen domicilios especiales a todo efecto judicial o extrajudicial, ' },
        { texto: `EL COMODANTE ${COMODANTE.nombre}`, negrita: true },
        { texto: ', DNI: ' },
        { texto: COMODANTE.dni, negrita: true },
        { texto: ', con domicilio real en ' },
        { texto: COMODANTE.domicilio, negrita: true },
        { texto: '. - Y ' },
        { texto: `${rolComodatario}, ${nombreComodatario}`, negrita: true },
        { texto: ', CUIT: ' },
        { texto: cuit, negrita: true },
        { texto: ', con domicilio en la calle ' },
        { texto: direccionComodatario, negrita: true },
        {
          texto:
            ', las que se someten a la jurisdicción ordinaria de los tribunales de la Ciudad de Neuquén. ' +
            'A los fines legales pertinentes, se firma un ejemplar de un mismo tenor y a un solo efecto, ' +
            'en la ciudad de Neuquén a los ___ días, del mes de __________________ del año _____.'
        }
      ], { relleno: true });

      // --- FIRMA ÚNICA (SOLO COMODATARIA / COMODATARIO) ---
      doc.moveDown(4.5);
      const yFirma = doc.y;
      const anchoFirma = 240;
      const xCentrado = (doc.page.width - anchoFirma) / 2;

      doc.font('Times-Roman').fontSize(10.5);
      doc.text('__________________________________', xCentrado, yFirma, {
        width: anchoFirma,
        align: 'center'
      });

      doc.font('Times-Bold').fontSize(10);
      doc.text(rolComodatario, xCentrado, yFirma + 16, {
        width: anchoFirma,
        align: 'center'
      });

      doc.font('Times-Roman').fontSize(9.5);
      doc.text(nombreComodatario, xCentrado, yFirma + 30, {
        width: anchoFirma,
        align: 'center'
      });

      doc.font('Times-Roman').fontSize(9.5);
      doc.text(`CUIT: ${cuit}`, xCentrado, yFirma + 44, {
        width: anchoFirma,
        align: 'center'
      });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

// Guarda el comodato de desocupación en la base de datos (tabla "desalojos") junto con su PDF.
async function guardarDesalojo(datos, pdfBuffer, nombreArchivo) {
  const ruta = await subirPdf('desalojos', nombreArchivo, pdfBuffer);

  const { data, error } = await getSupabase()
    .from('desalojos')
    .insert({
      local: datos.local,
      tipo: datos.tipo || (String(datos.local).startsWith('Departamento') ? 'residencial' : 'comercial'),
      nombre: datos.nombre,
      apellido: datos.apellido,
      cuit: datos.cuit,
      genero: datos.genero,
      ciudad_comodatario: datos.ciudad_comodatario,
      calle_comodatario: datos.calle_comodatario,
      numero_comodatario: datos.numero_comodatario,
      calle_inmueble: datos.calle_inmueble,
      numero_inmueble: datos.numero_inmueble,
      nombre_archivo: nombreArchivo,
      pdf_path: ruta
    })
    .select('id')
    .single();

  if (error) {
    await borrarPdf(ruta);
    throw error;
  }
  return data;
}

module.exports = {
  crearPdfDesalojo,
  guardarDesalojo
};