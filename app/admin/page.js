'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import ProductoForm from '@/components/ProductoForm';
import EditarProductoModal from '@/components/EditarProductoModal';

export default function Admin() {
  const [temporadas, setTemporadas] = useState([]);
  const [productos, setProductos] = useState([]);
  const [apartados, setApartados] = useState([]);
  const [activa, setActiva] = useState(null);
  const [aviso, setAviso] = useState('');
  const [error, setError] = useState('');
  const [nuevaTemp, setNuevaTemp] = useState({ nombre: '', emoji: '' });
  const [editando, setEditando] = useState(null);  // producto en edición

  const cargar = useCallback(async () => {
    const [t, p, a] = await Promise.all([
      supabase.from('temporadas').select('*').order('orden'),
      supabase.from('productos').select('*').order('orden'),
      supabase.from('apartados').select('*, productos(nombre, color, foto_url, precio)')
        .order('created_at', { ascending: false }),
    ]);
    const temps = t.data || [];
    setTemporadas(temps);
    setProductos(p.data || []);
    setApartados(a.data || []);
    setActiva((prev) => prev ?? temps[0]?.id ?? null);
  }, []);

  useEffect(() => {
    cargar();
    const canal = supabase
      .channel('admin-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'temporadas' }, cargar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'productos' }, cargar)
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

  // ---- Temporadas ----
  async function crearTemporada() {
    try {
      if (!nuevaTemp.nombre.trim()) return flash('Ponle nombre a la temporada', true);
      await llamar('/api/admin/temporadas', 'POST', { ...nuevaTemp, orden: temporadas.length + 1 });
      setNuevaTemp({ nombre: '', emoji: '' });
      flash('Temporada creada');
    } catch (e) { flash(e.message, true); }
  }
  async function toggleTemporada(t) {
    try { await llamar('/api/admin/temporadas', 'PATCH', { id: t.id, activa: !t.activa }); }
    catch (e) { flash(e.message, true); }
  }
  async function borrarTemporada(t) {
    if (!confirm(`¿Borrar "${t.nombre}" y todos sus productos?`)) return;
    try {
      await llamar('/api/admin/temporadas', 'DELETE', { id: t.id });
      if (activa === t.id) setActiva(null);
      flash('Temporada eliminada');
    } catch (e) { flash(e.message, true); }
  }

  // ---- Productos ----
  async function ajustarStock(prod, delta) {
    try {
      const min = prod.cantidad_apartada + prod.cantidad_vendida;
      const nuevoTotal = Math.max(min, prod.cantidad_total + delta);
      await llamar('/api/admin/productos', 'PATCH', { id: prod.id, cantidad_total: nuevoTotal });
    } catch (e) { flash(e.message, true); }
  }
  async function toggleProducto(prod) {
    try { await llamar('/api/admin/productos', 'PATCH', { id: prod.id, activo: !prod.activo }); }
    catch (e) { flash(e.message, true); }
  }
  async function editarPrecio(prod) {
    const val = prompt(`Precio de ${prod.nombre}${prod.color ? ' · ' + prod.color : ''}:`, Number(prod.precio || 0));
    if (val === null) return;
    const precio = Number(val);
    if (isNaN(precio) || precio < 0) return flash('Precio inválido', true);
    try { await llamar('/api/admin/productos', 'PATCH', { id: prod.id, precio }); flash('Precio actualizado'); }
    catch (e) { flash(e.message, true); }
  }
  async function borrarProducto(prod) {
    if (!confirm(`¿Borrar "${prod.nombre}"?`)) return;
    try { await llamar('/api/admin/productos', 'DELETE', { id: prod.id }); flash('Producto eliminado'); }
    catch (e) { flash(e.message, true); }
  }

  // ---- Apartados ----
  async function accionApartado(id, accion) {
    try {
      await llamar('/api/admin/apartados', 'POST', { id, accion });
      flash(accion === 'vender' ? 'Pedido entregado' : 'Apartado cancelado');
    } catch (e) { flash(e.message, true); }
  }

  async function salir() {
    await fetch('/api/admin/logout', { method: 'POST' });
    window.location.href = '/';
  }

  const pendientes = apartados
    .filter((a) => a.estado === 'apartado')
    .sort((x, y) => (x.fecha_entrega || '9999').localeCompare(y.fecha_entrega || '9999'));
  const historial = apartados.filter((a) => a.estado !== 'apartado');
  const productosActiva = productos.filter((p) => p.temporada_id === activa);

  // Totales en dinero de la temporada activa
  const idsActiva = new Set(productosActiva.map((p) => p.id));
  const totalVendido = apartados
    .filter((a) => a.estado === 'vendido' && idsActiva.has(a.producto_id))
    .reduce((s, a) => s + a.cantidad * (Number(a.productos?.precio) || 0), 0);
  const totalPendiente = apartados
    .filter((a) => a.estado === 'apartado' && idsActiva.has(a.producto_id))
    .reduce((s, a) => s + a.cantidad * (Number(a.productos?.precio) || 0), 0);

  // Formatea fecha ISO a algo legible, y marca si es urgente (hoy o mañana)
  const hoyISO = new Date().toISOString().slice(0, 10);
  function etiquetaFecha(iso) {
    if (!iso) return { texto: 'Sin fecha', urgente: false };
    const [y, m, d] = iso.split('-');
    const dias = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
    const f = new Date(Number(y), Number(m) - 1, Number(d));
    const texto = `${dias[f.getDay()]} ${d}/${m}`;
    const diff = (f - new Date(hoyISO)) / (1000 * 60 * 60 * 24);
    return { texto, urgente: diff <= 1, vencido: diff < 0 };
  }

  const chip = { padding: '3px 9px', borderRadius: 20, fontSize: '0.74rem', fontWeight: 600, border: 'none' };
  const btn = (bg, fg) => ({ padding: '7px 12px', borderRadius: 8, border: 'none', background: bg, color: fg, fontWeight: 600, fontSize: '0.82rem' });

  return (
    <main style={{ maxWidth: 1120, margin: '0 auto', padding: '40px 20px 80px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Administración</div>
          <h1 className="display" style={{ fontSize: '2.4rem' }}>Panel de control</h1>
        </div>
        <button onClick={salir} style={btn('transparent', 'var(--tinta)')}>Salir</button>
      </div>

      {aviso && <Banner color="var(--exito)" bg="#e3f0e7" text={aviso} />}
      {error && <Banner color="var(--alerta)" bg="#f6e4e4" text={error} />}

      {/* Pendientes */}
      <section style={{ marginBottom: 44 }}>
        <h2 className="display" style={{ fontSize: '1.4rem', marginBottom: 16 }}>
          Apartados pendientes ({pendientes.length})
        </h2>
        {pendientes.length === 0 ? <Vacio texto="No hay apartados pendientes." /> : (
          <div style={{ display: 'grid', gap: 12 }}>
            {pendientes.map((a) => (
              <div key={a.id} style={fila}>
                <Miniatura url={a.productos?.foto_url} />
                <div style={{ flex: 1, minWidth: 160 }}>
                  <strong>{a.cantidad}× {a.productos?.nombre}{a.productos?.color ? ` · ${a.productos.color}` : ''}</strong>
                  <div style={{ fontSize: '0.84rem', color: 'var(--tinta-suave)' }}>
                    {a.personalizado ? `Grabado: "${a.personalizado}"` : 'Sin personalizar'}
                    {a.cliente ? ` · Para ${a.cliente}` : ''}
                  </div>
                </div>
                {(() => {
                  const ef = etiquetaFecha(a.fecha_entrega);
                  return (
                    <span style={{
                      ...chip,
                      background: ef.vencido ? '#f6e4e4' : ef.urgente ? '#fbeee0' : 'var(--papel)',
                      color: ef.vencido ? 'var(--alerta)' : ef.urgente ? '#a5631b' : 'var(--tinta-suave)',
                      border: '1px solid var(--linea)',
                    }}>
                      📅 {ef.texto}
                    </span>
                  );
                })()}
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => accionApartado(a.id, 'vender')} style={btn('var(--exito)', '#fff')}>Entregado</button>
                  <button onClick={() => accionApartado(a.id, 'cancelar')} style={btn('transparent', 'var(--alerta)')}>Cancelar</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Temporadas */}
      <section style={{ marginBottom: 32 }}>
        <h2 className="display" style={{ fontSize: '1.4rem', marginBottom: 16 }}>Temporadas</h2>
        <div style={{ ...fila, marginBottom: 16, flexWrap: 'wrap' }}>
          <input placeholder="Emoji" value={nuevaTemp.emoji} maxLength={2}
            onChange={(e) => setNuevaTemp({ ...nuevaTemp, emoji: e.target.value })}
            style={{ ...inp, width: 70, textAlign: 'center' }} />
          <input placeholder="Nombre (ej. Navidad)" value={nuevaTemp.nombre}
            onChange={(e) => setNuevaTemp({ ...nuevaTemp, nombre: e.target.value })}
            style={{ ...inp, flex: 1, minWidth: 140 }} />
          <button onClick={crearTemporada} style={btn('var(--tinta)', 'var(--papel)')}>Crear temporada</button>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {temporadas.map((t) => {
            const sel = t.id === activa;
            return (
              <div key={t.id} style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px 6px 14px',
                borderRadius: 24, border: `1px solid ${sel ? 'var(--tinta)' : 'var(--linea)'}`,
                background: sel ? 'var(--papel-alt)' : 'transparent',
              }}>
                <button onClick={() => setActiva(t.id)} style={{
                  background: 'none', border: 'none', fontWeight: 600, color: 'var(--tinta)',
                  opacity: t.activa ? 1 : 0.5,
                }}>
                  {t.emoji ? `${t.emoji} ` : ''}{t.nombre}
                </button>
                <button onClick={() => toggleTemporada(t)} title={t.activa ? 'Ocultar de la pública' : 'Mostrar en la pública'}
                  style={{ ...chip, background: t.activa ? '#e3f0e7' : 'var(--linea)', color: t.activa ? 'var(--exito)' : 'var(--tinta-suave)' }}>
                  {t.activa ? 'Visible' : 'Oculta'}
                </button>
                <button onClick={() => borrarTemporada(t)} style={{ background: 'none', border: 'none', color: 'var(--alerta)', fontWeight: 700, cursor: 'pointer' }}>×</button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Productos de la temporada activa */}
      {activa && (
        <section style={{ marginBottom: 44 }}>
          <h2 className="display" style={{ fontSize: '1.2rem', marginBottom: 16 }}>
            Productos de {temporadas.find((t) => t.id === activa)?.nombre}
          </h2>

          {/* Totales en dinero de la temporada */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 160, padding: '14px 16px', background: 'var(--papel-alt)', border: '1px solid var(--linea)', borderRadius: 12 }}>
              <div className="eyebrow">Entregado</div>
              <div className="mono" style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--exito)' }}>${totalVendido.toFixed(2)}</div>
            </div>
            <div style={{ flex: 1, minWidth: 160, padding: '14px 16px', background: 'var(--papel-alt)', border: '1px solid var(--linea)', borderRadius: 12 }}>
              <div className="eyebrow">Apartado pendiente</div>
              <div className="mono" style={{ fontSize: '1.5rem', fontWeight: 600 }}>${totalPendiente.toFixed(2)}</div>
            </div>
          </div>

          <ProductoForm temporadaId={activa} onCreado={() => flash('Producto agregado')} onError={(m) => flash(m, true)} />

          <div style={{ display: 'grid', gap: 12 }}>
            {productosActiva.length === 0 ? (
              <Vacio texto="Aún no hay productos en esta temporada. Agrega uno arriba." />
            ) : productosActiva.map((p) => {
              const disp = p.cantidad_total - p.cantidad_apartada - p.cantidad_vendida;
              return (
                <div key={p.id} style={{ ...fila, opacity: p.activo ? 1 : 0.5 }}>
                  <Miniatura url={p.foto_url} />
                  <div style={{ minWidth: 140 }}>
                    <strong>{p.nombre}{p.color ? ` · ${p.color}` : ''}</strong>
                    {p.descripcion && <div style={{ fontSize: '0.8rem', color: 'var(--tinta-suave)' }}>{p.descripcion}</div>}
                  </div>
                  <span className="mono" style={{ fontSize: '0.82rem', color: 'var(--tinta-suave)' }}>
                    {disp} libres · {p.cantidad_apartada} apart. · {p.cantidad_vendida} vend. · {p.cantidad_total} total
                  </span>
                  <button onClick={() => editarPrecio(p)} title="Editar precio"
                    className="mono" style={{
                      background: 'var(--papel)', border: '1px solid var(--linea)', borderRadius: 8,
                      padding: '5px 10px', fontWeight: 600, cursor: 'pointer', color: 'var(--tinta)',
                    }}>
                    ${Number(p.precio || 0).toFixed(2)}
                  </button>
                  <div style={{ marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}>
                    <button onClick={() => ajustarStock(p, -1)} style={btn('var(--papel)', 'var(--tinta)')}>−</button>
                    <button onClick={() => ajustarStock(p, +1)} style={btn('var(--papel)', 'var(--tinta)')}>+</button>
                    <button onClick={() => setEditando(p)} title="Editar producto" style={{
                      background: 'var(--papel)', border: '1px solid var(--linea)', borderRadius: 8,
                      padding: '6px 11px', fontWeight: 600, cursor: 'pointer', color: 'var(--tinta)', fontSize: '0.82rem',
                    }}>✏️ Editar</button>
                    <button onClick={() => toggleProducto(p)} style={{ ...chip, background: p.activo ? '#e3f0e7' : 'var(--linea)', color: p.activo ? 'var(--exito)' : 'var(--tinta-suave)' }}>
                      {p.activo ? 'Visible' : 'Oculto'}
                    </button>
                    <button onClick={() => borrarProducto(p)} style={{ background: 'none', border: 'none', color: 'var(--alerta)', fontWeight: 700, cursor: 'pointer', fontSize: '1.1rem' }}>×</button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Historial */}
      <section>
        <h2 className="display" style={{ fontSize: '1.4rem', marginBottom: 16 }}>Historial</h2>
        {historial.length === 0 ? <Vacio texto="Aún no hay ventas ni cancelaciones." /> : (
          <div style={{ display: 'grid', gap: 10 }}>
            {historial.slice(0, 50).map((a) => (
              <div key={a.id} style={{ ...fila, fontSize: '0.88rem' }}>
                <Miniatura url={a.productos?.foto_url} chico />
                <span>{a.cantidad}× {a.productos?.nombre}{a.productos?.color ? ` · ${a.productos.color}` : ''}</span>
                {a.personalizado && <span style={{ color: 'var(--tinta-suave)' }}>"{a.personalizado}"</span>}
                <span style={{ ...chip, marginLeft: 'auto', background: a.estado === 'vendido' ? '#e3f0e7' : 'var(--linea)', color: a.estado === 'vendido' ? 'var(--exito)' : 'var(--tinta-suave)' }}>{a.estado === 'vendido' ? 'entregado' : a.estado}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {editando && (
        <EditarProductoModal
          producto={editando}
          onCerrar={() => setEditando(null)}
          onGuardado={() => { setEditando(null); flash('Producto actualizado'); }}
          onError={(m) => flash(m, true)}
        />
      )}
    </main>
  );
}

const fila = {
  display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
  background: 'var(--papel-alt)', border: '1px solid var(--linea)', borderRadius: 11,
  flexWrap: 'wrap',
};
const inp = {
  padding: '9px 11px', borderRadius: 8, border: '1px solid var(--linea)',
  background: 'var(--papel)', color: 'var(--tinta)', fontSize: '0.92rem',
};

function Miniatura({ url, chico }) {
  const s = chico ? 26 : 42;
  if (!url) return <span style={{ width: s, height: s, borderRadius: 7, background: 'var(--papel)', border: '1px solid var(--linea)', flexShrink: 0 }} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" style={{ width: s, height: s, borderRadius: 7, objectFit: 'cover', border: '1px solid var(--linea)', flexShrink: 0 }} />;
}
function Banner({ color, bg, text }) {
  return <div style={{ background: bg, color, padding: '11px 15px', borderRadius: 10, marginBottom: 20, fontWeight: 500 }}>{text}</div>;
}
function Vacio({ texto }) {
  return <div style={{ border: '1px dashed var(--linea)', borderRadius: 12, padding: 28, textAlign: 'center', color: 'var(--tinta-suave)' }}>{texto}</div>;
}
