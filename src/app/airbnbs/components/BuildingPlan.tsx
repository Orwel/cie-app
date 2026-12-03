'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Bath, BedDouble, Star, Users } from 'lucide-react';
import { AIRBNBS, ANFITRIONA, airbnbUrl, nombreCama, slugLoft, type Airbnb } from '@/data/airbnbs';

const pisos = Array.from(new Set(AIRBNBS.map((a) => a.piso)))
  .sort((a, b) => (b ?? -1) - (a ?? -1))
  .map((piso) => ({ piso, unidades: AIRBNBS.filter((a) => a.piso === piso) }));

export default function BuildingPlan() {
  const [sel, setSel] = useState<Airbnb>(AIRBNBS[0]);

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:py-10">
      <section className="flex flex-col gap-5">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Explora el edificio</h1>
          <p className="mt-2 max-w-xl text-gris">
            Lofts para 2 personas en un edificio antiguo remodelado de Chapinero, a pasos de la Zona T. Toca una
            ventana para ver el loft.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="chip">
              <Star size={13} className="fill-ambar text-ambar" aria-hidden />
              <strong className="text-crema">{ANFITRIONA.calificacion.toString().replace('.', ',')}</strong> ·{' '}
              {ANFITRIONA.resenas} reseñas
            </span>
            <span className="chip">{ANFITRIONA.respuesta}</span>
          </div>
        </div>

        <div className="glass flex flex-col gap-3 p-4 sm:p-6">
          {pisos.map(({ piso, unidades }) => (
            <div key={piso ?? 'otros'} className="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
              <span className="label">{piso ? `Piso ${piso}` : 'Más lofts'}</span>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {unidades.map((a) => {
                  const activo = sel.codigo === a.codigo;
                  return (
                    <button
                      key={a.codigo}
                      type="button"
                      onClick={() => setSel(a)}
                      aria-pressed={activo}
                      className={`group relative flex min-h-[88px] flex-col justify-between rounded-xl border p-3 text-left transition ${
                        activo
                          ? 'border-ambar bg-ambar text-[#1a1206] shadow-[0_0_40px_-8px_rgba(242,165,65,.6)]'
                          : 'border-ambar/50 bg-ambar/[0.12] text-ambar-claro hover:bg-ambar/20'
                      }`}
                    >
                      <span className="font-display text-xl font-semibold">{a.codigo}</span>
                      <span className={`text-[11px] ${activo ? 'text-[#3a2a10]' : 'text-gris'}`}>
                        {nombreCama(a)}
                        {a.balcon ? ' · balcón' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      <aside className="glass flex flex-col gap-4 bg-noche-2 p-5 lg:sticky lg:top-24 lg:self-start" aria-live="polite">
        <div className="relative flex aspect-[16/10] items-end overflow-hidden rounded-2xl bg-[#2b2419] p-3">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(242,165,65,.35),transparent_60%)]" />
          <span className="relative font-display text-6xl font-bold text-ambar/90">{sel.codigo}</span>
        </div>
        <p className="label">
          {sel.piso ? `PISO ${sel.piso}` : 'CHAPINERO'}
          {sel.favorito ? ' · FAVORITO ENTRE HUÉSPEDES' : ''}
        </p>
        <h2 className="-mt-2 font-display text-2xl font-semibold leading-tight">{sel.titulo}</h2>
        <p className="text-sm leading-relaxed text-[#cfcac2]">{sel.descripcion}</p>
        <div className="grid grid-cols-3 gap-2 text-sm">
          <div className="glass p-3">
            <BedDouble size={16} className="text-gris" aria-hidden />
            <p className="mt-1 font-medium">{nombreCama(sel).split(' · ')[0]}</p>
          </div>
          <div className="glass p-3">
            <Users size={16} className="text-gris" aria-hidden />
            <p className="mt-1 font-medium">{sel.huespedes} huéspedes</p>
          </div>
          <div className="glass p-3">
            <Bath size={16} className="text-gris" aria-hidden />
            <p className="mt-1 font-medium">
              {sel.banos} baño{sel.banos > 1 ? 's' : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {sel.calificacion && (
            <span className="chip text-crema">
              <Star size={13} className="fill-ambar text-ambar" aria-hidden />
              {sel.calificacion.toString().replace('.', ',')} · {sel.resenas} reseñas
            </span>
          )}
          {sel.destacados.map((d) => (
            <span key={d} className="chip">
              {d}
            </span>
          ))}
        </div>
        <a href={airbnbUrl(sel.airbnbId)} target="_blank" rel="noopener noreferrer" className="btn-ambar mt-1">
          Ver fotos y reservar en Airbnb <ArrowUpRight size={18} aria-hidden />
        </a>
        <Link href={`/airbnbs/${slugLoft(sel)}`} className="btn-glass -mt-1 text-sm">
          Ficha del loft y compartir
        </Link>
      </aside>
    </div>
  );
}
