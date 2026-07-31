'use client';

import { useState } from 'react';

// Modal para editar un producto ya creado. Trae los campos precargados y
// permite corregir todo, incluida la foto (reemplazarla o quitarla).
export default function EditarProductoModal({ producto, onCerrar, onGuardado, onError }) {
  const [nombre, setNombre] = useState(producto.nombre || '');
  const [color, setColor] = useState(producto.color || '');
  const [descripcion, setDescripcion] = useState(producto.descripcion || '');
  const [precio, setPrecio] = useState(Number(producto.precio) || 0);
  const [cantidad, setCantidad] = useState(producto.cantidad_total || 0);

  // Estado de la foto:
  //  - fotoActual: la URL que ya tenía (puede ser null)
  //  - nuevaFoto: File nuevo elegido (reemplazo)
  //  - quitarFoto: bandera para dejarlo sin imagen
  const [fotoActual] = useState(producto.foto_url || null);
  const [nuevaFoto, setNuevaFoto] = useState(null);
  const [previewNueva, setPreviewNueva] = useState('');
  const [quitarFoto, setQuitarFoto] = useState(false);

  const [guardando, setGuardando] = useState(false);

  // El mínimo de stock es lo ya comprometido (apartado + vendido)
  const minStock = producto.cantidad_apartada + producto.cantidad_vendida;

  function elegirFoto(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setNuevaFoto(f);
    setPreviewNueva(URL.createObjectURL(f));
    setQuitarFoto(false); // si sube una nueva, ya no está "quitando"
  }

  function marcarQuitar() {
    setQuitarFoto(true);
    setNuevaFoto(null);
    setPreviewNueva('');
  }

  function deshacerQuitar() {
    setQuitarFoto(false);
  }

  async function guardar() {
    if (!nombre.trim()) return onError('El nombre no puede quedar vacío');
    if (Number(cantidad) < minStock) {
      return onError(`El total no puede ser menor a ${minStock} (ya apartado/entregado)`);
    }
    setGuardando(true);
    try {
      // Decidir qué pasa con foto_url
      let foto_url = fotoActual;

      if (nuevaFoto) {
        // subir la nueva
        const fd = new FormData();
        fd.append('file', nuevaFoto);
        const up = await fetch('/api/admin/upload', { method: 'POST', body: fd });
        const upData = await up.json();
        if (!up.ok) throw new Error(upData.error || 'No se pudo subir la foto');
        foto_url = upData.url;
      } else if (quitarFoto) {
        foto_url = null;
      }

      const res = await fetch('/api/admin/productos', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: producto.id,
          nombre: nombre.trim(),
          color: color.trim() || null,
          descripcion: descripcion.trim() || null,
          precio: Number(precio) || 0,
          cantidad_total: Number(cantidad) || 0,
          foto_url,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo guardar');
      onGuardado();
    } catch (e) {
      onError(e.message);
    } finally {
      setGuardando(false);
    }
  }

  const campo = {
    width: '100%', padding: '11px 12px', borderRadius: 9,
    border: '1px solid var(--linea)', background: 'var(--papel)',
    color: 'var(--tinta)', fontSize: '0.95rem',
  };
  const etiqueta = { display: 'block', marginBottom: 6 };

  // Qué previsualización mostrar
  const muestraPreview = previewNueva || (!quitarFoto ? fotoActual : null);

  return (
    <div onClick={onCerrar} style={{
      position: 'fixed', inset: 0, background: 'rgba(33,29,26,.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20, zIndex: 50,
    }}>
      <div onClick={(e) => e.stopPropagation()} style={{
        background: 'var(--papel)', borderRadius: 16, padding: 26,
        width: '100%', maxWidth: 460, border: '1px solid var(--linea)',
        maxHeight: '90vh', overflowY: 'auto',
      }}>
        <div className="display" style={{ fontSize: '1.3rem', marginBottom: 18 }}>
          Editar producto
        </div>

        {/* Foto */}
        <div style={{ marginBottom: 16 }}>
          <label className="eyebrow" style={etiqueta}>Foto</label>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div style={{
              width: 84, height: 64, borderRadius: 9, flexShrink: 0,
              border: '1px solid var(--linea)', overflow: 'hidden',
              background: 'var(--papel-alt)', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
            }}>
              {muestraPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={muestraPreview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span className="eyebrow" style={{ color: 'var(--linea)', fontSize: '0.6rem' }}>Sin foto</span>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{
                padding: '8px 12px', borderRadius: 8, border: '1px solid var(--linea)',
                background: 'var(--papel-alt)', fontSize: '0.82rem', fontWeight: 600,
                cursor: 'pointer', textAlign: 'center',
              }}>
                {nuevaFoto ? 'Cambiar otra' : 'Reemplazar foto'}
                <input type="file" accept="image/*" onChange={elegirFoto} style={{ display: 'none' }} />
              </label>

              {/* Botón quitar / deshacer, solo si hay algo que quitar */}
              {(fotoActual || nuevaFoto) && (
                quitarFoto ? (
                  <button onClick={deshacerQuitar} style={{
                    padding: '8px 12px', borderRadius: 8, border: '1px solid var(--linea)',
                    background: 'transparent', fontSize: '0.82rem', fontWeight: 600, color: 'var(--tinta)',
                  }}>Deshacer quitar</button>
                ) : (
                  <button onClick={marcarQuitar} style={{
                    padding: '8px 12px', borderRadius: 8, border: '1px solid var(--linea)',
                    background: 'transparent', fontSize: '0.82rem', fontWeight: 600, color: 'var(--alerta)',
                  }}>Quitar foto</button>
                )
              )}
            </div>
          </div>
          {quitarFoto && (
            <div style={{ marginTop: 8, fontSize: '0.8rem', color: 'var(--alerta)' }}>
              El producto quedará sin imagen al guardar.
            </div>
          )}
        </div>

        {/* Campos */}
        <div style={{ display: 'grid', gap: 12, gridTemplateColumns: '1fr 1fr', marginBottom: 14 }}>
          <div>
            <label className="eyebrow" style={etiqueta}>Nombre</label>
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} style={campo} />
          </div>
          <div>
            <label className="eyebrow" style={etiqueta}>Color / variante</label>
            <input value={color} onChange={(e) => setColor(e.target.value)} style={campo} placeholder="Opcional" />
          </div>
        </div>

        <div style={{ marginBottom: 14 }}>
          <label className="eyebrow" style={etiqueta}>Descripción corta</label>
          <input value={descripcion} onChange={(e) => setDescripcion(e.target.value)} style={campo} placeholder="Opcional" />
        </div>

        <div style={{ display: 'grid', gap: 12, gridTemplateColumns: '1fr 1fr', marginBottom: 18 }}>
          <div>
            <label className="eyebrow" style={etiqueta}>Precio ($)</label>
            <input type="number" min={0} step="0.01" value={precio}
              onChange={(e) => setPrecio(e.target.value)} style={campo} />
          </div>
          <div>
            <label className="eyebrow" style={etiqueta}>Cantidad total</label>
            <input type="number" min={minStock} value={cantidad}
              onChange={(e) => setCantidad(e.target.value)} style={campo} />
            {minStock > 0 && (
              <div style={{ fontSize: '0.72rem', color: 'var(--tinta-suave)', marginTop: 4 }}>
                Mínimo {minStock} (ya comprometido)
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={onCerrar} style={{
            flex: 1, padding: '12px', borderRadius: 9, border: '1px solid var(--linea)',
            background: 'transparent', color: 'var(--tinta)', fontWeight: 600,
          }}>Cancelar</button>
          <button onClick={guardar} disabled={guardando} style={{
            flex: 2, padding: '12px', borderRadius: 9, border: 'none',
            background: 'var(--tinta)', color: 'var(--papel)', fontWeight: 600,
            opacity: guardando ? 0.6 : 1,
          }}>{guardando ? 'Guardando…' : 'Guardar cambios'}</button>
        </div>
      </div>
    </div>
  );
}
