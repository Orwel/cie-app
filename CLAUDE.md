# Cielocanto (cie-app)

Sitio de Cielocanto: apartaestudios en Chapinero, Bogotá (Next.js 14, app router).

## SEO: toda página pública nueva

- Define su SEO con `seo()` de `src/lib/seo.ts`:
  `export const metadata = seo({ titulo, descripcion, ruta, etiqueta?, emoji?, datos?, imagen? })`
  (o `generateMetadata` que devuelva `seo(...)` en rutas con parámetros). Si la
  página es `'use client'`, pon la metadata en un `layout.tsx` a su lado.
- Eso le da título, descripción, canonical, Open Graph y la miniatura contextual
  de WhatsApp (ruta `/og`, estilo Noche ámbar). No crees `opengraph-image.tsx` por página.
- El sitemap (`src/app/sitemap.ts`) descubre solo las páginas fijas. Las rutas con
  parámetros (`[slug]`) se agregan ahí desde sus datos: si creas una nueva, súmala.
- `npm run build` corre `scripts/check-seo.mjs` y falla si una página pública no
  tiene metadata. Las páginas internas del equipo van en `RUTAS_PRIVADAS` o con
  `privada: true` (noindex).
- Artículos del blog: se agregan en `src/data/blog.ts`; página, miniatura y sitemap salen solos.
- Las miniaturas van en runtime edge: en Next 14.1, `next/og` en Node falla en Windows.
