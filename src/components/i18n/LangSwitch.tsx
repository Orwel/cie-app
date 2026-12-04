'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Globe } from 'lucide-react';
import { LANG_COOKIE, type Lang } from '@/lib/i18n';
import { useLang } from './LangProvider';

/** Selector ES / EN. Guarda la elección un año y vuelve a pintar la página. */
export default function LangSwitch({ className = '' }: { className?: string }) {
  const { lang } = useLang();
  const router = useRouter();
  const [pendiente, startTransition] = useTransition();

  const cambiar = (l: Lang) => {
    if (l === lang) return;
    document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l === 'en' ? 'en' : 'es-CO';
    startTransition(() => router.refresh());
  };

  return (
    <div
      className={`glass flex items-center gap-0.5 p-1 ${pendiente ? 'opacity-70' : ''} ${className}`}
      role="group"
      aria-label={lang === 'en' ? 'Language' : 'Idioma'}
    >
      <Globe size={15} className="mx-1 text-gris" aria-hidden />
      {(['es', 'en'] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => cambiar(l)}
          aria-pressed={lang === l}
          lang={l}
          title={l === 'es' ? 'Español' : 'English'}
          className={`min-h-[32px] min-w-[36px] rounded-lg px-2 text-[12px] font-semibold uppercase tracking-wider transition ${
            lang === l ? 'bg-ambar text-[#1a1206]' : 'text-gris hover:text-crema'
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
