import type { ReactNode } from 'react';

// Herramientas del equipo de limpieza: fuera de Google.
export const metadata = { robots: { index: false, follow: false } };

export default function LimpiezaLayout({ children }: { children: ReactNode }) {
  return children;
}
