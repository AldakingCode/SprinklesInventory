# Inventario por Temporadas

App para llevar el control de productos que se venden por temporada (Regreso
a clases, Navidad, Día del padre, etc.): cuánto queda de cada producto,
apartados en tiempo real, foto y descripción por producto.

- **Página pública** (`/`) — para la compañera. Sin login. Elige la temporada
  y aparta productos (cantidad + nombre a grabar opcional). Ve el disponible
  en tiempo real.
- **Panel admin** (`/admin`) — solo para la administradora, protegido con
  contraseña. Crea temporadas, agrega productos con foto y descripción, ajusta
  stock, confirma ventas y cancela apartados.

Stack: Next.js 14 · Supabase (PostgreSQL + Realtime + Storage) · Vercel.

---

## Modelo

- **Temporadas**: secciones (Navidad, etc.). La admin decide cuáles son
  visibles en la pública.
- **Productos**: dentro de cada temporada, con nombre, color/variante opcional,
  descripción corta, foto y stock.
- **Apartados**: apuntan a un producto; con personalizado opcional.

---

## Despliegue

### 1 · Supabase

1. Crea un proyecto en supabase.com.
2. **SQL Editor** → pega todo `supabase/migration.sql` → **Run**. Esto crea
   tablas, funciones, seguridad, tiempo real, y el bucket de fotos "productos".
3. Verifica el bucket: **Storage** debe mostrar un bucket llamado `productos`
   marcado como público. Si no aparece, créalo a mano: **Storage → New bucket →**
   nombre `productos` → marca **Public** → Create.
4. **Project Settings → API**, copia:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** (secreta) → `SUPABASE_SERVICE_ROLE_KEY`

### 2 · GitHub

```bash
git add .
git commit -m "Inventario por temporadas con productos y fotos"
git push
```

### 3 · Vercel

Variables de entorno (Settings → Environment Variables):

| Nombre | Valor |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role |
| `ADMIN_PASSWORD` | contraseña de la admin |
| `ADMIN_SESSION_SECRET` | cadena larga aleatoria |

Genera el secreto:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Deploy. Comparte la URL pública con la compañera; `/admin` es para la admin.

---

## Correr en local

```bash
cp .env.example .env.local   # llena los valores
npm install
npm run dev                  # http://localhost:3000
```

---

## Uso diario

**Carga inicial**: en `/admin`, crea la temporada, luego agrega cada producto
con su cantidad inicial y foto. Para ir sumando después, usa los botones + / −
de cada producto, o edita el total.

**Nueva temporada**: crea la temporada; empieza oculta si quieres prepararla
antes. Cuando esté lista, ponla "Visible" para que aparezca en la pública.

**Fotos**: se suben desde la compu o el celular al agregar el producto (hasta
5 MB por imagen). Se guardan en Supabase Storage.

---

## Seguridad

- El navegador solo **lee** el inventario (RLS). Nadie escribe directo con la
  llave pública.
- Apartar usa una función transaccional con bloqueo de fila: no hay sobreventa
  aunque las dos operen a la vez.
- Las acciones de admin exigen la cookie de sesión firmada, validada en el
  servidor.
- La `service_role` key y la subida de fotos viven solo en el servidor.
