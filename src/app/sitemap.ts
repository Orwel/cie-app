import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { MetadataRoute } from 'next';
import { AIRBNBS, slugLoft } from '@/data/airbnbs';
import { ARTICULOS } from '@/data/blog';
import { RUTAS_PRIVADAS } from '@/lib/seo';
import { urlAbsoluta } from '@/lib/site';

/**
 * Sitemap automático. Las páginas fijas se descubren leyendo src/app al
 * compilar: una página pública nueva entra sola, sin tocar este archivo.
 * Quedan fuera las rutas de RUTAS_PRIVADAS y las páginas con noindex.
 * Las rutas con parámetros ([slug], [codigo]) se agregan abajo desde sus datos.
 */
const APP = join(process.cwd(), 'src', 'app');
const ARCHIVOS_PAGINA = ['page.tsx', 'page.ts', 'page.jsx', 'page.js'];

function esPrivada(ruta: string) {
  return RUTAS_PRIVADAS.some((p) => ruta === p || ruta.startsWith(`${p}/`));
}

function tieneNoindex(dir: string) {
  return ['page.tsx', 'page.ts', 'layout.tsx', 'layout.ts'].some((f) => {
    const archivo = join(dir, f);
    return existsSync(archivo) && /index:\s*false|privada:\s*true/.test(readFileSync(archivo, 'utf8'));
  });
}

function paginasFijas(dir = APP, segmentos: string[] = []): string[] {
  const rutas: string[] = [];
  if (ARCHIVOS_PAGINA.some((f) => existsSync(join(dir, f)))) {
    const ruta = '/' + segmentos.filter((s) => !/^\(.*\)$/.test(s)).join('/');
    if (!esPrivada(ruta) && !tieneNoindex(dir)) rutas.push(ruta === '/' ? '/' : ruta.replace(/\/$/, ''));
  }
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    // [param]: se agrega desde los datos. _privada y @slot: no son rutas.
    if (!e.isDirectory() || /^[[_@]/.test(e.name)) continue;
    rutas.push(...paginasFijas(join(dir, e.name), [...segmentos, e.name]));
  }
  return rutas;
}

const PRIORIDAD: Record<string, number> = { '/': 1, '/airbnbs': 0.9, '/blog': 0.7 };

export default function sitemap(): MetadataRoute.Sitemap {
  const fijas = paginasFijas().map((ruta) => ({
    url: urlAbsoluta(ruta),
    changeFrequency: 'weekly' as const,
    priority: PRIORIDAD[ruta] ?? 0.6,
  }));

  const lofts = AIRBNBS.map((a) => ({
    url: urlAbsoluta(`/airbnbs/${slugLoft(a)}`),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  const articulos = ARTICULOS.map((a) => ({
    url: urlAbsoluta(`/blog/${a.slug}`),
    lastModified: a.actualizado ?? a.fecha,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  return [...fijas, ...lofts, ...articulos];
}
