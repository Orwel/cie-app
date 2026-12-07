-- ============================================================================
-- Servicios públicos: facturas que llegan solas (PDF o correo) y lecturas con fecha
-- ============================================================================
-- Ejecutar después de 003_servicios_captura.sql, en el SQL Editor de Supabase.
--
--   * sp_facturas: número de factura, desglose (acueducto, alcantarillado, intereses,
--     financiación…), quién asume los intereses, de dónde vino (MANUAL/PDF/CORREO),
--     total a pagar y saldo anterior impresos, y los avisos del lector de PDF.
--   * sp_lecturas: fecha de la lectura. Con ella el consumo de cada submedidor se
--     calcula en el mismo periodo de la factura (interpolando por días entre fotos).
--   * Reglas nuevas (cláusula novena): agua → alcantarillado 50/50 y acueducto por m³;
--     gas → la financiación de la instalación no se le cobra al local.
-- ============================================================================

alter table public.sp_facturas add column if not exists numero_factura text;
alter table public.sp_facturas add column if not exists componentes jsonb;
alter table public.sp_facturas add column if not exists intereses_a_cargo text;
alter table public.sp_facturas add column if not exists origen text not null default 'MANUAL'
  check (origen in ('MANUAL', 'PDF', 'CORREO'));
alter table public.sp_facturas add column if not exists total_a_pagar numeric(14, 2);
alter table public.sp_facturas add column if not exists saldo_anterior numeric(14, 2);
alter table public.sp_facturas add column if not exists avisos_lector jsonb;
create index if not exists sp_facturas_numero on public.sp_facturas (cuenta_id, numero_factura);

alter table public.sp_lecturas add column if not exists fecha_lectura date;

insert into public.sp_reglas (cuenta_id, vigente_desde, regla, nota, registrado_por) values
  ('5c000000-0000-4000-8000-000000000002', date '2026-02-01',
   '{"resto":"3d0c3c1e-0000-4000-8000-000000000003","aseo":{"3d0c3c1e-0000-4000-8000-000000000003":50},"fijos":"PROPIETARIO","remanente":"PROPIETARIO","componentes":{"alcantarillado":{"3d0c3c1e-0000-4000-8000-000000000003":50}}}'::jsonb,
   'Cláusula novena: acueducto por m³ al precio de la factura, alcantarillado 50/50', 'migración 004'),
  ('5c000000-0000-4000-8000-000000000003', date '2026-02-01',
   '{"resto":"3d0c3c1e-0000-4000-8000-000000000003","aseo":{"3d0c3c1e-0000-4000-8000-000000000003":50},"fijos":"PROPORCIONAL","remanente":"PROPORCIONAL","componentes":{"financiacion":"PROPIETARIO"}}'::jsonb,
   'Gas 100 % del local, sin la financiación de la instalación', 'migración 004');
