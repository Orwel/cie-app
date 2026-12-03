import type { MetadataRoute } from 'next';
import { AIRBNBS, slugLoft } from '@/data/airbnbs';
import { ARTICULOS } from '@/data/blog';
import { urlAbsoluta } from '@/lib/site';

/** Solo páginas públicas. Las del equipo (limpieza, métricas, admin, servicios) quedan fuera. */
export default function sitemap(): MetadataRoute.Sitemap {
  const ultimoArticulo = ARTICULOS.map((a) => a.actualizado ?? a.fecha).sort().at(-1);
  return [
    { url: urlAbsoluta('/'), changeFrequency: 'weekly', priority: 1 },
    { url: urlAbsoluta('/airbnbs'), changeFrequency: 'weekly', priority: 0.9 },
    ...AIRBNBS.map((a) => ({
      url: urlAbsoluta(`/airbnbs/${slugLoft(a)}`),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
    { url: urlAbsoluta('/blog'), lastModified: ultimoArticulo, changeFrequency: 'weekly', priority: 0.7 },
    ...ARTICULOS.map((a) => ({
      url: urlAbsoluta(`/blog/${a.slug}`),
      lastModified: a.actualizado ?? a.fecha,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    { url: urlAbsoluta('/local'), changeFrequency: 'monthly', priority: 0.6 },
  ];
}
