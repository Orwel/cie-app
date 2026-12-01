-- Registro de limpiezas de los Airbnbs (checklist abierto, sin usuarios).
-- Ejecutar en el SQL Editor de Supabase del proyecto de cie-app.

create table if not exists public.limpiezas (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  empleada text not null,
  airbnb text not null,
  iniciado_at timestamptz not null,
  finalizado_at timestamptz not null default now(),
  -- [{ "paso": "cama-lavar", "items": ["quitar", ...], "hecho_at": "2026-12-01T15:02:00Z" }, ...]
  pasos jsonb not null default '[]'::jsonb,
  ropa_estado text check (ropa_estado in ('lista', 'remojo')),
  notas text,
  video_path text not null,
  user_agent text
);

create index if not exists limpiezas_created_at_idx on public.limpiezas (created_at desc);

alter table public.limpiezas enable row level security;

-- Cualquiera puede registrar una limpieza (el sistema es abierto)...
drop policy if exists "limpiezas_insert_anon" on public.limpiezas;
create policy "limpiezas_insert_anon" on public.limpiezas
  for insert to anon, authenticated
  with check (true);

-- ...pero nadie puede leerlas con la llave pública: el historial se lee desde
-- /api/limpiezas con la service role key (SUPABASE_SERVICE_ROLE_KEY) y un PIN.

-- Bucket privado para los videos.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('limpiezas', 'limpiezas', false, 52428800, array['video/mp4', 'video/quicktime', 'video/webm', 'video/3gpp'])
on conflict (id) do nothing;

drop policy if exists "limpiezas_video_upload" on storage.objects;
create policy "limpiezas_video_upload" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'limpiezas');
