import { createClient } from '@supabase/supabase-js';

// Cliente SOLO para el servidor (API routes). Usa la SERVICE ROLE KEY,
// que ignora RLS. Nunca se importa en componentes de cliente ni se
// expone al navegador.
//
// Inicialización perezosa: el cliente se crea en la primera llamada, no
// al importar el módulo. Así el build de Next no falla si las variables
// de entorno aún no están presentes en tiempo de compilación.
let _cliente = null;

function obtener() {
  if (!_cliente) {
    _cliente = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false } }
    );
  }
  return _cliente;
}

export const supabaseAdmin = new Proxy({}, {
  get(_t, prop) {
    const c = obtener();
    const val = c[prop];
    return typeof val === 'function' ? val.bind(c) : val;
  },
});
