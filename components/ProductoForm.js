'use client';

import { useState } from 'react';

// Formulario para dar de alta un producto en una temporada, con subida
// de foto opcional desde el dispositivo.
export default function ProductoForm({ temporadaId, onCreado, onError }) {
  const [nombre, setNombre] = useState('');
  const [color, setColor] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [cantidad, setCantidad] = useState(0);
  const [precio, setPrecio] = useState(0);
  const [foto, setFoto] = useState(null);        // File
  const [preview, setPreview] = useState('');
  const [subiendo, setSubiendo] = useState(false);

  function elegirFoto(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFoto(f);
    setPreview(URL.createObjectURL(f));
  }

  async function guardar() {
    if (!nombre.trim()) return onError('Ponle nombre al producto');
    setSubiendo(true);
    try {
      let foto_url = null;

      // 1) subir foto si hay
      if (foto) {
        const fd = new FormData();
        fd.append('file', foto);
        const up = await fetch('/api/admin/upload', { method: 'POST', body: fd });
        const upData = await up.json();
        if (!up.ok) throw new Error(upData.error || 'No se pudo subir la foto');
        foto_url = upData.url;
      }

      // 2) crear el producto
      const res = await fetch('/api/admin/productos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          temporada_id: temporadaId,
          nombre: nombre.trim(),
          color: color.trim() || null,
          descripcion: descripcion.trim() || null,
          foto_url,
          cantidad_total: Number(cantidad) || 0,
          precio: Number(precio) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo crear');

      // limpiar
      setNombre(''); setColor(''); setDescripcion(''); setCantidad(0); setPrecio(0);
      setFoto(null); setPreview('');
      onCreado();
    } catch (e) {
      onError(e.message);
    } finally {
      setSubiendo(false);
    }
  }

  const inp = {
    padding: '9px 11px', borderRadius: 8, border: '1px solid var(--linea)',
    background: 'var(--papel)', color: 'var(--tinta)', fontSize: '0.92rem', width: '100%',
  };

  return (
    <div style={{
      background: 'var(--papel)', border: '1px dashed var(--linea)',
      borderRadius: 12, padding: 16, marginBottom: 16,
    }}>
      <div className="eyebrow" style={{ marginBottom: 12 }}>Agregar producto</div>
      <div style={{ display: 'grid', gap: 10, gridTemplateColumns: '1fr 1fr' }}>
        <input placeholder="Nombre (ej. Bolsa navideña)" value={nombre}
          onChange={(e) => setNombre(e.target.value)} style={inp} />
        <input placeholder="Color / variante (opcional)" value={color}
          onChange={(e) => setColor(e.target.value)} style={inp} />
        <input placeholder="Descripción corta (opcional)" value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)} style={{ ...inp, gridColumn: '1 / -1' }} />
        <input type="number" min={0} placeholder="Cantidad inicial" value={cantidad}
          onChange={(e) => setCantidad(e.target.value)} style={inp} />
        <input type="number" min={0} step="0.01" placeholder="Precio ($)" value={precio}
          onChange={(e) => setPrecio(e.target.value)} style={inp} />
        <label style={{ ...inp, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <span style={{ color: 'var(--tinta-suave)', fontSize: '0.85rem' }}>
            {foto ? 'Cambiar foto' : 'Subir foto'}
          </span>
          <input type="file" accept="image/*" onChange={elegirFoto} style={{ display: 'none' }} />
        </label>
      </div>

      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" style={{
          marginTop: 10, width: 90, height: 68, objectFit: 'cover',
          borderRadius: 8, border: '1px solid var(--linea)',
        }} />
      )}

      <button onClick={guardar} disabled={subiendo} style={{
        marginTop: 12, padding: '9px 16px', borderRadius: 8, border: 'none',
        background: 'var(--tinta)', color: 'var(--papel)', fontWeight: 600,
        fontSize: '0.85rem', opacity: subiendo ? 0.6 : 1,
      }}>{subiendo ? 'Guardando…' : 'Agregar producto'}</button>
    </div>
  );
}
