const PDFDocument = require('pdfkit/js/pdfkit.standalone.js');
const { getSupabase } = require('./supabaseClient');
const { subirPdf, borrarPdf } = require('./pdfStorage');

// Datos fijos del Comodante y del inmueble
const COMODANTE = {
  nombre: 'MOUNZER DAYOUB',
  dni: '18.866.475',
  cuil: '24-18866475-6',
  domicilio: 'la calle Figueroa N° 2052, dpto. 5 planta alta, de la ciudad de Neuquén'
};

const NOMENCLATURA_CATASTRAL = '09-20-076-7330-0000';

// Textos que cambian según el tipo de contrato.
// "comercial" = locales de la Planta 1. "residencial" = departamentos (Plantas 2 y 3).
const TERCERA_BASE =
  'El uso que deberá darse a la cosa comodatada es como uso comercial y se prohíbe darle un uso distinto, ' +
  'estableciéndose como cláusula penal por su transgresión de $ 5000,00 por día, además de la rescisión ' +
  'del Comodato por culpa del Comodatario, y por los daños y perjuicios.-';

const PLANTILLAS = {
  comercial: {
    segunda:
      'La cosa comodatada está en excelente estado de conservación, con las siguientes particularidades: ' +
      'salón, sanitarios, termotanque, herrajes, llaves, vidrios, carpintería, instalaciones eléctricas, de agua y demás accesorios.',
    tercera: TERCERA_BASE
  },
  residencial: {
    segunda:
      'La cosa comodatada está en excelente estado de conservación, con las siguientes particularidades: ' +
      'salón, sanitarios, herrajes, llaves, vidrios, carpintería, instalaciones eléctricas, de agua y demás accesorios.',
    tercera: TERCERA_BASE
  }
};

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

function descomponerFecha(fechaISO) {
  const [anio, mes, dia] = fechaISO.split('-');
  return {
    dia: String(parseInt(dia, 10)),
    mes: MESES[parseInt(mes, 10) - 1],
    anio
  };
}

// Evita duplicar "calle" si se escribe "calle Figueroa"
function limpiarCalle(texto) {
  return texto.trim().replace(/^calle\s+/i, '');
}

