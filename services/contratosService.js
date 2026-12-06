const { getSupabase } = require('./supabaseClient');
const { linkFirmado } = require('./pdfStorage');

function hoyArgentina() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });
}

// Agrega un link temporal al PDF y saca la ruta interna
async function conLink(fila) {
  const { pdf_path: ruta, ...resto } = fila;
  return { ...resto, pdf_url: await linkFirmado(ruta) };
}

// Un local está OCUPADO si tiene un comodato cuya fecha de fin todavía no pasó.
async function buscarPorLocal(local) {
  const supabase = getSupabase();

  const { data: comodatos, error } = await supabase
    .from('comodatos')
    .select('*')
    .eq('local', local)
    .gte('fecha_fin', hoyArgentina())
    .order('fecha_inicio', { ascending: false })
    .limit(1);
  if (error) throw error;

  if (!comodatos.length) return { local, estado: 'libre' };

  const comodato = comodatos[0];
  const { data: desalojos, error: errorDesalojo } = await supabase
    .from('desalojos')
    .select('*')
    .eq('local', local)
    .eq('cuit', comodato.cuit)
    .order('created_at', { ascending: false })
    .limit(1);
  if (errorDesalojo) throw errorDesalojo;

  return {
    local,
    estado: 'ocupado',
    comodato: await conLink(comodato),
    desalojo: desalojos.length ? await conLink(desalojos[0]) : null
  };
}

module.exports = { buscarPorLocal };
