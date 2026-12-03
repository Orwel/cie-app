import { buildOgImage, OG_CONTENT_TYPE, OG_SIZE } from '@/lib/og';
import { ARTICULOS } from '@/data/blog';
export const runtime = 'edge';
export const alt = 'Blog de Cielocanto';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return buildOgImage({
    etiqueta: 'Blog',
    titulo: 'Guías para vivir Bogotá desde Chapinero',
    descripcion: 'Apartaestudios, barrio, trabajo remoto, llegada y clima.',
    datos: [`${ARTICULOS.length} guías`],
    emoji: '📖',
  });
}
