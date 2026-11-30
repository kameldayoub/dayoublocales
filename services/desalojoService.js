
const PDFDocument = require('pdfkit/js/pdfkit.standalone.js');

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

function formatearLocal(local) {
  const match = local.match(/\d+/);
  return match ? `Local (${match[0]})` : local;
}

function escribirParrafo(doc, segmentos, opciones = {}) {
  const config = { align: 'justify', lineGap: 3.5, ...opciones };

  segmentos.forEach((seg, index) => {
    const esUltimo = index === segmentos.length - 1;
    doc
      .font(seg.negrita ? 'Times-Bold' : 'Times-Roman')
      .text(seg.texto, {
        ...config,
        continued: !esUltimo
      });
  });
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
            '___________________________ y a cuyo fin para ese momento las partes se constituyen en el aludido inmueble.-'
        }
      ]);
      doc.moveDown(0.75);

      // --- CLÁUSULA 2 ---
      escribirParrafo(doc, [
        { texto: '2. ', negrita: true },
        { texto: `Se deja constancia que ${rolComodatario} es el único ocupante del inmueble. --------` }
      ]);
      doc.moveDown(0.75);

      // --- CLÁUSULA 3 ---
      escribirParrafo(doc, [
        { texto: '3. ', negrita: true },
        {
          texto:
            'El presente acuerdo de voluntades no implica, y así lo declaran expresamente las partes, renovación, ' +
            'prórroga ni tácitas reconducciones del contrato de COMODATO celebrado oportunamente por ambas.'
        }
      ]);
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
      ]);
      doc.moveDown(0.75);

      // --- CLÁUSULA 5 ---
      escribirParrafo(doc, [
        { texto: '5. ', negrita: true },
        {
          texto:
            'Queda facultado EL COMODANTE para solicitar la homologación judicial de este convenio ante Juez competente ' +
            'a los efectos que se le otorgue fuerza de sentencia y/o iniciar demanda anticipada de desalojo para ' +
            'diligenciado en la oportunidad prevista para la desocupación.---'
        }
      ]);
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
            'en la ciudad de Neuquén a los _______ días, del mes de ___________________ del año __________.'
        }
      ]);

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

module.exports = {
  crearPdfDesalojo
};