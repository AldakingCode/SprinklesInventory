-- ============================================================
--  Inventario de Lapiceras — esquema completo
--  Ejecutar en el SQL Editor de Supabase (una sola vez)
-- ============================================================

-- ---------- TABLAS ----------

create table if not exists colores (
  id                 uuid primary key default gen_random_uuid(),
  nombre             text not null unique,          -- "Azul", "Rojo turquesa"...
  hex                text not null default '#888888',-- para pintar el color en la UI
  cantidad_total     int  not null default 0 check (cantidad_total >= 0),
  cantidad_apartada  int  not null default 0 check (cantidad_apartada >= 0),
  cantidad_vendida   int  not null default 0 check (cantidad_vendida >= 0),
  activo             boolean not null default true,
  orden              int not null default 0,        -- para ordenar en pantalla
  created_at         timestamptz default now()
);

-- disponible = cantidad_total - cantidad_apartada - cantidad_vendida

create table if not exists apartados (
  id             uuid primary key default gen_random_uuid(),
  color_id       uuid not null references colores(id),
  cantidad       int  not null check (cantidad > 0),
  personalizado  text,                              -- nombre a grabar; NULL = sin personalizar
  cliente        text,                              -- para quién es el apartado
  estado         text not null default 'apartado'   -- 'apartado' | 'vendido' | 'cancelado'
                 check (estado in ('apartado','vendido','cancelado')),
  created_at     timestamptz default now()
);

create index if not exists idx_apartados_color  on apartados(color_id);
create index if not exists idx_apartados_estado on apartados(estado);

-- ---------- FUNCIONES TRANSACCIONALES ----------
-- Todas usan FOR UPDATE para bloquear la fila del color y evitar
-- sobreventa cuando la pública y la admin operan a la vez.

-- Apartar (lo usa la página pública, sin login)
create or replace function apartar_lapicera(
  p_color_id      uuid,
  p_cantidad      int,
  p_personalizado text,
  p_cliente       text
) returns uuid
language plpgsql security definer
as $$
declare
  v_disponible int;
  v_apartado_id uuid;
begin
  if p_cantidad is null or p_cantidad <= 0 then
    raise exception 'La cantidad debe ser mayor a cero';
  end if;

  select cantidad_total - cantidad_apartada - cantidad_vendida
    into v_disponible
  from colores
  where id = p_color_id and activo = true
  for update;

  if v_disponible is null then
    raise exception 'Color no encontrado o no disponible';
  end if;

  if p_cantidad > v_disponible then
    raise exception 'Solo quedan % disponibles', v_disponible;
  end if;

  update colores
    set cantidad_apartada = cantidad_apartada + p_cantidad
  where id = p_color_id;

  insert into apartados (color_id, cantidad, personalizado, cliente)
  values (p_color_id, p_cantidad, nullif(trim(p_personalizado), ''), nullif(trim(p_cliente), ''))
  returning id into v_apartado_id;

  return v_apartado_id;
end; $$;

-- Confirmar venta (solo admin, se valida en el backend server-side)
create or replace function confirmar_venta(p_apartado_id uuid)
returns void language plpgsql security definer as $$
declare v_color uuid; v_cant int; v_estado text;
begin
  select color_id, cantidad, estado into v_color, v_cant, v_estado
  from apartados where id = p_apartado_id for update;

  if v_estado is null then
    raise exception 'Apartado no encontrado';
  end if;
  if v_estado <> 'apartado' then
    raise exception 'El apartado ya está %', v_estado;
  end if;

  update colores
    set cantidad_apartada = cantidad_apartada - v_cant,
        cantidad_vendida  = cantidad_vendida  + v_cant
  where id = v_color;

  update apartados set estado = 'vendido' where id = p_apartado_id;
end; $$;

-- Cancelar apartado (libera el stock reservado)
create or replace function cancelar_apartado(p_apartado_id uuid)
returns void language plpgsql security definer as $$
declare v_color uuid; v_cant int; v_estado text;
begin
  select color_id, cantidad, estado into v_color, v_cant, v_estado
  from apartados where id = p_apartado_id for update;

  if v_estado is null then
    raise exception 'Apartado no encontrado';
  end if;
  if v_estado <> 'apartado' then
    raise exception 'No se puede cancelar (estado actual: %)', v_estado;
  end if;

  update colores set cantidad_apartada = cantidad_apartada - v_cant
  where id = v_color;

  update apartados set estado = 'cancelado' where id = p_apartado_id;
end; $$;

-- ---------- ROW LEVEL SECURITY ----------
-- La escritura pasa SOLO por las funciones (security definer) o por
-- el backend con la service key. El anon key solo puede LEER.

alter table colores   enable row level security;
alter table apartados enable row level security;

-- Lectura pública (para que la compañera vea inventario en tiempo real)
drop policy if exists "leer colores"   on colores;
drop policy if exists "leer apartados" on apartados;

create policy "leer colores"   on colores   for select using (true);
create policy "leer apartados" on apartados for select using (true);

-- Sin policies de insert/update/delete: nadie escribe directo con el anon key.
-- El admin escribe desde el backend usando la SERVICE ROLE KEY, que ignora RLS.

-- ---------- REALTIME ----------
-- Habilita replicación para que las suscripciones lleguen a ambas pantallas.
alter publication supabase_realtime add table colores;
alter publication supabase_realtime add table apartados;

-- ---------- DATOS DE EJEMPLO (opcional, borra si no los quieres) ----------
insert into colores (nombre, hex, cantidad_total, orden) values
  ('Negro',     '#1a1a1a', 20, 1),
  ('Azul',      '#2563eb', 15, 2),
  ('Rojo',      '#dc2626', 12, 3),
  ('Verde',     '#16a34a', 10, 4),
  ('Morado',    '#7c3aed',  8, 5),
  ('Rosa',      '#ec4899',  8, 6),
  ('Turquesa',  '#06b6d4', 10, 7),
  ('Naranja',   '#ea580c',  6, 8)
on conflict (nombre) do nothing;
