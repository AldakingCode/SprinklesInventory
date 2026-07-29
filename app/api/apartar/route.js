export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// Endpoint público para apartar. Usa el cliente de servidor para llamar
// la función transaccional; así el navegador nunca escribe directo en la BD.
export async function POST(req) {
  try {
    const { color_id, cantidad, personalizado, cliente } = await req.json();

    if (!color_id || !Number.isInteger(cantidad) || cantidad < 1) {
      return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin.rpc('apartar_lapicera', {
      p_color_id: color_id,
      p_cantidad: cantidad,
      p_personalizado: personalizado ?? null,
      p_cliente: cliente ?? null,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, id: data });
  } catch {
    return NextResponse.json({ error: 'Error del servidor' }, { status: 500 });
  }
}
