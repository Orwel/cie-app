'use client';

import { useEffect, useRef, useState } from 'react';
import { foto } from '@/lib/fotos';
import { useLang } from '@/components/i18n/LangProvider';

interface Item {
  codigo: string;
  titulo: string;
  fotos: string[];
}

const MARCOS = [
  'left-0 top-6 h-[62%] w-[58%] z-[2]',
  'right-0 top-0 h-[46%] w-[46%] z-[1]',
  'right-[6%] bottom-0 h-[44%] w-[52%] z-[3]',
];

/** Collage de fotos reales que rota entre los lofts y responde al cursor. */
export default function HeroMosaic({ items }: { items: Item[] }) {
  const { t } = useLang();
  const [paso, setPaso] = useState(0);
  const caja = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [rotas, setRotas] = useState<string[]>([]);

  useEffect(() => {
    const malas: string[] = [];
    caja.current?.querySelectorAll('img').forEach((img) => {
      if (img.complete && img.naturalWidth === 0) malas.push(img.dataset.src ?? '');
    });
    if (malas.length) setRotas((r) => [...r, ...malas]);
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setPaso((p) => p + 1), 4500);
    return () => clearInterval(t);
  }, []);

  if (items.length === 0) return null;

  return (
    <div
      ref={caja}
      className="relative isolate h-[340px] w-full sm:h-[460px] lg:h-[540px]"
      onPointerMove={(e) => {
        const r = caja.current?.getBoundingClientRect();
        if (!r) return;
        setTilt({ x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 });
      }}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
    >
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[90%] w-[90%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(242,165,65,.22),rgba(242,165,65,0)_65%)]" />
      {MARCOS.map((marco, m) => {
        const item = items[(paso + m * 3) % items.length];
        const buenas = item.fotos.filter((x) => !rotas.includes(x));
        const f = buenas[(paso + m) % Math.max(1, Math.min(buenas.length, 4))] ?? buenas[0];
        if (!f) return null;
        const prof = (m + 1) * 8;
        return (
          <a
            key={m}
            href="#lofts"
            className={`absolute overflow-hidden rounded-3xl border border-white/10 shadow-[0_30px_60px_-20px_rgba(0,0,0,.8)] transition-transform duration-300 ease-out ${marco}`}
            style={{ transform: `translate(${tilt.x * prof}px, ${tilt.y * prof}px)` }}
            aria-label={`${t('Ver loft', 'See loft')} ${item.codigo}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={f}
              src={foto(f, 900)}
              data-src={f}
              alt=""
              className="h-full w-full animate-[aparecer_.9s_ease] object-cover"
              loading={m === 0 ? 'eager' : 'lazy'}
              onError={() => setRotas((r) => [...r, f])}
            />
            <span className="absolute bottom-3 left-3 rounded-full bg-noche/85 px-3 py-1 font-display text-sm font-semibold text-ambar backdrop-blur">
              {item.codigo}
            </span>
          </a>
        );
      })}
    </div>
  );
}
