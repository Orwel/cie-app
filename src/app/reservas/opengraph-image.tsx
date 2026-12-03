import { buildOgImage, OG_CONTENT_TYPE, OG_SIZE } from '@/lib/og';

export const runtime = 'edge';
export const alt = 'Reserva de lavadora en Cielocanto';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return buildOgImage({
    etiqueta: 'Para huéspedes',
    titulo: 'Reserva tu turno de lavadora',
    descripcion: 'Elige día y hora desde el celular.',
    emoji: '🧺',
  });
}
