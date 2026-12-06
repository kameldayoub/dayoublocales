const { createClient } = require('@supabase/supabase-js');

let cliente = null;

// Se crea recién al usarse, así una variable faltante no tira abajo todo el sitio.
function getSupabase() {
  if (!cliente) {
    const { SUPABASE_URL, SUPABASE_SERVICE_KEY } = process.env;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
      throw new Error('Faltan las variables SUPABASE_URL o SUPABASE_SERVICE_KEY.');
    }
    cliente = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
      auth: { persistSession: false }
    });
  }
  return cliente;
}

module.exports = { getSupabase };
