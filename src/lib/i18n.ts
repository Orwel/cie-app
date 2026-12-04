/**
 * Idioma del sitio (español por defecto, inglés para huéspedes extranjeros).
 * Se guarda en la cookie `lang`; sin cookie se usa el idioma del navegador.
 * El checklist de limpieza, el blog y el local siguen solo en español.
 */
export type Lang = 'es' | 'en';
export const LANG_COOKIE = 'lang';

/** Elige el texto según el idioma: t(lang, 'Hola', 'Hello'). */
export function t(lang: Lang, es: string, en: string) {
  return lang === 'en' ? en : es;
}

/** Destacados y zonas de los lofts (src/data/airbnbs.ts) en inglés. */
const EN: Record<string, string> = {
  'Balcón privado': 'Private balcony',
  'Limpieza 5,0': 'Cleanliness 5.0',
  Balcón: 'Balcony',
  Iluminado: 'Bright',
  'Wifi ultrarrápido': 'Ultra-fast wifi',
  'Favorito entre huéspedes': 'Guest favorite',
  Insonorizado: 'Soundproofed',
  Nuevo: 'New',
  Tranquilo: 'Quiet',
  'Con ascensor': 'With elevator',
  '2 baños': '2 bathrooms',
  'Fotos fieles': 'True-to-photo',
  'Estadías largas': 'Long stays',
  'Buen precio': 'Great value',
  Cocina: 'Kitchen',
  Wifi: 'Wifi',
  'Zona de trabajo': 'Workspace',
};

export function traducir(lang: Lang, texto: string) {
  return lang === 'en' ? EN[texto] ?? texto : texto;
}
