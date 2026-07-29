export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { enviarTelegram } from '@/lib/telegram';

// Se ejecuta a diario (configurado en vercel.json). Busca los apartados
// pendientes con entrega en los próximos 3 días y manda un resumen a
// Telegram. Vercel protege la ruta con el header de autorización del cron.
export async function GET(req) {
  // Verificación: solo el cron de Vercel (o alguien con el secreto) puede llamar
  const auth = req.headers.get('authorization');
  if (process.env.CRON_SECRET && auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  // Rango de fechas: hoy hasta hoy + 3 días
  const hoy = new Date();
  const hoyStr = hoy.toISOString().slice(0, 10);
  const limite = new Date(hoy);
  limite.setDate(limite.getDate() + 3);
  const limiteStr = limite.toISOString().slice(0, 10);

  const { data, error } = await supabaseAdmin
    .from('apartados')
    .select('cantidad, personalizado, cliente, fecha_entrega, productos(nombre, color)')
    .eq('estado', 'apartado')
    .gte('fecha_entrega', hoyStr)
    .lte('fecha_entrega', limiteStr)
    .order('fecha_entrega', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let mensaje;
  if (!data || data.length === 0) {
    mensaje = '📦 <b>Pedidos próximos (3 días)</b>\n\nNo hay pedidos con entrega en los próximos 3 días.';
  } else {
    // Agrupar por fecha
    const porFecha = {};
    for (const a of data) {
      (porFecha[a.fecha_entrega] ||= []).push(a);
    }

    const bloques = Object.keys(porFecha).sort().map((fecha) => {
      const items = porFecha[fecha].map((a) => {
        const prod = `${a.productos?.nombre || 'Producto'}${a.productos?.color ? ' · ' + a.productos.color : ''}`;
        const extra = [
          a.personalizado ? `grabado: "${a.personalizado}"` : null,
          a.cliente ? `para ${a.cliente}` : null,
        ].filter(Boolean).join(', ');
        return `  • ${a.cantidad}× ${prod}${extra ? ` (${extra})` : ''}`;
      }).join('\n');
      return `<b>${formatearFecha(fecha)}</b>\n${items}`;
    });

    mensaje = `📦 <b>Pedidos próximos (3 días)</b>\n\n${bloques.join('\n\n')}`;
  }

  try {
    await enviarTelegram(mensaje);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, enviados: data?.length || 0 });
}

function formatearFecha(iso) {
  const [y, m, d] = iso.split('-');
  const dias = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const fecha = new Date(Number(y), Number(m) - 1, Number(d));
  return `${dias[fecha.getDay()]} ${d}/${m}`;
}
