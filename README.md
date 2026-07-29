# Inventario de Lapiceras

App para llevar el control de lapiceras de colores: cuántas quedan de cada
color, apartados en tiempo real y confirmación de ventas.

- **Página pública** (`/`) — para la compañera. Sin login. Ve el inventario en
  tiempo real y aparta colores (cantidad + nombre a grabar opcional).
- **Panel admin** (`/admin`) — solo para la administradora, protegido con
  contraseña. Da de alta colores, ajusta stock, confirma ventas y cancela.

Stack: Next.js 14 (App Router) · Supabase (PostgreSQL + Realtime) · Vercel.

---

## Cómo se ve el flujo

1. La admin da de alta los colores y sus cantidades en `/admin`.
2. Esos colores aparecen en la página pública `/` con una barra que muestra
   cuánto queda de cada uno.
3. La compañera aparta un color (elige cantidad y, si aplica, el nombre a
   grabar). El disponible baja al instante en ambas pantallas.
4. La admin ve el apartado en "pendientes" y lo marca como **vendido** o lo
   **cancela** (esto libera el stock).

---

## Despliegue (orden recomendado)

### 1 · Supabase — base de datos

1. Entra a https://supabase.com y crea un proyecto nuevo.
2. Ve a **SQL Editor** → pega TODO el contenido de `supabase/migration.sql` →
   **Run**. Esto crea tablas, funciones, seguridad (RLS) y activa el tiempo real.
3. Ve a **Project Settings → API** y copia estos tres valores:
   - **Project URL** → será `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** → será `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** (secreta, ¡no la compartas!) → será `SUPABASE_SERVICE_ROLE_KEY`

> El seed incluye 8 colores de ejemplo. Bórralos desde `/admin` o quita el
> bloque final del `migration.sql` si no los quieres.

### 2 · GitHub — código

```bash
cd lapiceras
git init
git add .
git commit -m "Inventario de lapiceras — versión inicial"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/inventario-lapiceras.git
git push -u origin main
```

`.env` no se sube (está en `.gitignore`). Las llaves van en Vercel, no en el repo.

### 3 · Vercel — hosting

1. Entra a https://vercel.com → **Add New → Project** → importa el repo de GitHub.
2. Framework: **Next.js** (se detecta solo). No cambies nada del build.
3. En **Environment Variables** agrega las cinco:

   | Nombre | Valor |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL de Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public de Supabase |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role de Supabase |
   | `ADMIN_PASSWORD` | la contraseña que usará tu esposa |
   | `ADMIN_SESSION_SECRET` | una cadena larga y aleatoria (ver abajo) |

   Para generar el secreto de sesión:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. **Deploy**. Al terminar tendrás la URL pública (ej. `tu-proyecto.vercel.app`).
   - Comparte `tu-proyecto.vercel.app` con la compañera.
   - `tu-proyecto.vercel.app/admin` es el panel de tu esposa.

---

## Correr en local (opcional)

```bash
cp .env.example .env.local   # y llena los valores
npm install
npm run dev                  # http://localhost:3000
```

---

## Seguridad, en corto

- El navegador solo puede **leer** el inventario (política RLS). Nadie puede
  escribir en la base directamente con la llave pública.
- Apartar pasa por una función transaccional con bloqueo de fila, así que dos
  personas no pueden sobre-apartar el mismo color a la vez.
- Las acciones de admin (vender, cancelar, editar stock) exigen la cookie de
  sesión firmada; se validan en el servidor, no solo en pantalla.
- La `service_role` key solo vive en el servidor de Vercel, nunca en el navegador.

## Cómo cambiar la contraseña de admin

Cambia `ADMIN_PASSWORD` en Vercel (**Settings → Environment Variables**) y
vuelve a desplegar. Las sesiones abiertas siguen válidas hasta 30 días o hasta
que cambies también `ADMIN_SESSION_SECRET`.
