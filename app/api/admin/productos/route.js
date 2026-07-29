export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { esAdmin } from '@/lib/auth';

// Crear producto
export async function POST(req) {
  if (!(await esAdmin())) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const b = await req.json();
  if (!b.temporada_id) return NextResponse.json({ error: 'Falta la temporada' }, { status: 400 });
  if (!b.nombre?.trim()) return NextResponse.json({ error: 'El nombre es obligatorio' }, { status: 400 });

  const { error } = await supabaseAdmin.from('productos').insert({
    temporada_id: b.temporada_id,
    nombre: b.nombre.trim(),
    color: b.color?.trim() || null,
    descripcion: b.descripcion?.trim() || null,
    foto_url: b.foto_url || null,
    cantidad_total: Number(b.cantidad_total) || 0,
    precio: Number(b.precio) || 0,
    orden: Number(b.orden) || 0,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

// Actualizar producto
export async function PATCH(req) {
  if (!(await esAdmin())) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { id, ...campos } = await req.json();
  if (!id) return NextResponse.json({ error: 'Falta el id' }, { status: 400 });

  const permitidos = ['nombre', 'color', 'descripcion', 'foto_url', 'cantidad_total', 'precio', 'activo', 'orden'];
  const update = {};
  for (const k of permitidos) if (k in campos) update[k] = campos[k];

  const { error } = await supabaseAdmin.from('productos').update(update).eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

// Eliminar producto
export async function DELETE(req) {
  if (!(await esAdmin())) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { id } = await req.json();
  if (!id) return NextResponse.json({ error: 'Falta el id' }, { status: 400 });

  const { error } = await supabaseAdmin.from('productos').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
