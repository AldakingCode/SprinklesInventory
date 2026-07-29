export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { esAdmin } from '@/lib/auth';

// Crear temporada
export async function POST(req) {
  if (!(await esAdmin())) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { nombre, emoji, orden } = await req.json();
  if (!nombre?.trim()) return NextResponse.json({ error: 'El nombre es obligatorio' }, { status: 400 });

  const { error } = await supabaseAdmin.from('temporadas').insert({
    nombre: nombre.trim(),
    emoji: emoji?.trim() || null,
    orden: Number(orden) || 0,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

// Actualizar temporada (activar/desactivar, renombrar)
export async function PATCH(req) {
  if (!(await esAdmin())) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { id, ...campos } = await req.json();
  if (!id) return NextResponse.json({ error: 'Falta el id' }, { status: 400 });

  const permitidos = ['nombre', 'emoji', 'activa', 'orden'];
  const update = {};
  for (const k of permitidos) if (k in campos) update[k] = campos[k];

  const { error } = await supabaseAdmin.from('temporadas').update(update).eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

// Eliminar temporada (borra en cascada sus productos)
export async function DELETE(req) {
  if (!(await esAdmin())) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { id } = await req.json();
  if (!id) return NextResponse.json({ error: 'Falta el id' }, { status: 400 });

  const { error } = await supabaseAdmin.from('temporadas').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
