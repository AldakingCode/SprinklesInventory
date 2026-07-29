'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import ProductCard from '@/components/ProductCard';
import ApartarModal from '@/components/ApartarModal';

export default function Publica() {
  const [temporadas, setTemporadas] = useState([]);
  const [productos, setProductos] = useState([]);
  const [activa, setActiva] = useState(null);   // id de temporada seleccionada
  const [cargando, setCargando] = useState(true);
  const [seleccion, setSeleccion] = useState(null);
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(async () => {
    const [t, p] = await Promise.all([
      supabase.from('temporadas').select('*').eq('activa', true).order('orden'),
      supabase.from('productos').select('*').eq('activo', true).order('orden'),
    ]);
    const temps = t.data || [];
    setTemporadas(temps);
    setProductos(p.data || []);
    setActiva((prev) => prev ?? temps[0]?.id ?? null);
    setCargando(false);
  }, []);

  useEffect(() => {
    cargar();
    const canal = supabase
      .channel('inventario-publico')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'temporadas' }, cargar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'productos' }, cargar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'apartados' }, cargar)
      .subscribe();
    return () => { supabase.removeChannel(canal); };
  }, [cargar]);

  function alConfirmar() {
    setSeleccion(null);
    setAviso('Apartado registrado. Se actualizó el inventario.');
    setTimeout(() => setAviso(''), 4000);
    cargar();
  }

  const productosTemporada = productos.filter((p) => p.temporada_id === activa);

  return (
    <main style={{ maxWidth: 1040, margin: '0 auto', padding: '48px 20px 80px' }}>
      <header style={{ marginBottom: 28 }}>
        <div className="eyebrow" style={{ marginBottom: 12 }}>Inventario en tiempo real</div>
        <h1 className="display" style={{ fontSize: 'clamp(2.2rem, 6vw, 3.8rem)' }}>
          Catálogo por<br />temporada
        </h1>
        <p style={{ marginTop: 14, color: 'var(--tinta-suave)', maxWidth: 460, fontSize: '1rem' }}>
          Elige la temporada y aparta lo que necesites. El disponible se
          actualiza al instante para las dos.
        </p>
      </header>

      {aviso && (
        <div style={{
          background: '#e3f0e7', color: 'var(--exito)', padding: '12px 16px',
          borderRadius: 10, marginBottom: 20, fontWeight: 500,
        }}>{aviso}</div>
      )}

      {/* Pestañas de temporada */}
      {temporadas.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 28 }}>
          {temporadas.map((t) => {
            const sel = t.id === activa;
            return (
              <button key={t.id} onClick={() => setActiva(t.id)} style={{
                padding: '9px 16px', borderRadius: 24,
                border: `1px solid ${sel ? 'var(--tinta)' : 'var(--linea)'}`,
                background: sel ? 'var(--tinta)' : 'transparent',
                color: sel ? 'var(--papel)' : 'var(--tinta)',
                fontWeight: 600, fontSize: '0.9rem',
              }}>
                {t.emoji ? `${t.emoji} ` : ''}{t.nombre}
              </button>
            );
          })}
        </div>
      )}

      {cargando ? (
        <p style={{ color: 'var(--tinta-suave)' }}>Cargando…</p>
      ) : temporadas.length === 0 ? (
        <Vacio texto="Todavía no hay temporadas activas. La administradora las activa desde su panel." />
      ) : productosTemporada.length === 0 ? (
        <Vacio texto="Esta temporada aún no tiene productos disponibles." />
      ) : (
        <div style={{
          display: 'grid', gap: 18,
          gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
        }}>
          {productosTemporada.map((p) => (
            <ProductCard key={p.id} producto={p} onApartar={setSeleccion} />
          ))}
        </div>
      )}

      {seleccion && (
        <ApartarModal
          producto={seleccion}
          onCerrar={() => setSeleccion(null)}
          onConfirmado={alConfirmar}
        />
      )}
    </main>
  );
}

function Vacio({ texto }) {
  return <div style={{
    border: '1px dashed var(--linea)', borderRadius: 14, padding: 40,
    textAlign: 'center', color: 'var(--tinta-suave)',
  }}>{texto}</div>;
}
