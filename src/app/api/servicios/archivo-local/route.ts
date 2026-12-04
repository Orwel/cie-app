import { promises as fs } from 'node:fs';
import path from 'node:path';
import { DIR_LOCAL } from '@/lib/servicios/store';

export const dynamic = 'force-dynamic';

const TIPOS: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf' };

/** Solo en desarrollo (almacén local): sirve las fotos guardadas en .servicios-local/archivos. */
export async function GET(request: Request) {
  if (process.env.NODE_ENV === 'production') return new Response('No disponible', { status: 404 });
  const ruta = new URL(request.url).searchParams.get('ruta') ?? '';
  const base = path.join(DIR_LOCAL, 'archivos');
  const destino = path.resolve(base, ruta);
  if (!destino.startsWith(base + path.sep)) return new Response('Ruta inválida', { status: 400 });
  try {
    const bytes = await fs.readFile(destino);
    return new Response(bytes, { headers: { 'content-type': TIPOS[path.extname(destino).slice(1)] ?? 'application/octet-stream' } });
  } catch {
    return new Response('No existe', { status: 404 });
  }
}
