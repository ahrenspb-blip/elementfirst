-- APB ERP genérico: cada negocio decide si sus productos tienen variantes
-- (talla, presentación, color, medida…) y cómo se llaman.
-- Sin variantes, la app guarda todo en un único valor «Única».
-- Solo agrega columnas y una restricción; no borra nada.
alter table public.empresa add column if not exists usa_variantes boolean not null default true;
alter table public.empresa add column if not exists variante_nombre text not null default 'Talla';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'empresa_variante_nombre') then
    alter table public.empresa add constraint empresa_variante_nombre
      check (char_length(btrim(variante_nombre)) between 1 and 20);
  end if;
end $$;

comment on column public.empresa.usa_variantes is 'Si es falso, cada producto tiene un solo stock por almacén (valor «Única»).';
comment on column public.empresa.variante_nombre is 'Nombre visible de la variante: Talla, Presentación, Color, etc.';
