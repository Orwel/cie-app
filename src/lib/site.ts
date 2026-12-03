export const SITE_URL = 'https://cielocanto.com';
export const WHATSAPP = '573113463082';

export function urlAbsoluta(path: string) {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function whatsappUrl(texto: string) {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
}
