import type { ReactNode } from 'react';

// Captura mensual de servicios (equipo interno): fuera de Google.
export const metadata = { title: 'Servicios · captura', robots: { index: false, follow: false } };

export default function ServiciosLayout({ children }: { children: ReactNode }) {
  return children;
}
