-- ============================================================================
-- Servicios públicos v2: captura mensual (Álvaro), cálculo y cobro por arrendatario
-- ============================================================================
-- Ejecutar en el SQL Editor de Supabase del proyecto de cie-app.
--
-- Principios:
--   * Nada se sobrescribe. Las tablas de datos solo aceptan INSERT; un trigger
--     rechaza UPDATE y DELETE. Una corrección es una fila nueva que apunta a la
--     anterior con `reemplaza_id` y dice por qué (`motivo_correccion`). La
--     versión vigente es la que nadie reemplaza.
--   * Cada acción queda en `sp_auditoria` (quién, cuándo, antes y después).
--   * Nadie lee ni escribe con la llave pública: todo pasa por /api/servicios
--     con la service role key (SUPABASE_SERVICE_ROLE_KEY) y un PIN por rol.
--   * Las fotos van a un bucket privado y se muestran con URLs firmadas.
--
-- Las tablas de la migración 001 (meter_readings, utility_invoices, ...) nunca se
-- usaron. Se dejan como estaban, pero se les quitan las políticas públicas.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Cerrar lo que la migración 001 dejó abierto
-- ---------------------------------------------------------------------------
update storage.buckets set public = false where id = 'servicios-publicos';
drop policy if exists "Public Access for SELECT" on storage.objects;
drop policy if exists "Public Access for INSERT" on storage.objects;

do $$
declare t text; p record;
begin
  foreach t in array array['units','meter_groups','meter_group_units','meter_readings',
                           'utility_invoices','invoice_charges','invoice_allocations'] loop
    if to_regclass('public.' || t) is not null then
      for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
        execute format('drop policy if exists %I on public.%I', p.policyname, t);
      end loop;
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Catálogo: arrendatarios, cuentas de servicio y submedidores
-- ---------------------------------------------------------------------------
create table if not exists public.sp_arrendatarios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  nit text,
  local text not null,                 -- "Local 3"
  inmueble text not null,              -- "Edificio Elisa, Cra 15 #76-18"
  contrato text,                       -- "N.75 del 30-ene-2026, cláusula 9"
  creado_en timestamptz not null default now()
);

create table if not exists public.sp_cuentas (
  id uuid primary key default gen_random_uuid(),
  servicio text not null check (servicio in ('ENERGIA', 'AGUA', 'GAS')),
  proveedor text not null,             -- "Enel", "Acueducto EAAB", "Vanti"
  numero_cuenta text not null unique,
  unidad text not null,                -- "kWh", "m³"
  medidor_proveedor text,              -- serial del medidor de la empresa
  inmueble text not null,
  orden int not null default 0,
  creado_en timestamptz not null default now()
);

create table if not exists public.sp_submedidores (
  id uuid primary key default gen_random_uuid(),
  cuenta_id uuid not null references public.sp_cuentas(id),
  nombre text not null,                -- "Local 3 · Mi Dulce Jesús Mío"
  arrendatario_id uuid references public.sp_arrendatarios(id),  -- null = área común / propietario
  serial text,
  lectura_inicial numeric(14, 3),      -- primera lectura conocida (si no hay historial)
  lectura_inicial_fecha date,
  instrucciones text,                  -- lo que hay que saber al leerlo
  orden int not null default 0,
  creado_en timestamptz not null default now()
);

