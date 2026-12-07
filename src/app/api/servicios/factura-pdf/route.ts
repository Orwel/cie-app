import { NextResponse } from 'next/server';
import { autenticar, error } from '@/lib/servicios/servidor';
import { ingerirPdf, pdfsDe, type ResultadoIngesta } from '@/lib/servicios/ingesta';

export const dynamic = 'force-dynamic';

/**
 * Sube uno o varios PDF (o ZIP de factura electrónica) de Enel, Acueducto o Vanti.
 * La app los lee y registra la factura del mes sola (multipart, campo `archivos`).
 */
export async function POST(request: Request) {
  const s = autenticar(request, 'captura');
  if (s instanceof NextResponse) return s;
  try {
    const fd = await request.formData();
    const archivos = fd.getAll('archivos').filter((v): v is File => typeof v === 'object' && v !== null && 'arrayBuffer' in v);
    if (!archivos.length) return error('Elige al menos un PDF.');
    const resultados: ResultadoIngesta[] = [];
    for (const a of archivos.slice(0, 20)) {
      const pdfs = pdfsDe(a.name, new Uint8Array(await a.arrayBuffer()));
      if (!pdfs.length) {
        resultados.push({ archivo: a.name, estado: 'desconocida', mensaje: 'No es un PDF ni un ZIP con PDF.' });
        continue;
      }
      for (const p of pdfs) resultados.push(await ingerirPdf(s, p.nombre, p.bytes, 'PDF'));
    }
    return NextResponse.json({ resultados });
  } catch (e) {
    return error(e instanceof Error ? e.message : 'Error', 500);
  }
}
