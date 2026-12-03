import { buildOgImage, OG_CONTENT_TYPE, OG_SIZE } from '@/lib/og';
import { AIRBNBS, buscarLoftPorSlug, nombreCama, slugLoft } from '@/data/airbnbs';
export const runtime = 'edge';
export const alt = 'Loft de Cielocanto en Chapinero';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return AIRBNBS.map((a) => ({ codigo: slugLoft(a) }));
}

export default function Image({ params }: { params: { codigo: string } }) {
  const l = buscarLoftPorSlug(params.codigo);
  if (!l) return buildOgImage({ titulo: 'Lofts en Chapinero', etiqueta: 'Cielocanto', emoji: '🏢' });
  const cal = l.calificacion ? `${l.calificacion.toString().replace('.', ',')} de 5 · ${l.resenas} reseñas en Airbnb` : '';
  return buildOgImage({
    etiqueta: /^\d+$/.test(l.codigo) ? `Loft ${l.codigo}` : 'Loft',
    titulo: l.titulo,
    datos: [`${l.huespedes} huéspedes · cama ${nombreCama(l).split(' · ')[0].toLowerCase()}${l.balcon ? ' · balcón' : ''}`, l.destacados.slice(0, 2).join(' · '), cal],
    emoji: l.balcon ? '🌇' : '🛋️',
  });
}
