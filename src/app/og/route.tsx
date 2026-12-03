import { buildOgImage } from '@/lib/og';

/**
 * Miniatura contextual a partir de la query (la arma `ogPath` de src/lib/seo.ts):
 * t título · e etiqueta · d descripción · m datos (hasta 3) · x emoji · i foto.
 */
export const runtime = 'edge';

/** Solo fotos del propio sitio o de Airbnb: la ruta no debe servir de proxy a cualquier URL. */
function fotoPermitida(i: string | null, origen: string): string | undefined {
  if (!i) return undefined;
  if (i.startsWith('/') && !i.startsWith('//')) return new URL(i, origen).toString();
  try {
    const u = new URL(i);
    if (u.protocol === 'https:' && u.hostname === 'a0.muscache.com') {
      // El CDN de Airbnb solo acepta ciertos anchos.
      u.searchParams.set('im_w', '720');
      return u.toString();
    }
  } catch {
    /* URL inválida */
  }
  return undefined;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = url.searchParams;
  return buildOgImage({
    titulo: q.get('t') ?? 'Cielocanto',
    etiqueta: q.get('e') ?? undefined,
    descripcion: q.get('d') ?? undefined,
    datos: q.getAll('m').slice(0, 3),
    emoji: q.get('x') ? Array.from(q.get('x')!).slice(0, 4).join('') : undefined,
    foto: fotoPermitida(q.get('i'), url.origin),
  });
}
