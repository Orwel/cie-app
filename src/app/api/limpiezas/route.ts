import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

/**
 * Historial de limpiezas. Protegido con un PIN compartido (LIMPIEZA_PIN) hasta que
 * exista el manejo de usuarios. Lee con la service role key porque la tabla no
 * permite lecturas con la llave pública.
 */
export async function GET(request: Request) {
  const pin = process.env.LIMPIEZA_PIN;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!pin || !serviceKey || !url) {
    return NextResponse.json(
      { error: 'Falta configurar LIMPIEZA_PIN y SUPABASE_SERVICE_ROLE_KEY en el servidor.' },
      { status: 503 }
    );
  }

  if (request.headers.get('x-pin') !== pin) {
    return NextResponse.json({ error: 'PIN incorrecto' }, { status: 401 });
  }

  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

  const { data, error } = await admin
    .from('limpiezas')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const paths = (data ?? []).map((r) => r.video_path).filter(Boolean);
  const firmas = paths.length
    ? await admin.storage.from('limpiezas').createSignedUrls(paths, 60 * 60)
    : { data: [] as { path: string | null; signedUrl: string }[] };

  const urlPorPath = new Map((firmas.data ?? []).map((f) => [f.path, f.signedUrl]));

  return NextResponse.json({
    limpiezas: (data ?? []).map((r) => ({ ...r, video_url: urlPorPath.get(r.video_path) ?? null })),
  });
}
