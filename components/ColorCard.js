'use client';

// Tarjeta de un color. El "trazo" de tinta se llena en proporción
// al disponible sobre el total: es el elemento visual que hace este
// inventario legible de un vistazo.
export default function ColorCard({ color, onApartar }) {
  const disponible = color.cantidad_total - color.cantidad_apartada - color.cantidad_vendida;
  const pct = color.cantidad_total > 0
    ? Math.max(0, Math.round((disponible / color.cantidad_total) * 100))
    : 0;
  const agotado = disponible <= 0;

  return (
    <div style={{
      background: 'var(--papel-alt)',
      border: '1px solid var(--linea)',
      borderRadius: 14,
      padding: 18,
      display: 'flex',
      flexDirection: 'column',
      gap: 14,
      opacity: agotado ? 0.55 : 1,
    }}>
      {/* Trazo de tinta */}
      <div style={{ position: 'relative' }}>
        <div style={{
          height: 74,
          borderRadius: 8,
          background: 'var(--papel)',
          border: '1px solid var(--linea)',
          overflow: 'hidden',
          position: 'relative',
        }}>
          <div style={{
            position: 'absolute',
            inset: 0,
            width: `${pct}%`,
            background: color.hex,
            transition: 'width .5s cubic-bezier(.2,.7,.2,1)',
            boxShadow: `inset -8px 0 16px -6px rgba(0,0,0,.25)`,
          }} />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span className="display" style={{ fontSize: '1.25rem' }}>{color.nombre}</span>
        <span className="mono" style={{
          fontSize: '1.35rem', fontWeight: 600,
          color: agotado ? 'var(--alerta)' : 'var(--tinta)',
        }}>
          {disponible}
        </span>
      </div>

      <div className="eyebrow" style={{ marginTop: -6 }}>
        {agotado ? 'Agotado' : `${disponible} de ${color.cantidad_total} disponibles`}
      </div>

      {onApartar && (
        <button
          onClick={() => onApartar(color)}
          disabled={agotado}
          style={{
            marginTop: 4,
            padding: '11px 14px',
            borderRadius: 9,
            border: 'none',
            background: agotado ? 'var(--linea)' : 'var(--tinta)',
            color: agotado ? 'var(--tinta-suave)' : 'var(--papel)',
            fontWeight: 600,
            fontSize: '0.92rem',
            cursor: agotado ? 'not-allowed' : 'pointer',
          }}
        >
          {agotado ? 'Sin existencias' : 'Apartar'}
        </button>
      )}
    </div>
  );
}
