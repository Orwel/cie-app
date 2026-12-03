import type { ReactNode } from 'react';
import { seo } from '@/lib/seo';

// La página es 'use client': su SEO vive aquí.
export const metadata = seo({
  titulo: 'Local comercial en arriendo en Chapinero, Bogotá',
  tituloSocial: 'Local comercial en Chapinero, cerca de la Zona T',
  descripcion:
    'Local comercial en arriendo en Chapinero, cerca de la Zona T. Ideal para café, showroom, estudio, galería u oficina. Escríbenos por WhatsApp.',
  ruta: '/local',
  etiqueta: 'Local en arriendo',
  datos: ['Ideal para café, showroom, estudio u oficina', 'Pregunta por WhatsApp'],
  imagen: '/local/Local1.jpeg',
});

export default function LocalLayout({ children }: { children: ReactNode }) {
  return children;
}
