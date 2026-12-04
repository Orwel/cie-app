import { AIRBNBS, type Airbnb } from '@/data/airbnbs';
import snapshot from '@/data/airbnbs-snapshot.json';
import { AIRBNBS_EN } from '@/data/airbnbs-en';
import { traducir, type Lang } from '@/lib/i18n';

export interface AirbnbVista extends Airbnb {
  titulo: string;
  resumen: string;
  calificacion: number | null;
  resenas: number;
  huespedes: number;
  fotos: string[];
  /** true si los datos vienen de Airbnb en esta revalidación. */
  enVivo: boolean;
}

type Snap = { titulo: string; resumen: string; calificacion: number | null; resenas: number; huespedes: number; fotos: string[] };
const SNAP = snapshot as Record<string, Snap>;

/** Cada cuánto se vuelven a leer las páginas de Airbnb (segundos). */
export const REVALIDAR = 60 * 60 * 6;

const decode = (s: string) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

function primero(html: string, re: RegExp) {
  const m = html.match(re);
  return m ? m[1] : null;
}

/** Lee la página pública del anuncio y extrae título, resumen, calificación y fotos. */
async function leerAnuncio(id: string): Promise<Snap | null> {
  try {
    const res = await fetch(`https://www.airbnb.com.co/rooms/${id}`, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
        'Accept-Language': 'es-CO,es;q=0.9',
      },
      next: { revalidate: REVALIDAR },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const html = await res.text();

    const tituloPag = primero(html, /<title>([^<]*)/);
    const titulo = tituloPag ? decode(tituloPag).split(' - ')[0].trim() : null;
    const meta = primero(html, /<meta name="description" content="([^"]*)/);
    const resumen = meta ? decode(meta).replace(/^.*?vivienda rentada · /, '') : '';
    const resenas = parseInt(primero(html, /"reviewCount":(\d+)/) ?? '0', 10);
    const cal = primero(html, /"guestSatisfactionOverall":([\d.]+)/);
    const huespedes = parseInt(primero(html, /"personCapacity":(\d+)/) ?? '2', 10);

    // Galería del anuncio, en el orden que muestra Airbnb.
    const fotos: string[] = [];
    const galeria =
      /"__typename":"ImageEntity","altText":(?:null|"[^"]*"),"id":"[^"]*","uri":"(https:\/\/a0\.muscache\.com\/im\/pictures\/[^"]+)"/g;
    for (const m of Array.from(html.matchAll(galeria))) {
      if (!fotos.includes(m[1])) fotos.push(m[1]);
    }

    if (!titulo || fotos.length === 0) return null;
    return {
      titulo,
      resumen,
      calificacion: cal && resenas > 0 ? parseFloat(cal) : null,
      resenas,
      huespedes,
      fotos: fotos.slice(0, 16),
    };
  } catch {
    return null;
  }
}

/** Lofts con fotos y datos actualizados de Airbnb (con respaldo local), en el idioma pedido. */
export async function getAirbnbs(lang: Lang = 'es'): Promise<AirbnbVista[]> {
  const vivos = await Promise.all(AIRBNBS.map((a) => leerAnuncio(a.airbnbId)));
  return AIRBNBS.map((a, i) => {
    const vivo = vivos[i];
    const base = vivo ?? SNAP[a.airbnbId];
    const en = lang === 'en' ? AIRBNBS_EN[a.airbnbId] : undefined;
    return {
      ...a,
      zona: traducir(lang, a.zona),
      destacados: a.destacados.map((d) => traducir(lang, d)),
      titulo: en?.titulo ?? base?.titulo ?? a.codigo,
      resumen: en?.resumen ?? base?.resumen ?? '',
      calificacion: base?.calificacion ?? null,
      resenas: base?.resenas ?? 0,
      // Todos los lofts son para máximo 2 personas, aunque Airbnb diga otra cosa.
      huespedes: Math.min(base?.huespedes ?? 2, 2),
      fotos: base?.fotos ?? [],
      enVivo: !!vivo,
    };
  });
}
