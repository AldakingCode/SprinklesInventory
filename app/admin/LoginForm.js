'use client';

import { useState } from 'react';

export default function LoginForm() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function entrar() {
    setError(''); setEnviando(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'No se pudo entrar');
      }
      window.location.reload();
    } catch (e) {
      setError(e.message);
      setEnviando(false);
    }
  }

  return (
    <main style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: 20,
    }}>
      <div style={{
        background: 'var(--papel-alt)', border: '1px solid var(--linea)',
        borderRadius: 16, padding: 32, width: '100%', maxWidth: 380,
      }}>
        <div className="eyebrow" style={{ marginBottom: 10 }}>Panel de administración</div>
        <h1 className="display" style={{ fontSize: '1.9rem', marginBottom: 22 }}>
          Acceso privado
        </h1>
        <label className="eyebrow" style={{ display: 'block', marginBottom: 6 }}>Contraseña</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && entrar()}
          style={{
            width: '100%', padding: '12px', borderRadius: 9,
            border: '1px solid var(--linea)', background: 'var(--papel)',
            color: 'var(--tinta)', fontSize: '1rem', marginBottom: 16,
          }}
        />
        {error && (
          <div style={{
            background: '#f6e4e4', color: 'var(--alerta)', padding: '10px 12px',
            borderRadius: 9, fontSize: '0.88rem', marginBottom: 14,
          }}>{error}</div>
        )}
        <button onClick={entrar} disabled={enviando} style={{
          width: '100%', padding: '12px', borderRadius: 9, border: 'none',
          background: 'var(--tinta)', color: 'var(--papel)', fontWeight: 600,
          opacity: enviando ? 0.6 : 1,
        }}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </div>
    </main>
  );
}
