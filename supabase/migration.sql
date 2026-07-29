-- ============================================================
--  Inventario por Temporadas — esquema v2
--  Reemplaza al esquema anterior de "colores".
--  Ejecutar en el SQL Editor de Supabase.
-- ============================================================

-- Si vienes del esquema anterior y quieres empezar limpio, descomenta:
-- drop table if exists apartados cascade;
-- drop table if exists colores   cascade;

-- ---------- TABLAS ----------

create table if not exists temporadas (
  id         uuid primary key default gen_random_uuid(),
  nombre     text not null unique,
  emoji      text,
  activa     boolean not null default true,
  orden      int not null default 0,
  created_at timestamptz default now()
);

create table if not exists productos (
  id                 uuid primary key default gen_random_uuid(),
  temporada_id       uuid not null references temporadas(id) on delete cascade,
  nombre             text not null,
  color              text,
  descripcion        text,
  foto_url           text,
  cantidad_total     int not null default 0 check (cantidad_total >= 0),
  cantidad_apartada  int not null default 0 check (cantidad_apartada >= 0),
  cantidad_vendida   int not null default 0 check (cantidad_vendida >= 0),
  activo             boolean not null default true,
  orden              int not null default 0,
  created_at         timestamptz default now()
);

create index if not exists idx_productos_temporada on productos(temporada_id);

create table if not exists apartados (
  id            uuid primary key default gen_random_uuid(),
  producto_id   uuid not null references productos(id),
  cantidad      int  not null check (cantidad > 0),
  personalizado text,
  cliente       text,
  estado        text not null default 'apartado'
                check (estado in ('apartado','vendido','cancelado')),
  created_at    timestamptz default now()
);

create index if not exists idx_apartados_producto on apartados(producto_id);
create index if not exists idx_apartados_estado   on apartados(estado);

-- ---------- FUNCIONES TRANSACCIONALES ----------

create or replace function apartar_producto(
  p_producto_id   uuid,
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
  from productos
  where id = p_producto_id and activo = true
  for update;

  if v_disponible is null then
    raise exception 'Producto no encontrado o no disponible';
  end if;

  if p_cantidad > v_disponible then
    raise exception 'Solo quedan % disponibles', v_disponible;
  end if;

  update productos
    set cantidad_apartada = cantidad_apartada + p_cantidad
  where id = p_producto_id;

  insert into apartados (producto_id, cantidad, personalizado, cliente)
  values (p_producto_id, p_cantidad,
          nullif(trim(p_personalizado), ''), nullif(trim(p_cliente), ''))
  returning id into v_apartado_id;

  return v_apartado_id;
end; $$;

create or replace function confirmar_venta(p_apartado_id uuid)
returns void language plpgsql security definer as $$
declare v_prod uuid; v_cant int; v_estado text;
begin
  select producto_id, cantidad, estado into v_prod, v_cant, v_estado
  from apartados where id = p_apartado_id for update;

  if v_estado is null then raise exception 'Apartado no encontrado'; end if;
  if v_estado <> 'apartado' then raise exception 'El apartado ya esta %', v_estado; end if;

  update productos
    set cantidad_apartada = cantidad_apartada - v_cant,
        cantidad_vendida  = cantidad_vendida  + v_cant
  where id = v_prod;

  update apartados set estado = 'vendido' where id = p_apartado_id;
end; $$;

create or replace function cancelar_apartado(p_apartado_id uuid)
returns void language plpgsql security definer as $$
declare v_prod uuid; v_cant int; v_estado text;
begin
  select producto_id, cantidad, estado into v_prod, v_cant, v_estado
  from apartados where id = p_apartado_id for update;

  if v_estado is null then raise exception 'Apartado no encontrado'; end if;
  if v_estado <> 'apartado' then raise exception 'No se puede cancelar (estado: %)', v_estado; end if;

  update productos set cantidad_apartada = cantidad_apartada - v_cant
  where id = v_prod;

  update apartados set estado = 'cancelado' where id = p_apartado_id;
end; $$;

-- ---------- ROW LEVEL SECURITY ----------
alter table temporadas enable row level security;
alter table productos  enable row level security;
alter table apartados  enable row level security;

drop policy if exists "leer temporadas" on temporadas;
drop policy if exists "leer productos"  on productos;
drop policy if exists "leer apartados"  on apartados;

create policy "leer temporadas" on temporadas for select using (true);
create policy "leer productos"  on productos  for select using (true);
create policy "leer apartados"  on apartados  for select using (true);

-- ---------- REALTIME ----------
alter publication supabase_realtime add table temporadas;
alter publication supabase_realtime add table productos;
alter publication supabase_realtime add table apartados;

-- ---------- STORAGE (fotos de productos) ----------
insert into storage.buckets (id, name, public)
values ('productos', 'productos', true)
on conflict (id) do nothing;

drop policy if exists "ver fotos productos" on storage.objects;
create policy "ver fotos productos" on storage.objects
  for select using (bucket_id = 'productos');

-- ---------- DATOS DE EJEMPLO ----------
insert into temporadas (nombre, emoji, orden) values
  ('Regreso a clases', '✏️', 1),
  ('Navidad',          '🎄', 2),
  ('Dia del padre',    '👔', 3)
on conflict (nombre) do nothing;

insert into productos (temporada_id, nombre, color, descripcion, cantidad_total, orden)
select t.id, 'Lapicera', 'Azul', 'Lapicera de gel, tinta azul', 20, 1
from temporadas t where t.nombre = 'Regreso a clases'
on conflict do nothing;

insert into productos (temporada_id, nombre, color, descripcion, cantidad_total, orden)
select t.id, 'Lapicera', 'Rojo', 'Lapicera de gel, tinta roja', 15, 2
from temporadas t where t.nombre = 'Regreso a clases'
on conflict do nothing;
