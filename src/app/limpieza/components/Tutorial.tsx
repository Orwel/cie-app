'use client';

import { PlayCircle } from 'lucide-react';
import type { Tutorial as TutorialData } from '@/data/limpieza';

export default function Tutorial({ data, compacto = false }: { data: TutorialData; compacto?: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      {data.videoUrl ? (
        <video
          src={data.videoUrl}
          poster={data.poster}
          controls
          playsInline
          preload="none"
          className="mx-auto aspect-[9/16] max-h-[460px] w-auto max-w-full rounded-2xl bg-black object-cover"
          aria-label={`Video: ${data.titulo}`}
        />
      ) : (
        <div
          className={`flex items-center gap-3 rounded-2xl bg-[#2b2419] px-4 ${compacto ? 'py-3' : 'py-6'}`}
          role="note"
        >
          <PlayCircle className="shrink-0 text-ambar" size={compacto ? 28 : 36} aria-hidden />
          <div>
            <p className="font-display font-semibold">{data.titulo}</p>
            <p className="text-xs text-gris">Video en preparación · mientras tanto, sigue estos puntos</p>
          </div>
        </div>
      )}
      {data.extra && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-crema">{data.extra.titulo}</p>
          <video
            src={data.extra.videoUrl}
            poster={data.extra.poster}
            controls
            playsInline
            preload="none"
            className="w-full rounded-2xl border border-white/10 bg-black"
            aria-label={`Video: ${data.extra.titulo}`}
          />
        </div>
      )}
      <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-[#cfcac2]">
        {data.puntos.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ol>
    </div>
  );
}
