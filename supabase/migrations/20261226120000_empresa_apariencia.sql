-- Apariencia de la empresa: color principal y tipografía que ven todos los usuarios.
-- Se edita desde Configuración → Apariencia del sistema (solo el super admin, por la política
-- de actualización que ya tiene la tabla empresa). Vacío = la apariencia original de APB ERP.
alter table public.empresa add column if not exists apariencia jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'empresa_apariencia_valida') then
    alter table public.empresa add constraint empresa_apariencia_valida check (
      jsonb_typeof(apariencia) = 'object'
      and pg_column_size(apariencia) < 512
      and (apariencia->>'color' is null or apariencia->>'color' ~ '^#[0-9A-Fa-f]{6}$')
      and (apariencia->>'fuente' is null or apariencia->>'fuente' in ('jakarta', 'dmsans', 'manrope', 'nunito', 'source', 'lexend'))
    );
  end if;
end $$;
