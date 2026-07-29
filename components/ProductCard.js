'use client';

// Tarjeta de un producto: foto, nombre (con color/variante), descripción
// corta y disponible. La foto es el elemento principal; si no hay, se
// muestra un marcador neutro.
export default function ProductCard({ producto, onApartar }) {
  const disponible =
    producto.cantidad_total - producto.cantidad_apartada - producto.cantidad_vendida;
  const agotado = disponible <= 0;

  return (
    <div style={{
      background: 'var(--papel-alt)',
      border: '1px solid var(--linea)',
      borderRadius: 14,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      opacity: agotado ? 0.6 : 1,
    }}>
      {/* Foto */}
      <div style={{
        aspectRatio: '4 / 3',
        background: 'var(--papel)',
        borderBottom: '1px solid var(--linea)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden',
      }}>
        {producto.foto_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={producto.foto_url} alt={producto.nombre}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <span className="eyebrow" style={{ color: 'var(--linea)' }}>Sin foto</span>
        )}
      </div>

      {/* Info */}
      <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
          <span className="display" style={{ fontSize: '1.1rem', lineHeight: 1.1 }}>
            {producto.nombre}
            {producto.color && (
              <span style={{ color: 'var(--tinta-suave)', fontWeight: 600 }}> · {producto.color}</span>
            )}
          </span>
          <span className="mono" style={{
            fontSize: '1.2rem', fontWeight: 600, flexShrink: 0,
            color: agotado ? 'var(--alerta)' : 'var(--tinta)',
          }}>{disponible}</span>
        </div>

        {producto.descripcion && (
          <p style={{ fontSize: '0.86rem', color: 'var(--tinta-suave)', lineHeight: 1.35 }}>
            {producto.descripcion}
          </p>
        )}

        {Number(producto.precio) > 0 && (
          <span className="mono" style={{ fontSize: '0.98rem', fontWeight: 600 }}>
            ${Number(producto.precio).toFixed(2)}
          </span>
        )}

        <div className="eyebrow" style={{ marginTop: 'auto', paddingTop: 4 }}>
          {agotado ? 'Agotado' : `${disponible} de ${producto.cantidad_total} disponibles`}
        </div>

        {onApartar && (
          <button
            onClick={() => onApartar(producto)}
            disabled={agotado}
            style={{
              marginTop: 6, padding: '11px 14px', borderRadius: 9, border: 'none',
              background: agotado ? 'var(--linea)' : 'var(--tinta)',
              color: agotado ? 'var(--tinta-suave)' : 'var(--papel)',
              fontWeight: 600, fontSize: '0.92rem',
              cursor: agotado ? 'not-allowed' : 'pointer',
            }}
          >{agotado ? 'Sin existencias' : 'Apartar'}</button>
        )}
      </div>
    </div>
  );
}
