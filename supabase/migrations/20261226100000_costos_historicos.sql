-- Costos confiables para reportes de utilidad.
-- 1) Unidades que contiene cada variante (por ejemplo Caja = 12 unidades), para calcular
--    el costo de cada presentación y el stock equivalente en unidades.
-- 2) Costo de cada línea de venta guardado en el momento de la venta. Así, si el costo del
--    producto cambia después, la utilidad de meses anteriores no se altera.
-- Sin aplicar: la base del proyecto está pausada. Requiere 20261225090000_productos_precios_barras.sql.

alter table public.productos
  add column if not exists unidades_variante jsonb not null default '{}'::jsonb;

alter table public.productos drop constraint if exists productos_unidades_variante_objeto;
alter table public.productos
  add constraint productos_unidades_variante_objeto check (jsonb_typeof(unidades_variante) = 'object');

comment on column public.productos.unidades_variante is
  'Unidades base que contiene cada variante, p. ej. {"Caja": 12}. Si falta, vale 1.';

alter table public.venta_items
  add column if not exists costo_unitario numeric(12,2);

comment on column public.venta_items.costo_unitario is
  'Costo de una unidad de la variante vendida al momento de la venta (costo del producto x unidades de la variante).';

create or replace function public.venta_item_costo()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.costo_unitario is null then
    select round(p.costo * coalesce(nullif(p.unidades_variante ->> new.talla, '')::numeric, 1), 2)
      into new.costo_unitario
      from public.productos p
     where p.id = new.producto_id;
  end if;
  return new;
end $$;

revoke execute on function public.venta_item_costo() from public, anon, authenticated;

drop trigger if exists venta_items_costo on public.venta_items;
create trigger venta_items_costo
  before insert on public.venta_items
  for each row execute function public.venta_item_costo();

-- Pendiente cuando la estructura base esté en el repositorio: que resumen_ventas y
-- resumen_productos calculen el costo con coalesce(vi.costo_unitario, p.costo * unidades)
-- en lugar de usar siempre el costo actual del producto.
