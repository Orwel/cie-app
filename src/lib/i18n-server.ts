import { cookies, headers } from 'next/headers';
import { LANG_COOKIE, type Lang } from './i18n';

/** Idioma de la visita: la cookie manda; si no hay, el idioma del navegador. */
export function getLang(): Lang {
  const c = cookies().get(LANG_COOKIE)?.value;
  if (c === 'en' || c === 'es') return c;
  const accept = headers().get('accept-language') ?? '';
  return /^en\b/i.test(accept.trim()) ? 'en' : 'es';
}
