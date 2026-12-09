const { getSupabase } = require('./supabaseClient');
const { linkFirmado } = require('./pdfStorage');

function hoyArgentina() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });
}

function soloDigitos(valor) {
  return String(valor || '').replace(/\D/g, '');
}

// Agrega un link temporal al PDF y saca la ruta interna
async function conLink(fila) {
  const { pdf_path: ruta, ...resto } = fila;
  return { ...resto, pdf_url: await linkFirmado(ruta) };
}

// Busca el comodato vigente y el desalojo asociado de una unidad
async function buscarPorLocal(local) {
  const supabase = getSupabase();

  const [{ data: comodatos, error }, { data: desalojos, error: errorDesalojo }] = await Promise.all([
    supabase
      .from('comodatos')
      .select('*')
      .eq('local', local)
      .gte('fecha_fin', hoyArgentina())
      .order('fecha_inicio', { ascending: false })
      .limit(1),
    supabase
      .from('desalojos')
      .select('*')
      .eq('local', local)
      .order('created_at', { ascending: false })
      .limit(5)
  ]);

  if (error) throw error;
  if (errorDesalojo) throw errorDesalojo;

  if (!comodatos.length) {
    return {
      local,
      estado: 'libre',
      comodato: null,
      desalojo: desalojos.length ? await conLink(desalojos[0]) : null
    };
  }

  const comodato = comodatos[0];
  const cuitComodato = soloDigitos(comodato.cuit);
  const desalojoCoincidente =
    desalojos.find((d) => soloDigitos(d.cuit) === cuitComodato) || desalojos[0] || null;

  return {
    local,
    estado: 'ocupado',
    comodato: await conLink(comodato),
    desalojo: desalojoCoincidente ? await conLink(desalojoCoincidente) : null
  };
}

module.exports = { buscarPorLocal };