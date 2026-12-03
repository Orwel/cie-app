#!/usr/bin/env node
/**
 * Corre antes de `npm run build` (prebuild). Falla si una página pública de
 * src/app no tiene metadata, para que ninguna página salga sin título,
 * descripción ni miniatura. La forma fácil de cumplir: `export const metadata = seo({...})`
 * (src/lib/seo.ts). Las rutas de RUTAS_PRIVADAS no se revisan.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const APP = join(process.cwd(), 'src', 'app');
const seoTs = readFileSync(join(process.cwd(), 'src', 'lib', 'seo.ts'), 'utf8');
const PRIVADAS = JSON.parse(
  seoTs.match(/RUTAS_PRIVADAS = (\[[^\]]*\])/)[1].replace(/'/g, '"')
);

const PAGINAS = ['page.tsx', 'page.ts', 'page.jsx', 'page.js'];
const DEFINE_META = /export\s+(const\s+metadata|(async\s+)?function\s+generateMetadata)/;

const faltan = [];

function revisar(dir, segmentos) {
  const pagina = PAGINAS.find((f) => existsSync(join(dir, f)));
  if (pagina) {
    const ruta = '/' + segmentos.filter((s) => !/^\(.*\)$/.test(s)).join('/');
    const privada = PRIVADAS.some((p) => ruta === p || ruta.startsWith(`${p}/`));
    if (!privada) {
      const conMeta = [pagina, 'layout.tsx', 'layout.ts'].some((f) => {
        const archivo = join(dir, f);
        return existsSync(archivo) && DEFINE_META.test(readFileSync(archivo, 'utf8'));
      });
      if (!conMeta) faltan.push(`${ruta.replace(/\/$/, '') || '/'}  (${relative(process.cwd(), join(dir, pagina))})`);
    }
  }
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory() && !/^[_@]/.test(e.name)) revisar(join(dir, e.name), [...segmentos, e.name]);
  }
}

revisar(APP, []);

if (faltan.length) {
  console.error('\n✖ SEO: estas páginas públicas no tienen metadata:\n');
  for (const f of faltan) console.error(`   ${f}`);
  console.error(
    "\n  Agrega en la página (o en un layout.tsx a su lado, si la página es 'use client'):\n" +
      "    import { seo } from '@/lib/seo';\n" +
      "    export const metadata = seo({ titulo: '…', descripcion: '…', ruta: '/…' });\n" +
      '  Si es una página interna del equipo, agrega su ruta a RUTAS_PRIVADAS en src/lib/seo.ts.\n'
  );
  process.exit(1);
}
console.log('✓ SEO: todas las páginas públicas tienen metadata.');
