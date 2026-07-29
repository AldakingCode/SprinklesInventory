import crypto from 'crypto';
import { cookies } from 'next/headers';

// Autenticación mínima para una sola administradora (tu esposa).
// No usamos Supabase Auth porque solo hay un usuario admin: basta una
// contraseña en variable de entorno + una cookie firmada (HMAC).

const COOKIE = 'admin_session';

function firmar(valor) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  return crypto.createHmac('sha256', secret).update(valor).digest('hex');
}

// Genera el valor de cookie: timestamp + firma
export function crearToken() {
  const emitido = String(Date.now());
  return `${emitido}.${firmar(emitido)}`;
}

// Valida la cookie: firma correcta y no más vieja de 30 días
export function tokenValido(token) {
  if (!token || !token.includes('.')) return false;
  const [emitido, firma] = token.split('.');
  if (firmar(emitido) !== firma) return false;
  const treintaDias = 30 * 24 * 60 * 60 * 1000;
  return Date.now() - Number(emitido) < treintaDias;
}

// ¿La petición actual viene de una admin autenticada?
export async function esAdmin() {
  const store = await cookies();
  return tokenValido(store.get(COOKIE)?.value);
}

export const COOKIE_NAME = COOKIE;
