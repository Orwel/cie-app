import type { Metadata } from 'next';

/**
 * SEO de toda página pública. Úsalo SIEMPRE al crear una página nueva:
 *
 *   export const metadata = seo({
 *     titulo: 'Título para Google (60 caracteres aprox.)',
 *     descripcion: 'Resumen para Google y WhatsApp (150 caracteres aprox.)',
 *     ruta: '/la-ruta',
 *     etiqueta: 'Guía', emoji: '🏙️',          // miniatura de WhatsApp
 *   });
 *
 * Con eso la página queda con título, descripción, canonical, Open Graph y una
 * miniatura contextual (ruta /og) sin crear archivos extra. El sitemap la
 * encuentra solo (src/app/sitemap.ts) y `npm run build` falla si una página
 * pública no tiene metadata (scripts/check-seo.mjs).
 *
 * Para una página interna del equipo usa `privada: true` (noindex) o agrega su
 * ruta a RUTAS_PRIVADAS.
 */

/** Rutas del equipo: fuera del sitemap y sin exigir SEO. */
export const RUTAS_PRIVADAS = ['/admin', '/api', '/limpieza', '/metrics', '/local1a', '/local1b', '/local3', '/og', '/arriendos/pliego'];

export type SeoInput = {
  /** Título para Google. Se le agrega « | Cielocanto». */
  titulo: string;
  descripcion: string;
  /** Ruta de la página: «/blog/mi-articulo». */
  ruta: string;
  /** Título corto para WhatsApp y la miniatura (por defecto, `titulo`). */
  tituloSocial?: string;
  /** Línea en píldora sobre el título de la miniatura: «Blog», «Loft 401»… */
  etiqueta?: string;
  emoji?: string;
  /** Hasta 3 datos cortos con viñeta en la miniatura. */
  datos?: string[];
  /** Foto para la miniatura: ruta de /public («/local/Local1.jpeg») o foto de Airbnb (a0.muscache.com). */
  imagen?: string;
  tipo?: 'website' | 'article';
  publicado?: string;
  modificado?: string;
  /** Página interna: noindex y fuera del sitemap. */
  privada?: boolean;
};

function recortar(texto: string, max: number) {
  const limpio = texto.replace(/\s+/g, ' ').trim();
  return limpio.length > max ? `${limpio.slice(0, max - 1).trimEnd()}…` : limpio;
}

/** URL de la miniatura. Todo va en la query: si cambia el texto, cambia la URL y WhatsApp no usa la vieja. */
export function ogPath(
  input: Pick<SeoInput, 'titulo'> &
    Partial<Pick<SeoInput, 'tituloSocial' | 'descripcion' | 'etiqueta' | 'emoji' | 'datos' | 'imagen'>>
) {
  const q = new URLSearchParams();
  q.set('t', recortar(input.tituloSocial ?? input.titulo, 110));
  if (input.etiqueta) q.set('e', input.etiqueta);
  if (input.descripcion && !input.imagen) q.set('d', recortar(input.descripcion, 160));
  for (const d of input.datos ?? []) if (d) q.append('m', recortar(d, 60));
  if (input.emoji) q.set('x', input.emoji);
  if (input.imagen) q.set('i', input.imagen);
  return `/og?${q.toString()}`;
}

export function seo(input: SeoInput): Metadata {
  const social = input.tituloSocial ?? input.titulo;
  const imagen = { url: ogPath(input), width: 1200, height: 630, alt: social };
  return {
    title: `${input.titulo} | Cielocanto`,
    description: input.descripcion,
    alternates: { canonical: input.ruta },
    robots: input.privada ? { index: false, follow: false } : undefined,
    openGraph: {
      title: social,
      description: input.descripcion,
      url: input.ruta,
      siteName: 'Cielocanto',
      locale: 'es_CO',
      type: input.tipo ?? 'website',
      images: [imagen],
      ...(input.tipo === 'article'
        ? { publishedTime: input.publicado, modifiedTime: input.modificado ?? input.publicado }
        : {}),
    },
    twitter: { card: 'summary_large_image', title: social, description: input.descripcion, images: [imagen.url] },
  };
}
