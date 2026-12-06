const nodemailer = require('nodemailer');
const { getSupabase } = require('./supabaseClient');

const DESTINO_POR_DEFECTO = 'kameldayoub91@gmail.com';

async function guardarContacto(d) {
  const { data, error } = await getSupabase()
    .from('contactos')
    .insert({
      local: d.local,
      mascota: d.mascota,
      convivencia: d.convivencia,
      nombre: d.nombre,
      apellido: d.apellido,
      dni: d.dni,
      cuil: d.cuil,
      contacto: d.contacto,
      mensaje: d.mensaje || null
    })
    .select('id')
    .single();
  if (error) throw error;
  return data;
}

async function marcarEmailEnviado(id) {
  await getSupabase().from('contactos').update({ email_enviado: true }).eq('id', id);
}

function armarTexto(d) {
  return [
    `Consulta de alquiler: ${d.local}`,
    '',
    `Nombre y apellido: ${d.nombre} ${d.apellido}`,
    `DNI: ${d.dni}`,
    `CUIL: ${d.cuil}`,
    `Contacto: ${d.contacto}`,
    `¿Va a tener mascota?: ${d.mascota ? 'Sí' : 'No'}`,
    `Va a vivir: ${d.convivencia === 'solo' ? 'Solo' : 'En compañía'}`,
    '',
    'Mensaje:',
    d.mensaje || '(sin mensaje)'
  ].join('\n');
}

async function enviarCorreo(d) {
  const { GMAIL_USER, GMAIL_APP_PASSWORD, CONTACTO_DESTINO } = process.env;
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
    throw new Error('Faltan las variables GMAIL_USER o GMAIL_APP_PASSWORD.');
  }

  const transporte = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD }
  });

  const esEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.contacto);

  await transporte.sendMail({
    from: `"Dayoub Locales" <${GMAIL_USER}>`,
    to: CONTACTO_DESTINO || DESTINO_POR_DEFECTO,
    ...(esEmail ? { replyTo: d.contacto } : {}),
    subject: `Alquiler de ${d.local}`,
    text: armarTexto(d)
  });
}

module.exports = { guardarContacto, marcarEmailEnviado, enviarCorreo, armarTexto };
