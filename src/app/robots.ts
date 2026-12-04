import type { MetadataRoute } from 'next';
import { urlAbsoluta } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    // limpieza y metrics no se bloquean aquí: llevan noindex, y Google necesita entrar para verlo.
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/admin', '/servicios/'],
    },
    sitemap: urlAbsoluta('/sitemap.xml'),
  };
}
