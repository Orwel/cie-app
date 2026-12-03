import { buildOgImage, OG_CONTENT_TYPE, OG_SIZE } from '@/lib/og';
import { ARTICULOS, buscarArticulo } from '@/data/blog';
export const runtime = 'edge';
export const alt = 'Artículo del blog de Cielocanto';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return ARTICULOS.map((a) => ({ slug: a.slug }));
}

export default function Image({ params }: { params: { slug: string } }) {
  const a = buscarArticulo(params.slug);
  if (!a) return buildOgImage({ titulo: 'Blog de Cielocanto', etiqueta: 'Blog', emoji: '📖' });
  return buildOgImage({
    etiqueta: `Blog · ${a.etiqueta}`,
    titulo: a.tituloCorto,
    descripcion: a.descripcion,
    datos: [`${a.minutos} min de lectura`],
    emoji: a.emoji,
  });
}
