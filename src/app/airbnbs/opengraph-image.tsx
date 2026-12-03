import { buildOgImage, OG_CONTENT_TYPE, OG_SIZE } from '@/lib/og';
import { AIRBNBS, ANFITRIONA } from '@/data/airbnbs';
export const runtime = 'edge';
export const alt = 'Lofts de Cielocanto en Chapinero';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return buildOgImage({
    etiqueta: `${AIRBNBS.length} lofts disponibles`,
    titulo: 'Explora el edificio: elige tu loft en Chapinero',
    datos: ['Para 2 personas · cocina · wifi', 'Algunos con balcón', `${ANFITRIONA.calificacion.toString().replace('.', ',')} de 5 · ${ANFITRIONA.resenas} reseñas`],
    emoji: '🏢',
  });
}
