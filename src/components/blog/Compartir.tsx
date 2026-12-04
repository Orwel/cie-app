'use client';

import { useState } from 'react';
import { Check, Link2, Share2 } from 'lucide-react';
import { useLang } from '@/components/i18n/LangProvider';

/**
 * Botones para compartir: WhatsApp (el canal principal), el menú nativo del
 * celular y copiar enlace. La miniatura que aparece la pone el opengraph-image
 * de cada página.
 */
export default function Compartir({ url, texto }: { url: string; texto: string }) {
  const { t } = useLang();
  const [copiado, setCopiado] = useState(false);
  const wa = `https://wa.me/?text=${encodeURIComponent(`${texto} ${url}`)}`;

  async function nativo() {
    if (navigator.share) {
      try {
        await navigator.share({ title: texto, url });
      } catch {
        /* cancelado */
      }
    } else {
      await copiar();
    }
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      /* sin permiso */
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="label mr-1">{t('Compartir', 'Share')}</span>
      <a
        href={wa}
        target="_blank"
        rel="noopener"
        className="btn min-h-[40px] bg-[#25D366] px-4 text-sm text-[#06210f] hover:bg-[#3be07a]"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
          <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.91-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.06 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.48.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.04 21.5h-.01a9.43 9.43 0 0 1-4.81-1.32l-.34-.2-3.58.94.96-3.49-.23-.36a9.42 9.42 0 0 1-1.44-5.03c0-5.2 4.24-9.44 9.46-9.44 2.52 0 4.9.99 6.68 2.77a9.38 9.38 0 0 1 2.76 6.68c0 5.21-4.24 9.45-9.45 9.45zm8.04-17.49A11.3 11.3 0 0 0 12.04.67C5.77.67.67 5.77.67 12.04c0 2 .52 3.96 1.52 5.68L.57 23.67l6.08-1.6a11.33 11.33 0 0 0 5.39 1.37h.01c6.26 0 11.36-5.1 11.37-11.37 0-3.04-1.18-5.89-3.34-8.04z" />
        </svg>
        WhatsApp
      </a>
      <button type="button" onClick={nativo} className="btn-glass min-h-[40px] px-4 text-sm" aria-label={t('Compartir', 'Share')}>
        <Share2 size={16} aria-hidden />
        <span className="sm:hidden">{t('Más', 'More')}</span>
        <span className="hidden sm:inline">{t('Compartir', 'Share')}</span>
      </button>
      <button type="button" onClick={copiar} className="btn-glass min-h-[40px] px-4 text-sm">
        {copiado ? <Check size={16} className="text-ambar" aria-hidden /> : <Link2 size={16} aria-hidden />}
        {copiado ? t('Copiado', 'Copied') : t('Copiar enlace', 'Copy link')}
      </button>
    </div>
  );
}
