'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import ColorCard from '@/components/ColorCard';
import ApartarModal from '@/components/ApartarModal';

export default function Publica() {
  const [colores, setColores] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [seleccion, setSeleccion] = useState(null);
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(async () => {
    const { data } = await supabase
      .from('colores')
      .select('*')
      .eq('activo', true)
      .order('orden', { ascending: true });
    setColores(data || []);
    setCargando(false);
  }, []);

  useEffect(() => {
    cargar();
    // Tiempo real: cualquier cambio en colores o apartados refresca la vista
    const canal = supabase
      .channel('inventario-publico')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'colores' }, cargar)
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

  const totalDisponible = colores.reduce(
    (s, c) => s + (c.cantidad_total - c.cantidad_apartada - c.cantidad_vendida), 0);

  return (
    <main style={{ maxWidth: 1000, margin: '0 auto', padding: '48px 20px 80px' }}>
      {/* Héroe */}
      <header style={{ marginBottom: 40 }}>
        <div className="eyebrow" style={{ marginBottom: 12 }}>Inventario en tiempo real</div>
        <h1 className="display" style={{ fontSize: 'clamp(2.4rem, 7vw, 4.2rem)' }}>
          Lapiceras<br />por color
        </h1>
        <p style={{ marginTop: 16, color: 'var(--tinta-suave)', maxWidth: 460, fontSize: '1.02rem' }}>
          Apto los colores desde aquí. Cada barra muestra cuánta tinta —cuántas
          piezas— quedan del inventario. <span className="mono">{totalDisponible}</span> piezas
          disponibles en total.
        </p>
      </header>

      {aviso && (
        <div style={{
          background: '#e3f0e7', color: 'var(--exito)', padding: '12px 16px',
          borderRadius: 10, marginBottom: 24, fontWeight: 500,
        }}>{aviso}</div>
      )}

      {cargando ? (
        <p style={{ color: 'var(--tinta-suave)' }}>Cargando inventario…</p>
      ) : colores.length === 0 ? (
        <div style={{
          border: '1px dashed var(--linea)', borderRadius: 14, padding: 40,
          textAlign: 'center', color: 'var(--tinta-suave)',
        }}>
          Todavía no hay colores cargados. Pídele a la administradora que agregue existencias.
        </div>
      ) : (
        <div style={{
          display: 'grid', gap: 18,
          gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
        }}>
          {colores.map((c) => (
            <ColorCard key={c.id} color={c} onApartar={setSeleccion} />
          ))}
        </div>
      )}

      {seleccion && (
        <ApartarModal
          color={seleccion}
          onCerrar={() => setSeleccion(null)}
          onConfirmado={alConfirmar}
        />
      )}
    </main>
  );
}
