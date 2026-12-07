import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { error, sesionSistema } from '@/lib/servicios/servidor';
import { ingerirPdf, pdfsDe, type ResultadoIngesta } from '@/lib/servicios/ingesta';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Correo entrante con las facturas (webhook de Postmark Inbound o cualquier
 * servicio que mande el correo como JSON).
 *
 * Flujo: Enel y el Acueducto mandan la factura virtual al Hotmail del propietario →
 * una regla de Outlook la reenvía a la dirección de Postmark → Postmark hace POST aquí:
 *   https://cielocanto.com/api/servicios/correo?clave=SERVICIOS_CLAVE_CORREO
 *
 * Acepta adjuntos PDF o ZIP (Postmark: `Attachments[].Content` en base64; genérico:
 * `attachments[].content`). Si el correo no trae adjunto sino un enlace directo al
 * PDF en un dominio de la empresa (sin inicio de sesión), lo descarga.
 * Siempre responde 200 a un correo autenticado para que no lo reintenten en bucle;
 * lo que pasó queda en la auditoría (acción RECIBIR).
 */

interface Adjunto {
  Name?: string;
  name?: string;
  filename?: string;
  Content?: string;
  content?: string;
}

const HOSTS = ['enel.com.co', 'acueducto.com.co', 'grupovanti.com', ...(process.env.SERVICIOS_HOSTS_FACTURA ?? '').split(',').map((h) => h.trim()).filter(Boolean)];

function claveValida(dada: string | null): boolean {
  const esperada = process.env.SERVICIOS_CLAVE_CORREO || (process.env.NODE_ENV !== 'production' ? 'prueba' : '');
  if (!esperada || !dada) return false;
  const a = Buffer.from(dada);
  const b = Buffer.from(esperada);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Enlaces a PDF en dominios de las empresas (http/https, sin credenciales). */
function enlaces(cuerpo: string): string[] {
  const urls = Array.from(cuerpo.matchAll(/https?:\/\/[^\s"'<>)]+/gi)).map((m) => m[0].replace(/&amp;/g, '&'));
  return Array.from(new Set(urls)).filter((u) => {
    try {
      const url = new URL(u);
      const host = url.hostname.toLowerCase();
      return (
        !url.username &&
        HOSTS.some((h) => host === h || host.endsWith(`.${h}`)) &&
        /(\.pdf|\.zip|factura|descarga|download)/i.test(url.pathname + url.search)
      );
    } catch {
      return false;
    }
  });
}

async function descargar(url: string): Promise<Uint8Array | null> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 15_000);
  try {
    const r = await fetch(url, { signal: ctl.signal, redirect: 'follow' });
    // Tras redirecciones, el PDF tiene que seguir viniendo de un dominio de las empresas.
    const final = new URL(r.url).hostname.toLowerCase();
    if (!r.ok || !HOSTS.some((h) => final === h || final.endsWith(`.${h}`))) return null;
    const b = new Uint8Array(await r.arrayBuffer());
    return b.length < 10 * 1024 * 1024 ? b : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  if (!claveValida(url.searchParams.get('clave') ?? request.headers.get('x-clave'))) return error('Clave incorrecta', 401);
  const s = sesionSistema('correo');
  if (!s) return error('Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor.', 503);

  let correo: Record<string, unknown>;
  try {
    correo = await request.json();
  } catch {
    return error('Se esperaba el correo como JSON.');
  }
  const de = String(correo.From ?? correo.from ?? '').slice(0, 200);
  const asunto = String(correo.Subject ?? correo.subject ?? '').slice(0, 300);
  const adjuntos = ((correo.Attachments ?? correo.attachments ?? []) as Adjunto[]).slice(0, 20);

  const resultados: ResultadoIngesta[] = [];
  for (const a of adjuntos) {
    const nombre = a.Name ?? a.name ?? a.filename ?? 'adjunto';
    const contenido = a.Content ?? a.content;
    if (!contenido) continue;
    for (const p of pdfsDe(nombre, new Uint8Array(Buffer.from(contenido, 'base64')))) {
      resultados.push(await ingerirPdf(s, p.nombre, p.bytes, 'CORREO'));
    }
  }
  if (!resultados.length) {
    const cuerpo = `${correo.HtmlBody ?? correo.html ?? ''}\n${correo.TextBody ?? correo.text ?? ''}`;
    for (const u of enlaces(cuerpo).slice(0, 5)) {
      const bytes = await descargar(u);
      if (!bytes) continue;
      for (const p of pdfsDe(new URL(u).pathname.split('/').pop() || 'factura.pdf', bytes)) {
        resultados.push(await ingerirPdf(s, p.nombre, p.bytes, 'CORREO'));
      }
    }
  }

  await s.store.insertar('sp_auditoria', {
    actor: 'correo',
    accion: 'RECIBIR',
    tabla: 'sp_facturas',
    registro_id: null,
    antes: null,
    despues: {
      de,
      asunto,
      adjuntos: adjuntos.map((a) => a.Name ?? a.name ?? a.filename),
      resultados: resultados.map(({ archivo, estado, mensaje, factura }) => ({ archivo, estado, mensaje, factura_id: factura?.id ?? null })),
    },
    user_agent: request.headers.get('user-agent'),
  });

  return NextResponse.json({ recibido: true, resultados: resultados.map(({ archivo, estado, mensaje }) => ({ archivo, estado, mensaje })) });
}
