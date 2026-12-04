'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Bath, BedDouble, Building2, LayoutGrid, Star, Users, X } from 'lucide-react';
import type { AirbnbVista } from '@/lib/airbnb-live';
import { airbnbUrl, nombreCama, slugLoft } from '@/data/airbnbs';
import { foto } from '@/lib/fotos';
import PhotoCarousel from './PhotoCarousel';
import { useLang } from '@/components/i18n/LangProvider';

const FILTROS = [
  { id: 'todos', label: 'Todos', en: 'All', fn: () => true },
  { id: 'balcon', label: 'Con balcón', en: 'With balcony', fn: (a: AirbnbVista) => a.balcon },
  { id: 'wifi', label: 'Wifi ultrarrápido', en: 'Ultra-fast wifi', fn: (a: AirbnbVista) => a.wifiRapido },
  { id: 'top', label: '5 estrellas', en: '5 stars', fn: (a: AirbnbVista) => (a.calificacion ?? 0) >= 4.9 },
] as const;

type FiltroId = (typeof FILTROS)[number]['id'];

const coma = (n: number) => n.toString().replace('.', ',');

function Calificacion({ a }: { a: AirbnbVista }) {
  const { lang, t } = useLang();
  if (!a.calificacion) return <span className="text-xs font-medium text-ambar">{t('Nuevo', 'New')}</span>;
  return (
    <span className="flex items-center gap-1 text-xs text-[#cfcac2]">
      <Star size={12} className="fill-ambar text-ambar" aria-hidden />
      <strong className="text-crema">{lang === 'en' ? a.calificacion : coma(a.calificacion)}</strong> · {a.resenas}
    </span>
  );
}