// Evita duplicar "N°" si se escribe "N° 2062" o "#2062"
function limpiarNumero(texto) {
  return String(texto).trim().replace(/^(n[°ºo.]?\s*|#\s*)/i, '');
}

// Convierte "Local 4" -> "Local (4)" y "Departamento 3" -> "Departamento (3)"
function formatearLocal(local) {
  const match = local.match(/^(.*?)\s*(\d+)\s*$/);
  return match ? `${match[1] || 'Local'} (${match[2]})` : local;
}

function escribirParrafo(doc, segmentos, opciones = {}) {
  const config = { align: 'justify', lineGap: 3.5, ...opciones };

  segmentos.forEach((seg, index) => {
    const esUltimo = index === segmentos.length - 1;
    doc
      .font(seg.negrita ? 'Times-Bold' : 'Times-Roman')
      .text(seg.texto, {
        ...config,
        underline: Boolean(seg.subrayado),
        continued: !esUltimo
      });
  });
}

function generarPdfComodato(datos, tipo) {
  return new Promise((resolve, reject) => {
    try {
      const plantilla = PLANTILLAS[tipo] || PLANTILLAS.comercial;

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
        fecha_inicio,
        fecha_fin,
        plazo_meses
      } = datos;

      // Adaptación según género del Comodatario
      const esMujer = genero === 'Mujer';
      const nombreComodatario = `${apellido} ${nombre}`.toUpperCase();
      const llamadoComo = esMujer ? 'llamada "Comodataria"' : 'llamado "Comodatario"';
      const rolComodatario = esMujer ? 'LA COMODATARIA' : 'EL COMODATARIO';
      const entregaA = esMujer ? 'a la Comodataria' : 'al Comodatario';

      // Armado de direcciones con "N°" y "de"
      const direccionComodatario =
        `${limpiarCalle(calle_comodatario)} N° ${limpiarNumero(numero_comodatario)} de ${ciudad_comodatario}`;

      const direccionLocal =
        `${limpiarCalle(calle_inmueble)} N° ${limpiarNumero(numero_inmueble)}`;

      const localFormateado = formatearLocal(local);
      const inicio = descomponerFecha(fecha_inicio);
      const fin = descomponerFecha(fecha_fin);
      const firma = inicio;

      // Nombre limpio para el archivo PDF
      const nombreLimpio = `${apellido}_${nombre}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '_');

      const nombreArchivo = `Contrato_Comodato_${local.replace(/\s+/g, '')}_${nombreLimpio}.pdf`;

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
        .text('CONTRATO DE COMODATO', { align: 'center', underline: true })
        .moveDown(1.2);

      doc.fontSize(12);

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
      doc.moveDown(0.7);

      // --- CLÁUSULA PRIMERA ---
      escribirParrafo(doc, [
        { texto: 'PRIMERA', negrita: true, subrayado: true },
        { texto: ': ' },
        { texto: `El Comodante entrega ${entregaA}, un inmueble en la calle ` },
        { texto: direccionLocal, negrita: true },
        { texto: ', ' },
        { texto: localFormateado, negrita: true },
        { texto: ', de la Ciudad de Neuquén, nomenclatura catastral ' },
        { texto: NOMENCLATURA_CATASTRAL, negrita: true },
        { texto: ' con facultad de usarla.' }
      ]);
      doc.moveDown(0.7);

      // --- CLÁUSULA SEGUNDA ---
      escribirParrafo(doc, [
        { texto: 'SEGUNDA', negrita: true, subrayado: true },
        { texto: ': ' },
        {
          texto:
            plantilla.segunda
        }
      ]);
      doc.moveDown(0.7);

      // --- CLÁUSULA TERCERA ---
      escribirParrafo(doc, [
        { texto: 'TERCERA', negrita: true, subrayado: true },
        { texto: ': ' },
        {
          texto:
            plantilla.tercera
        }
      ]);
      doc.moveDown(0.7);

      // --- CLÁUSULA CUARTA ---
      escribirParrafo(doc, [
        { texto: 'CUARTA', negrita: true, subrayado: true },
        { texto: ': ' },
        {
          texto:
            'Será obligación del Comodatario restituir la cosa comodatada en el mismo perfecto estado en que se entrega la unidad, ' +
            'pintada, conforme las normas del Código Civil, caso contrario deberá responder por los daños y perjuicios.'
        }
      ]);
      doc.moveDown(0.7);

      // --- CLÁUSULA QUINTA ---
      escribirParrafo(doc, [
        { texto: 'QUINTA', negrita: true, subrayado: true },
        { texto: ': ' },
        {
          texto:
            'El Comodatario se obliga al pago de los servicios tales como suministro de Electricidad (Calf).'
        }
      ]);
      doc.moveDown(0.7);

      // --- CLÁUSULA SEXTA ---
      escribirParrafo(doc, [
        { texto: 'SEXTA', negrita: true, subrayado: true },
        { texto: ': ' },
        { texto: 'El plazo de este Comodato será de ' },
        { texto: plazo_meses, negrita: true },
        { texto: ', desde ' },
        { texto: `${inicio.dia} de ${inicio.mes} del ${inicio.anio}`, negrita: true },
        { texto: ', venciendo en consecuencia el ' },
        { texto: `${fin.dia} de ${fin.mes} de ${fin.anio}`, negrita: true },
        { texto: '.' }
      ]);
      doc.moveDown(0.7);

      // --- CLÁUSULA SÉPTIMA ---
      escribirParrafo(doc, [
        { texto: 'SÉPTIMA', negrita: true, subrayado: true },
        { texto: ': ' },
        { texto: 'Las partes constituyen domicilios especiales para todo trámite judicial o extrajudicial en: ' },
        { texto: `EL COMODANTE ${COMODANTE.nombre}`, negrita: true },
        { texto: ', DNI: ' },
        { texto: COMODANTE.dni, negrita: true },
        { texto: ', en ' },
        { texto: COMODANTE.domicilio, negrita: true },
        { texto: '. -Y ' },
        { texto: `${rolComodatario}, ${nombreComodatario}`, negrita: true },
        { texto: ', CUIT: ' },
        { texto: cuit, negrita: true },
        { texto: ', con domicilio en la calle ' },
        { texto: direccionComodatario, negrita: true },
        { texto: '.' }
      ]);
      doc.moveDown(0.7);

      // --- CLÁUSULA OCTAVA ---
      escribirParrafo(doc, [
        { texto: 'OCTAVA', negrita: true, subrayado: true },
        { texto: ': ' },
        {
          texto:
            'Para la sustanciación de cualquier cuestión judicial, las partes se someterán a los Tribunales Ordinarios ' +
            'de la ciudad de Neuquén con exclusión de cualquier otra competencia. De conformidad con las ocho cláusulas ' +
            'del presente, se firman dos ejemplares iguales de un mismo tenor y a un solo efecto, en la localidad de Neuquén a los '
        },
        { texto: firma.dia, negrita: true },
        { texto: ' días del mes de ' },
        { texto: firma.mes, negrita: true },
        { texto: ' del año ' },
        { texto: firma.anio, negrita: true },
        { texto: '.' }
      ]);

      // --- ESPACIO DE FIRMAS ---
      doc.moveDown(3.5);
      const yFirmas = doc.y;
      const anchoCol = 215;

      doc.font('Times-Roman').fontSize(10.5);
      doc.text('______________________________', 60, yFirmas, { width: anchoCol, align: 'center' });
      doc.text('______________________________', 320, yFirmas, { width: anchoCol, align: 'center' });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

const crearPdfComodato = (datos) => generarPdfComodato(datos, 'comercial');
const crearPdfComodatoResidencial = (datos) => generarPdfComodato(datos, 'residencial');

// Guarda el comodato en la base de datos (tabla "comodatos") junto con su PDF.
// "datos" es lo mismo que se usó para el PDF, más "tipo": 'comercial' o 'residencial'.
async function guardarComodato(datos, pdfBuffer, nombreArchivo) {
  const ruta = await subirPdf('comodatos', nombreArchivo, pdfBuffer);

  const { data, error } = await getSupabase()
    .from('comodatos')
    .insert({
      local: datos.local,
      tipo: datos.tipo || 'comercial',
      nombre: datos.nombre,
      apellido: datos.apellido,
      cuit: datos.cuit,
      genero: datos.genero,
      ciudad_comodatario: datos.ciudad_comodatario,
      calle_comodatario: datos.calle_comodatario,
      numero_comodatario: datos.numero_comodatario,
      calle_inmueble: datos.calle_inmueble,
      numero_inmueble: datos.numero_inmueble,
      fecha_inicio: datos.fecha_inicio,
      fecha_fin: datos.fecha_fin,
      plazo_meses: datos.plazo_meses,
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
  crearPdfComodato,
  crearPdfComodatoResidencial,
  guardarComodato
};