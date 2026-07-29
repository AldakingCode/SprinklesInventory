export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { esAdmin } from '@/lib/auth';

// Crear un color nuevo
export async function POST(req) {
  if (!(await esAdmin())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  const { nombre, hex, cantidad_total, orden } = await req.json();
  if (!nombre?.trim()) {
    return NextResponse.json({ error: 'El nombre es obligatorio' }, { status: 400 });
  }
  const { error } = await supabaseAdmin.from('colores').insert({
    nombre: nombre.trim(),
    hex: hex || '#888888',
    cantidad_total: Number(cantidad_total) || 0,
    orden: Number(orden) || 0,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

// Actualizar un color (stock, nombre, hex, activo)
export async function PATCH(req) {
  if (!(await esAdmin())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  const { id, ...campos } = await req.json();
  if (!id) return NextResponse.json({ error: 'Falta el id' }, { status: 400 });

  const permitidos = ['nombre', 'hex', 'cantidad_total', 'activo', 'orden'];
  const update = {};
  for (const k of permitidos) if (k in campos) update[k] = campos[k];

  const { error } = await supabaseAdmin.from('colores').update(update).eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
