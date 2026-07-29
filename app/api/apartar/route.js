export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// Endpoint público para apartar un producto. Llama la función
// transaccional con la service key, así el navegador nunca escribe directo.
export async function POST(req) {
  try {
    const { producto_id, cantidad, personalizado, cliente, fecha_entrega } = await req.json();

    if (!producto_id || !Number.isInteger(cantidad) || cantidad < 1) {
      return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
    }
    if (!fecha_entrega) {
      return NextResponse.json({ error: 'La fecha de entrega es obligatoria' }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin.rpc('apartar_producto', {
      p_producto_id: producto_id,
      p_cantidad: cantidad,
      p_personalizado: personalizado ?? null,
      p_cliente: cliente ?? null,
      p_fecha_entrega: fecha_entrega,
    });

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, id: data });
  } catch {
    return NextResponse.json({ error: 'Error del servidor' }, { status: 500 });
  }
}