-- Regla de reparto por cuenta, versionada: rige desde `vigente_desde` (YYYY-MM-01).
-- regla = {
--   "resto": "PROPIETARIO" | "<arrendatario_id>",        -- dueño del consumo que no mide ningún submedidor
--   "aseo": { "<arrendatario_id>": 50 },                 -- % del aseo para cada arrendatario (resto: propietario)
--   "fijos": "PROPIETARIO" | "PROPORCIONAL" | { "<arrendatario_id>": pct },
--   "remanente": "PROPIETARIO" | "PROPORCIONAL" | { "<arrendatario_id>": pct }
-- }
create table if not exists public.sp_reglas (
  id uuid primary key default gen_random_uuid(),
  cuenta_id uuid not null references public.sp_cuentas(id),
  vigente_desde date not null,
  regla jsonb not null,
  nota text,
  registrado_por text not null,
  registrado_en timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. Datos del mes (solo INSERT; correcciones con reemplaza_id)
-- ---------------------------------------------------------------------------
create table if not exists public.sp_facturas (
  id uuid primary key default gen_random_uuid(),
  cuenta_id uuid not null references public.sp_cuentas(id),
  periodo date not null,               -- mes al que se cobra (YYYY-MM-01)
  periodo_desde date,                  -- periodo facturado según la factura
  periodo_hasta date,
  valor_total numeric(14, 2) not null check (valor_total >= 0),
  consumo_total numeric(14, 3) not null check (consumo_total >= 0),
  valor_unitario numeric(14, 4),       -- precio por unidad impreso en la factura (opcional)
  cargos_fijos numeric(14, 2) not null default 0 check (cargos_fijos >= 0),
  aseo numeric(14, 2) not null default 0 check (aseo >= 0),
  fecha_vencimiento date,
  foto_path text not null,
  foto_sha256 text,                    -- huella del archivo original del teléfono
  foto_tomada_en timestamptz,
  notas text,
  reemplaza_id uuid references public.sp_facturas(id),
  motivo_correccion text,
  registrado_por text not null,
  registrado_en timestamptz not null default now(),
  check (reemplaza_id is null or motivo_correccion is not null)
);
create unique index if not exists sp_facturas_una_correccion on public.sp_facturas (reemplaza_id) where reemplaza_id is not null;
create index if not exists sp_facturas_cuenta_periodo on public.sp_facturas (cuenta_id, periodo);

create table if not exists public.sp_lecturas (
  id uuid primary key default gen_random_uuid(),
  submedidor_id uuid not null references public.sp_submedidores(id),
  periodo date not null,
  lectura_anterior numeric(14, 3) not null check (lectura_anterior >= 0),
  lectura_anterior_origen text not null check (lectura_anterior_origen in ('HISTORIAL', 'INICIAL', 'MANUAL')),
  lectura_actual numeric(14, 3) not null check (lectura_actual >= 0),
  foto_path text not null,
  foto_sha256 text,
  foto_tomada_en timestamptz,
  notas text,
  reemplaza_id uuid references public.sp_lecturas(id),
  motivo_correccion text,
  registrado_por text not null,
  registrado_en timestamptz not null default now(),
  check (reemplaza_id is null or motivo_correccion is not null)
);
create unique index if not exists sp_lecturas_una_correccion on public.sp_lecturas (reemplaza_id) where reemplaza_id is not null;
create index if not exists sp_lecturas_submedidor_periodo on public.sp_lecturas (submedidor_id, periodo);

-- ABONO: el arrendatario le paga al propietario (Bancolombia).
-- PAGO_FACTURA: el arrendatario pagó la factura completa directo a la empresa;
--               se le abona el total y queda debiendo solo su parte.
create table if not exists public.sp_pagos (
  id uuid primary key default gen_random_uuid(),
  arrendatario_id uuid not null references public.sp_arrendatarios(id),
  tipo text not null check (tipo in ('ABONO', 'PAGO_FACTURA')),
  factura_id uuid references public.sp_facturas(id),
  periodo date,
  fecha date not null,
  valor numeric(14, 2) not null check (valor >= 0),   -- 0 en una corrección = anulado
  medio text,
  referencia text,
  foto_path text,
  foto_sha256 text,
  notas text,
  reemplaza_id uuid references public.sp_pagos(id),
  motivo_correccion text,
  registrado_por text not null,
  registrado_en timestamptz not null default now(),
  check (reemplaza_id is null or motivo_correccion is not null)
);
create unique index if not exists sp_pagos_una_correccion on public.sp_pagos (reemplaza_id) where reemplaza_id is not null;

create table if not exists public.sp_auditoria (
  id bigint generated always as identity primary key,
  en timestamptz not null default now(),
  actor text not null,                 -- "captura: Álvaro" / "admin"
  accion text not null,                -- CREAR / CORREGIR / CONFIGURAR
  tabla text not null,
  registro_id uuid,
  antes jsonb,
  despues jsonb,
  user_agent text
);
create index if not exists sp_auditoria_en on public.sp_auditoria (en desc);

-- ---------------------------------------------------------------------------
-- 4. Inmutabilidad: nadie actualiza ni borra (ni siquiera la service role)
-- ---------------------------------------------------------------------------
create or replace function public.sp_inmutable() returns trigger language plpgsql as $$
begin
  raise exception 'La tabla % es de solo inserción: registra una corrección en vez de modificar o borrar.', tg_table_name;
end $$;

do $$
declare t text;
begin
  foreach t in array array['sp_arrendatarios','sp_cuentas','sp_submedidores','sp_reglas',
                           'sp_facturas','sp_lecturas','sp_pagos','sp_auditoria'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_inmutable', t);
    execute format('create trigger %I before update or delete on public.%I for each row execute function public.sp_inmutable()', t || '_inmutable', t);
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
-- Sin políticas: la llave pública (anon) no ve ni escribe nada. Solo el servidor.

-- ---------------------------------------------------------------------------
-- 5. Bucket privado para las fotos (facturas, submedidores, comprobantes)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('servicios-evidencia', 'servicios-evidencia', false, 10485760,
        array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;
-- Sin políticas en storage.objects para este bucket: sube y lee solo la service role.

-- ---------------------------------------------------------------------------
-- 6. Datos reales: Local 3, Edificio Elisa
-- ---------------------------------------------------------------------------
insert into public.sp_arrendatarios (id, nombre, local, inmueble, contrato) values
  ('3d0c3c1e-0000-4000-8000-000000000003', 'Mi Dulce Jesús Mío S.A.S.', 'Local 3',
   'Edificio Elisa, Cra 15 #76-18, Bogotá', 'Contrato N.75 del 30-ene-2026, cláusula 9')
on conflict (id) do nothing;

insert into public.sp_cuentas (id, servicio, proveedor, numero_cuenta, unidad, medidor_proveedor, inmueble, orden) values
  ('5c000000-0000-4000-8000-000000000001', 'ENERGIA', 'Enel', '0521937-7', 'kWh', '019-56252009', 'Edificio Elisa, Cra 15 #76-18', 1),
  ('5c000000-0000-4000-8000-000000000002', 'AGUA', 'Acueducto EAAB', '11527301', 'm³', null, 'Edificio Elisa, Cra 15 #76-18', 2),
  ('5c000000-0000-4000-8000-000000000003', 'GAS', 'Vanti', '64211690', 'm³', '010620200003686311', 'Edificio Elisa, Cra 15 #76-18 (LOC 01)', 3)
on conflict (id) do nothing;

-- Submedidores internos (cláusula novena del contrato N.75).
-- Punto de partida: lecturas de JD (agua 141,307 m³ el 6-dic-2026; luz 17.515,20 kWh el 7-dic-2026).
-- Las de instalación (luz 6.992,16 el 26-abr-2025; agua 6,934 el 10-mar-2025) quedan como referencia.
--   luz: el submedidor 23016595 mide el consumo del Local 3; el resto son áreas comunes.
--   agua: el submedidor AWA mide el consumo del PROPIETARIO; el resto es del Local 3.
--   gas: sin submedidor; la cuenta es del local.
insert into public.sp_submedidores (id, cuenta_id, nombre, arrendatario_id, serial, lectura_inicial, lectura_inicial_fecha, instrucciones, orden) values
  ('5d000000-0000-4000-8000-000000000001', '5c000000-0000-4000-8000-000000000001', 'Submedidor Local 3 (luz)',
   '3d0c3c1e-0000-4000-8000-000000000003', '23016595', 17515.20, '2026-12-07',
   'Trifásico Xtreme DTS5558. La pantalla va rotando: espera a que salga el total en kWh y toma la foto en ese momento.', 1),
  ('5d000000-0000-4000-8000-000000000002', '5c000000-0000-4000-8000-000000000002', 'Submedidor propietario (agua, AWA)',
   null, null, 141.307, '2026-12-06',
   'Mide lo del propietario. Los dígitos negros son m³ y los rojos son litros: si ves 6 en negro y 934 en rojo, escribe 6,934.', 1)
on conflict (id) do nothing;

-- Reglas iniciales: la arrendataria paga su consumo al precio por unidad de cada
-- factura y el 50 % del aseo. Rigen desde el contrato (01-feb-2026).
insert into public.sp_reglas (cuenta_id, vigente_desde, regla, nota, registrado_por)
select c.id, date '2026-02-01', r.regla, 'Contrato N.75, cláusula novena', 'migración 003'
from public.sp_cuentas c
join (values
  ('5c000000-0000-4000-8000-000000000001'::uuid, '{"resto":"PROPIETARIO","aseo":{"3d0c3c1e-0000-4000-8000-000000000003":50},"fijos":"PROPIETARIO","remanente":"PROPIETARIO"}'::jsonb),
  ('5c000000-0000-4000-8000-000000000002'::uuid, '{"resto":"3d0c3c1e-0000-4000-8000-000000000003","aseo":{"3d0c3c1e-0000-4000-8000-000000000003":50},"fijos":"PROPIETARIO","remanente":"PROPIETARIO"}'::jsonb),
  ('5c000000-0000-4000-8000-000000000003'::uuid, '{"resto":"3d0c3c1e-0000-4000-8000-000000000003","aseo":{"3d0c3c1e-0000-4000-8000-000000000003":50},"fijos":"PROPORCIONAL","remanente":"PROPORCIONAL"}'::jsonb)
) as r(cuenta_id, regla) on r.cuenta_id = c.id
where not exists (select 1 from public.sp_reglas x where x.cuenta_id = c.id);
