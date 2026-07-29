-- ============================================================
--  Migración v3 — precio, fecha de entrega
--  Ejecutar en el SQL Editor DESPUÉS de la migración v2.
--  Es incremental: NO borra datos, solo agrega columnas.
-- ============================================================

-- Precio por producto (en pesos, permite centavos)
alter table productos
  add column if not exists precio numeric(10,2) not null default 0;

-- Fecha de entrega en el apartado
alter table apartados
  add column if not exists fecha_entrega date;

-- Índice para buscar rápido los pedidos por fecha de entrega
create index if not exists idx_apartados_entrega on apartados(fecha_entrega);

-- ---------- Actualizar la función de apartar para recibir la fecha ----------
create or replace function apartar_producto(
  p_producto_id   uuid,
  p_cantidad      int,
  p_personalizado text,
  p_cliente       text,
  p_fecha_entrega date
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

  insert into apartados (producto_id, cantidad, personalizado, cliente, fecha_entrega)
  values (p_producto_id, p_cantidad,
          nullif(trim(p_personalizado), ''), nullif(trim(p_cliente), ''),
          p_fecha_entrega)
  returning id into v_apartado_id;

  return v_apartado_id;
end; $$;

-- La versión vieja de apartar_producto (con 4 parámetros) se elimina para
-- que no quede ambigüedad entre las dos firmas.
drop function if exists apartar_producto(uuid, int, text, text);
