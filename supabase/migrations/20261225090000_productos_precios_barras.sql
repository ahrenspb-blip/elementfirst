-- Precio por variante (por ejemplo «Unidad» S/ 2 y «Caja x12» S/ 20) y código de barras por producto.
-- Solo agrega columnas, una restricción y un índice; no borra nada.
alter table public.productos add column if not exists precios_variante jsonb not null default '{}'::jsonb;
alter table public.productos add column if not exists codigo_barras text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'productos_precios_variante_objeto') then
    alter table public.productos add constraint productos_precios_variante_objeto
      check (jsonb_typeof(precios_variante) = 'object');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'productos_codigo_barras_formato') then
    alter table public.productos add constraint productos_codigo_barras_formato
      check (codigo_barras is null or codigo_barras ~ '^[0-9A-Za-z-]{4,32}$');
  end if;
end $$;

create unique index if not exists productos_codigo_barras_unico
  on public.productos (codigo_barras) where codigo_barras is not null;

comment on column public.productos.precios_variante is 'Precio por valor de variante, por ejemplo {"Unidad": 2.5, "Caja x12": 27}. Si falta un valor se usa productos.precio.';
comment on column public.productos.codigo_barras is 'Código de barras (EAN/UPC u otro) para vender escaneando. Si falta, se busca por SKU.';
