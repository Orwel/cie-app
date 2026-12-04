'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { t as elegir, type Lang } from '@/lib/i18n';

const Ctx = createContext<Lang>('es');

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}

/** En componentes de cliente: const { lang, t } = useLang(); t('Hola', 'Hello'). */
export function useLang() {
  const lang = useContext(Ctx);
  return { lang, t: (es: string, en: string) => elegir(lang, es, en) };
}
