export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { esAdmin } from '@/lib/auth';

// Acción sobre un apartado: confirmar venta o cancelar
export async function POST(req) {
  if (!(await esAdmin())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  const { id, accion } = await req.json();
  if (!id || !['vender', 'cancelar'].includes(accion)) {
    return NextResponse.json({ error: 'Acción inválida' }, { status: 400 });
  }

  const fn = accion === 'vender' ? 'confirmar_venta' : 'cancelar_apartado';
  const { error } = await supabaseAdmin.rpc(fn, { p_apartado_id: id });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
