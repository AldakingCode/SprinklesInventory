'use client';

import { createClient } from '@supabase/supabase-js';

// Cliente para el navegador. Usa el ANON KEY (público, seguro de exponer).
// Solo puede LEER las tablas gracias a las políticas RLS de la migración.
let _cliente = null;

function obtener() {
  if (!_cliente) {
    _cliente = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }
  return _cliente;
}

export const supabase = new Proxy({}, {
  get(_t, prop) {
    const c = obtener();
    const val = c[prop];
    return typeof val === 'function' ? val.bind(c) : val;
  },
});
