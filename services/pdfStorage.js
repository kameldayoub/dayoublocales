const { getSupabase } = require('./supabaseClient');

const BUCKET = 'contratos';

// Sube el PDF al bucket privado y devuelve su ruta
async function subirPdf(carpeta, nombreArchivo, pdfBuffer) {
  const ruta = `${carpeta}/${Date.now()}_${nombreArchivo}`;
  const { error } = await getSupabase()
    .storage.from(BUCKET)
    .upload(ruta, pdfBuffer, { contentType: 'application/pdf' });
  if (error) throw error;
  return ruta;
}

async function borrarPdf(ruta) {
  await getSupabase().storage.from(BUCKET).remove([ruta]);
}

// Link temporal (10 minutos) para ver el PDF
async function linkFirmado(ruta, segundos = 600) {
  const { data, error } = await getSupabase().storage.from(BUCKET).createSignedUrl(ruta, segundos);
  return error ? null : data.signedUrl;
}

module.exports = { subirPdf, borrarPdf, linkFirmado };
