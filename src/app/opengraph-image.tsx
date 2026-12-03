import { buildOgImage, OG_CONTENT_TYPE, OG_SIZE } from '@/lib/og';
import { ANFITRIONA } from '@/data/airbnbs';
export const runtime = 'edge';
export const alt = 'Cielocanto: apartaestudios en Chapinero, Bogotá';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return buildOgImage({
    etiqueta: 'Apartaestudios en Bogotá',
    titulo: 'Apartaestudios en Chapinero, a pasos de la Zona T',
    descripcion: 'Estudios para 2 personas con cocina, zona de trabajo y wifi. Por semanas o por meses.',
    datos: [`${ANFITRIONA.calificacion.toString().replace('.', ',')} de 5 · ${ANFITRIONA.resenas} reseñas en Airbnb`, 'A 5 min a pie de Atlantis Plaza'],
    emoji: '🌇',
  });
}
