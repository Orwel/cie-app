import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Local comercial en arriendo en Chapinero, Bogotá | Cielocanto',
  description:
    'Local comercial en arriendo en Chapinero, cerca de la Zona T. Ideal para café, showroom, estudio, galería u oficina. Escríbenos por WhatsApp.',
  alternates: { canonical: '/local' },
  openGraph: {
    title: 'Local comercial en arriendo en Chapinero',
    description: 'Cerca de la Zona T. Ideal para café, showroom, estudio u oficina.',
    url: '/local',
    type: 'website',
  },
};

export default function LocalLayout({ children }: { children: ReactNode }) {
  return children;
}