export default function ListingsExplorer({
  listings,
  vistaInicial = 'fotos',
}: {
  listings: AirbnbVista[];
  vistaInicial?: 'fotos' | 'edificio';
}) {
  const { lang, t } = useLang();
  const cama = (a: AirbnbVista) => nombreCama(a, lang).split(' · ')[0];
  const [filtro, setFiltro] = useState<FiltroId>('todos');
  const [vista, setVista] = useState(vistaInicial);
  const [abierto, setAbierto] = useState<AirbnbVista | null>(null);

  const visibles = useMemo(() => {
    const fn = FILTROS.find((f) => f.id === filtro)!.fn;
    return listings.filter(fn);
  }, [listings, filtro]);

  const pisos = useMemo(() => {
    const keys = Array.from(new Set(listings.map((a) => a.piso))).sort((a, b) => (b ?? -1) - (a ?? -1));
    return keys.map((p) => ({ piso: p, unidades: listings.filter((a) => a.piso === p) }));
  }, [listings]);

  useEffect(() => {
    if (!abierto) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(null);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [abierto]);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label={t('Filtros', 'Filters')}>
          {FILTROS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setFiltro(f.id);
                setVista('fotos');
              }}
              aria-pressed={filtro === f.id && vista === 'fotos'}
              className={`min-h-[40px] shrink-0 rounded-full border px-4 text-sm transition ${
                filtro === f.id && vista === 'fotos'
                  ? 'border-ambar bg-ambar text-[#1a1206]'
                  : 'border-white/15 text-[#cfcac2] hover:border-white/30'
              }`}
            >
              {lang === 'en' ? f.en : f.label}
            </button>
          ))}
        </div>
        <div className="glass flex p-1" role="group" aria-label={t('Vista', 'View')}>
          {(
            [
              ['fotos', t('Fotos', 'Photos'), LayoutGrid],
              ['edificio', t('Edificio', 'Building'), Building2],
            ] as const
          ).map(([v, label, Icon]) => (
            <button
              key={v}
              type="button"
              onClick={() => setVista(v)}
              aria-pressed={vista === v}
              className={`flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 text-sm ${
                vista === v ? 'bg-white/10 text-crema' : 'text-gris'
              }`}
            >
              <Icon size={16} aria-hidden /> {label}
            </button>
          ))}
        </div>
      </div>

      {vista === 'fotos' ? (
        <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {visibles.map((a, i) => (
            <li key={a.airbnbId}>
              <article
                className="group cursor-pointer"
                onClick={() => setAbierto(a)}
                onKeyDown={(e) => e.key === 'Enter' && setAbierto(a)}
              >
                <div className="relative">
                  <PhotoCarousel fotos={a.fotos.slice(0, 8)} alt={a.titulo} prioridad={i < 3} />
                  <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-noche/85 px-3 py-1 font-display text-sm font-semibold text-ambar backdrop-blur">
                    {a.codigo}
                  </span>
                  {a.destacados[0] && (
                    <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-crema/95 px-3 py-1 text-xs font-medium text-[#1a1206]">
                      {a.destacados[0]}
                    </span>
                  )}
                </div>
                <div className="mt-3 flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setAbierto(a)}
                    className="text-left font-display text-[17px] font-semibold leading-snug hover:text-ambar"
                  >
                    {a.titulo.replace(/^\d{3}:?\s*/, '')}
                  </button>
                  <Calificacion a={a} />
                </div>
                <p className="mt-1 text-sm text-gris">
                  {a.zona} · {cama(a)} · {a.huespedes} {t('huéspedes', 'guests')}
                </p>
              </article>
            </li>
          ))}
        </ul>
      ) : (
        <div className="glass flex flex-col gap-3 p-4 sm:p-6">
          {pisos.map(({ piso, unidades }) => (
            <div key={piso ?? 'otros'} className="grid grid-cols-[60px_minmax(0,1fr)] items-center gap-3">
              <span className="label">{piso ? `${t('Piso', 'Floor')} ${piso}` : t('Más', 'More')}</span>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {unidades.map((a) => (
                  <button
                    key={a.airbnbId}
                    type="button"
                    onClick={() => setAbierto(a)}
                    className="group relative h-28 overflow-hidden rounded-xl border border-ambar/40 text-left sm:h-32"
                  >
                    {a.fotos[0] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={foto(a.fotos[0], 480)}
                        alt=""
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover opacity-60 transition group-hover:scale-105 group-hover:opacity-90"
                        onError={(ev) => {
                          const sig = a.fotos[a.fotos.indexOf(a.fotos.find((f) => ev.currentTarget.src.startsWith(f)) ?? '') + 1];
                          if (sig) ev.currentTarget.src = foto(sig, 480);
                          else ev.currentTarget.style.display = 'none';
                        }}
                      />
                    )}
                    <span className="absolute inset-0 bg-gradient-to-t from-noche via-noche/30 to-transparent" />
                    <span className="absolute bottom-2 left-3 font-display text-2xl font-semibold text-ambar-claro">
                      {a.codigo}
                    </span>
                    {a.balcon && (
                      <span className="absolute right-2 top-2 rounded-full bg-noche/80 px-2 py-0.5 text-[10px] text-crema">
                        {t('balcón', 'balcony')}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {abierto && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-6"
          onClick={() => setAbierto(null)}
          role="dialog"
          aria-modal="true"
          aria-label={abierto.titulo}
        >
          <div
            className="max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-t-3xl bg-noche-2 sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative">
              <PhotoCarousel
                fotos={abierto.fotos}
                alt={abierto.titulo}
                ancho={1200}
                className="aspect-[4/3] rounded-b-none sm:aspect-[16/9]"
                prioridad
              />
              <button
                type="button"
                onClick={() => setAbierto(null)}
                aria-label={t('Cerrar', 'Close')}
                className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-noche/85 text-crema backdrop-blur"
              >
                <X size={20} aria-hidden />
              </button>
            </div>
            <div className="grid gap-6 p-5 sm:p-8 md:grid-cols-[minmax(0,1fr)_260px]">
              <div>
                <p className="label">
                  {abierto.codigo} · {abierto.zona.toUpperCase()}
                  {abierto.piso ? ` · ${t('PISO', 'FLOOR')} ${abierto.piso}` : ''}
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold leading-tight sm:text-3xl">
                  {abierto.titulo.replace(/^\d{3}:?\s*/, '')}
                </h2>
                <p className="mt-3 leading-relaxed text-[#cfcac2]">{abierto.resumen}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {abierto.destacados.map((d) => (
                    <span key={d} className="chip">
                      {d}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-3 gap-2 text-sm md:grid-cols-1">
                  <div className="glass flex items-center gap-2 p-3">
                    <BedDouble size={16} className="text-gris" aria-hidden />
                    {cama(abierto)}
                  </div>
                  <div className="glass flex items-center gap-2 p-3">
                    <Users size={16} className="text-gris" aria-hidden />
                    {abierto.huespedes} {t('huéspedes', 'guests')}
                  </div>
                  <div className="glass flex items-center gap-2 p-3">
                    <Bath size={16} className="text-gris" aria-hidden />
                    {abierto.banos} {abierto.banos > 1 ? t('baños', 'baths') : t('baño', 'bath')}
                  </div>
                </div>
                <div className="glass flex items-center justify-between p-3">
                  <span className="text-sm text-gris">{t('Calificación', 'Rating')}</span>
                  <Calificacion a={abierto} />
                </div>
                <a
                  href={airbnbUrl(abierto.airbnbId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ambar"
                >
                  {t('Reservar en Airbnb', 'Book on Airbnb')} <ArrowUpRight size={18} aria-hidden />
                </a>
                <Link href={`/airbnbs/${slugLoft(abierto)}`} className="btn-glass text-sm">
                  {t('Ficha del loft y compartir', 'Loft details and share')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
