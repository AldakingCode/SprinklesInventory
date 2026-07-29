'use client';

import { useState } from 'react';

export default function ApartarModal({ color, onCerrar, onConfirmado }) {
  const disponible = color.cantidad_total - color.cantidad_apartada - color.cantidad_vendida;
  const [cantidad, setCantidad] = useState(1);
  const [personalizado, setPersonalizado] = useState('');
  const [cliente, setCliente] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  async function confirmar() {
    setError('');
    if (cantidad < 1 || cantidad > disponible) {
      setError(`Elige entre 1 y ${disponible}`);
      return;
    }
    setEnviando(true);
    try {
      const res = await fetch('/api/apartar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          color_id: color.id,
          cantidad: Number(cantidad),
          personalizado: personalizado.trim() || null,
          cliente: cliente.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo apartar');
      onConfirmado();
    } catch (e) {
      setError(e.message);
    } finally {
      setEnviando(false);
    }
  }

  const campo = {
    width: '100%', padding: '11px 12px', borderRadius: 9,
    border: '1px solid var(--linea)', background: 'var(--papel)',
    color: 'var(--tinta)', fontSize: '0.95rem',
  };
  const etiqueta = { display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 600 };

  return (
    <div
      onClick={onCerrar}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(33,29,26,.45)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 20, zIndex: 50,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--papel)', borderRadius: 16, padding: 26,
          width: '100%', maxWidth: 420, border: '1px solid var(--linea)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
          <span style={{
            width: 34, height: 34, borderRadius: 8, background: color.hex,
            border: '1px solid var(--linea)', flexShrink: 0,
          }} />
          <div>
            <div className="display" style={{ fontSize: '1.3rem' }}>Apartar {color.nombre}</div>
            <div className="eyebrow">{disponible} disponibles</div>
          </div>
        </div>

        <div style={{ marginBottom: 14 }}>
          <label className="eyebrow" style={etiqueta}>Cantidad</label>
          <input type="number" min={1} max={disponible} value={cantidad}
            onChange={(e) => setCantidad(e.target.value)} style={campo} />
        </div>

        <div style={{ marginBottom: 14 }}>
          <label className="eyebrow" style={etiqueta}>Nombre a grabar (opcional)</label>
          <input type="text" value={personalizado} placeholder="Déjalo vacío si no lleva grabado"
            onChange={(e) => setPersonalizado(e.target.value)} style={campo} />
        </div>

        <div style={{ marginBottom: 18 }}>
          <label className="eyebrow" style={etiqueta}>¿Para quién? (opcional)</label>
          <input type="text" value={cliente} placeholder="Nombre del cliente"
            onChange={(e) => setCliente(e.target.value)} style={campo} />
        </div>

        {error && (
          <div style={{
            background: '#f6e4e4', color: 'var(--alerta)', padding: '10px 12px',
            borderRadius: 9, fontSize: '0.88rem', marginBottom: 14,
          }}>{error}</div>
        )}

        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={onCerrar} style={{
            flex: 1, padding: '12px', borderRadius: 9, border: '1px solid var(--linea)',
            background: 'transparent', color: 'var(--tinta)', fontWeight: 600,
          }}>Cancelar</button>
          <button onClick={confirmar} disabled={enviando} style={{
            flex: 2, padding: '12px', borderRadius: 9, border: 'none',
            background: 'var(--tinta)', color: 'var(--papel)', fontWeight: 600,
            opacity: enviando ? 0.6 : 1,
          }}>{enviando ? 'Apartando…' : 'Confirmar apartado'}</button>
        </div>
      </div>
    </div>
  );
}
