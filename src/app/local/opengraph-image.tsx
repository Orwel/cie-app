import { buildOgImage, OG_CONTENT_TYPE, OG_SIZE } from '@/lib/og';

export const runtime = 'edge';
export const alt = 'Local comercial en arriendo en Chapinero';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image() {
  const foto = await fetch(new URL('../../../public/local/Local1.jpeg', import.meta.url)).then((r) => r.arrayBuffer());
  return buildOgImage({
    etiqueta: 'Local en arriendo',
    titulo: 'Local comercial en Chapinero, cerca de la Zona T',
    datos: ['Ideal para café, showroom, estudio u oficina', 'Pregunta por WhatsApp'],
    foto,
  });
}
