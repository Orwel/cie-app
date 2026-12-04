'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { foto } from '@/lib/fotos';
import { useLang } from '@/components/i18n/LangProvider';

/** Carrusel de fotos deslizable (dedo en móvil, flechas en escritorio). */
export default function PhotoCarousel({
  fotos,
  alt,
  ancho = 720,
  className = 'aspect-[4/3]',
  prioridad = false,
}: {
  fotos: string[];
  alt: string;
  ancho?: number;
  className?: string;
  prioridad?: boolean;
}) {
  const { t } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const [rotas, setRotas] = useState<string[]>([]);
  // Si Airbnb retiró una foto, se oculta sola en vez de verse rota.
  const lista = fotos.filter((f) => !rotas.includes(f));

  // Las fotos que fallaron antes de que React cargara no disparan onError: se revisan al montar.
  useEffect(() => {
    const malas: string[] = [];
    ref.current?.querySelectorAll('img').forEach((img) => {
      if (img.complete && img.naturalWidth === 0) malas.push(img.dataset.src ?? '');
    });
    if (malas.length) setRotas((r) => [...r, ...malas]);
  }, []);

  const ir = (i: number, ev?: React.MouseEvent) => {
    ev?.stopPropagation();
    ev?.preventDefault();
    const el = ref.current;
    if (!el) return;
    const n = Math.max(0, Math.min(lista.length - 1, i));
    el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' });
  };

  if (lista.length === 0) {
    return <div className={`${className} rounded-2xl bg-noche-3`} />;
  }

  return (
    <div className={`group relative overflow-hidden rounded-2xl bg-noche-3 ${className}`}>
      <div
        ref={ref}
        className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto"
        onScroll={(e) => {
          const el = e.currentTarget;
          setIdx(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {lista.map((f, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={f}
            src={foto(f, ancho)}
            data-src={f}
            alt={`${alt} · foto ${i + 1}`}
            loading={prioridad && i === 0 ? 'eager' : 'lazy'}
            decoding="async"
            className="h-full w-full shrink-0 snap-center object-cover"
            draggable={false}
            onError={() => setRotas((r) => [...r, f])}
          />
        ))}
      </div>

      {lista.length > 1 && (
        <>
          <button
            type="button"
            aria-label={t('Foto anterior', 'Previous photo')}
            onClick={(e) => ir(idx - 1, e)}
            className={`absolute left-2 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-noche/80 text-crema backdrop-blur transition group-hover:flex ${
              idx === 0 ? 'invisible' : ''
            }`}
          >
            <ChevronLeft size={18} aria-hidden />
          </button>
          <button
            type="button"
            aria-label={t('Foto siguiente', 'Next photo')}
            onClick={(e) => ir(idx + 1, e)}
            className={`absolute right-2 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-noche/80 text-crema backdrop-blur transition group-hover:flex ${
              idx === lista.length - 1 ? 'invisible' : ''
            }`}
          >
            <ChevronRight size={18} aria-hidden />
          </button>
          <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center gap-1">
            {lista.slice(0, 8).map((f, i) => (
              <span
                key={f}
                className={`h-1.5 rounded-full transition-all ${
                  i === Math.min(idx, 7) ? 'w-4 bg-crema' : 'w-1.5 bg-crema/50'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
