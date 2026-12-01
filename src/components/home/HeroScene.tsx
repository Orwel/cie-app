'use client';

import dynamic from 'next/dynamic';

const Building3D = dynamic(() => import('./Building3D'), {
  ssr: false,
  loading: () => null,
});

/** Escena 3D del edificio con un halo ámbar detrás. Carga three.js solo en el navegador. */
export default function HeroScene() {
  return (
    <div className="relative h-[300px] w-full sm:h-[420px] lg:h-[520px]">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[80%] w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(242,165,65,.28),rgba(242,165,65,0)_65%)]" />
      <div className="absolute inset-0">
        <Building3D />
      </div>
    </div>
  );
}
