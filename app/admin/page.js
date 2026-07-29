'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';

export default function Admin() {
  const [colores, setColores] = useState([]);
  const [apartados, setApartados] = useState([]);
  const [aviso, setAviso] = useState('');
  const [error, setError] = useState('');
  const [nuevo, setNuevo] = useState({ nombre: '', hex: '#2563eb', cantidad_total: 0 });

  const cargar = useCallback(async () => {
    const [c, a] = await Promise.all([
      supabase.from('colores').select('*').order('orden'),
      supabase.from('apartados').select('*, colores(nombre, hex)')
        .order('created_at', { ascending: false }),
    ]);
    setColores(c.data || []);
    setApartados(a.data || []);
  }, []);

  useEffect(() => {
    cargar();
    const canal = supabase
      .channel('admin-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'colores' }, cargar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'apartados' }, cargar)
      .subscribe();
    return () => { supabase.removeChannel(canal); };
  }, [cargar]);

  function flash(msg, esError = false) {
    if (esError) { setError(msg); setTimeout(() => setError(''), 4000); }
    else { setAviso(msg); setTimeout(() => setAviso(''), 3500); }
  }

  async function llamar(url, metodo, body) {
    const res = await fetch(url, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error');
    return data;
  }

  async function crearColor() {
    try {
      if (!nuevo.nombre.trim()) return flash('Ponle nombre al color', true);
      await llamar('/api/admin/colores', 'POST', {
        ...nuevo,
        cantidad_total: Number(nuevo.cantidad_total),
        orden: colores.length + 1,
      });
      setNuevo({ nombre: '', hex: '#2563eb', cantidad_total: 0 });
      flash('Color agregado');
    } catch (e) { flash(e.message, true); }
  }

  async function ajustarStock(color, delta) {
    try {
      const nuevoTotal = Math.max(
        color.cantidad_apartada + color.cantidad_vendida,
        color.cantidad_total + delta
      );
      await llamar('/api/admin/colores', 'PATCH', { id: color.id, cantidad_total: nuevoTotal });
    } catch (e) { flash(e.message, true); }
  }

  async function toggleActivo(color) {
    try {
      await llamar('/api/admin/colores', 'PATCH', { id: color.id, activo: !color.activo });
    } catch (e) { flash(e.message, true); }
  }

  async function accionApartado(id, accion) {
    try {
      await llamar('/api/admin/apartados', 'POST', { id, accion });
      flash(accion === 'vender' ? 'Venta confirmada' : 'Apartado cancelado');
    } catch (e) { flash(e.message, true); }
  }

  async function salir() {
    await fetch('/api/admin/logout', { method: 'POST' });
    window.location.href = '/';
  }

  const pendientes = apartados.filter((a) => a.estado === 'apartado');
  const historial = apartados.filter((a) => a.estado !== 'apartado');

  const chip = { padding: '3px 9px', borderRadius: 20, fontSize: '0.74rem', fontWeight: 600 };
  const btn = (bg, fg) => ({
    padding: '7px 12px', borderRadius: 8, border: 'none',
    background: bg, color: fg, fontWeight: 600, fontSize: '0.82rem',
  });

  return (
    <main style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 20px 80px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Administración</div>
          <h1 className="display" style={{ fontSize: '2.4rem' }}>Panel de control</h1>
        </div>
        <button onClick={salir} style={btn('transparent', 'var(--tinta)')}>Salir</button>
      </div>

      {aviso && <Banner color="var(--exito)" bg="#e3f0e7" text={aviso} />}
      {error && <Banner color="var(--alerta)" bg="#f6e4e4" text={error} />}

      {/* Apartados pendientes */}
      <section style={{ marginBottom: 44 }}>
        <h2 className="display" style={{ fontSize: '1.4rem', marginBottom: 16 }}>
          Apartados pendientes ({pendientes.length})
        </h2>
        {pendientes.length === 0 ? (
          <Vacio texto="No hay apartados pendientes." />
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {pendientes.map((a) => (
              <div key={a.id} style={fila}>
                <span style={{ width: 22, height: 22, borderRadius: 6, background: a.colores?.hex, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 160 }}>
                  <strong>{a.cantidad}× {a.colores?.nombre}</strong>
                  <div style={{ fontSize: '0.84rem', color: 'var(--tinta-suave)' }}>
                    {a.personalizado ? `Grabado: "${a.personalizado}"` : 'Sin personalizar'}
                    {a.cliente ? ` · Para ${a.cliente}` : ''}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => accionApartado(a.id, 'vender')} style={btn('var(--exito)', '#fff')}>Vender</button>
                  <button onClick={() => accionApartado(a.id, 'cancelar')} style={btn('transparent', 'var(--alerta)')}>Cancelar</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Gestión de colores */}
      <section style={{ marginBottom: 44 }}>
        <h2 className="display" style={{ fontSize: '1.4rem', marginBottom: 16 }}>Inventario por color</h2>

        {/* Alta de color */}
        <div style={{ ...fila, marginBottom: 16, flexWrap: 'wrap' }}>
          <input type="color" value={nuevo.hex}
            onChange={(e) => setNuevo({ ...nuevo, hex: e.target.value })}
            style={{ width: 44, height: 40, border: '1px solid var(--linea)', borderRadius: 8, background: 'none' }} />
          <input placeholder="Nombre del color" value={nuevo.nombre}
            onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })}
            style={{ ...inp, flex: 1, minWidth: 140 }} />
          <input type="number" min={0} placeholder="Cantidad" value={nuevo.cantidad_total}
            onChange={(e) => setNuevo({ ...nuevo, cantidad_total: e.target.value })}
            style={{ ...inp, width: 100 }} />
          <button onClick={crearColor} style={btn('var(--tinta)', 'var(--papel)')}>Agregar color</button>
        </div>

        <div style={{ display: 'grid', gap: 12 }}>
          {colores.map((c) => {
            const disp = c.cantidad_total - c.cantidad_apartada - c.cantidad_vendida;
            return (
              <div key={c.id} style={{ ...fila, opacity: c.activo ? 1 : 0.5 }}>
                <span style={{ width: 22, height: 22, borderRadius: 6, background: c.hex, flexShrink: 0 }} />
                <strong style={{ minWidth: 110 }}>{c.nombre}</strong>
                <span className="mono" style={{ fontSize: '0.84rem', color: 'var(--tinta-suave)' }}>
                  {disp} libres · {c.cantidad_apartada} apartadas · {c.cantidad_vendida} vendidas · {c.cantidad_total} total
                </span>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}>
                  <button onClick={() => ajustarStock(c, -1)} style={btn('var(--papel)', 'var(--tinta)')}>−</button>
                  <button onClick={() => ajustarStock(c, +1)} style={btn('var(--papel)', 'var(--tinta)')}>+</button>
                  <button onClick={() => toggleActivo(c)} style={{ ...chip, background: c.activo ? '#e3f0e7' : 'var(--linea)', color: c.activo ? 'var(--exito)' : 'var(--tinta-suave)', border: 'none' }}>
                    {c.activo ? 'Visible' : 'Oculto'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Historial */}
      <section>
        <h2 className="display" style={{ fontSize: '1.4rem', marginBottom: 16 }}>Historial</h2>
        {historial.length === 0 ? (
          <Vacio texto="Aún no hay ventas ni cancelaciones." />
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {historial.slice(0, 50).map((a) => (
              <div key={a.id} style={{ ...fila, fontSize: '0.88rem' }}>
                <span style={{ width: 16, height: 16, borderRadius: 5, background: a.colores?.hex, flexShrink: 0 }} />
                <span>{a.cantidad}× {a.colores?.nombre}</span>
                {a.personalizado && <span style={{ color: 'var(--tinta-suave)' }}>"{a.personalizado}"</span>}
                <span style={{
                  ...chip, marginLeft: 'auto',
                  background: a.estado === 'vendido' ? '#e3f0e7' : 'var(--linea)',
                  color: a.estado === 'vendido' ? 'var(--exito)' : 'var(--tinta-suave)',
                }}>{a.estado}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

const fila = {
  display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
  background: 'var(--papel-alt)', border: '1px solid var(--linea)', borderRadius: 11,
};
const inp = {
  padding: '9px 11px', borderRadius: 8, border: '1px solid var(--linea)',
  background: 'var(--papel)', color: 'var(--tinta)', fontSize: '0.92rem',
};

function Banner({ color, bg, text }) {
  return <div style={{ background: bg, color, padding: '11px 15px', borderRadius: 10, marginBottom: 20, fontWeight: 500 }}>{text}</div>;
}
function Vacio({ texto }) {
  return <div style={{ border: '1px dashed var(--linea)', borderRadius: 12, padding: 28, textAlign: 'center', color: 'var(--tinta-suave)' }}>{texto}</div>;
}
