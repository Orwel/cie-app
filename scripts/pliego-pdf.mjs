#!/usr/bin/env node
/**
 * Genera los PDF del pliego «Se arrienda» en impresion/ (listos para la imprenta).
 * Con el servidor encendido (npm run dev):  node scripts/pliego-pdf.mjs [http://localhost:3000]
 * El QR lleva a cielocanto.com/arriendos: no hay que regenerarlos cuando cambie
 * lo que se arrienda, solo si cambia el diseño.
 */
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer';

const base = process.argv[2] ?? 'http://localhost:3000';
const FORMATOS = {
  columna: 'se-arrienda-columna-35x100cm.pdf',
  pliego: 'se-arrienda-pliego-70x100cm.pdf',
  carta: 'se-arrienda-carta-prueba.pdf',
};

mkdirSync('impresion', { recursive: true });
const navegador = await puppeteer.launch();
try {
  const pagina = await navegador.newPage();
  for (const [formato, archivo] of Object.entries(FORMATOS)) {
    await pagina.goto(`${base}/arriendos/pliego?formato=${formato}`, { waitUntil: 'networkidle0' });
    await pagina.evaluateHandle('document.fonts.ready');
    await pagina.pdf({ path: `impresion/${archivo}`, printBackground: true, preferCSSPageSize: true });
    console.log(`✓ impresion/${archivo}`);
  }
} finally {
  await navegador.close();
}
