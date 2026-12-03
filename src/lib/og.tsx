import { ImageResponse } from 'next/og';

/**
 * Miniatura contextual 1200×630: lo que se ve al compartir un enlace por WhatsApp,
 * Instagram, LinkedIn o X. Muestra lo que se comparte (título del artículo, el loft,
 * el local) con la estética "Noche ámbar" del sitio, en vez del logo suelto.
 * Mismo esquema que las miniaturas de la tri-app: brillo de color, etiqueta en
 * píldora, título grande, hasta tres datos con viñeta y el dominio abajo.
 *
 * La ruta /og y las que lo usan van en runtime edge: en Next 14.1 la versión Node de
 * next/og falla en Windows («Invalid URL» al cargar sus fuentes).
 */

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = 'image/png';

const NOCHE = '#0e0f13';
const AMBAR = '#f2a541';
const CREMA = '#f4efe6';
const GRIS = '#a7a29a';

export type OgInput = {
  titulo: string;
  /** Línea pequeña sobre el título: «Blog», «Loft 401», «Local en arriendo»… */
  etiqueta?: string;
  descripcion?: string;
  /** Datos cortos debajo (ubicación, calificación, camas). Máximo 3. */
  datos?: string[];
  /** Emoji grande a la derecha cuando no hay foto. */
  emoji?: string;
  /** Foto JPEG/PNG: URL https absoluta o bytes. Ocupa la mitad derecha. */
  foto?: string | ArrayBuffer;
};

function recortar(texto: string | undefined, max: number): string | undefined {
  if (!texto) return undefined;
  const limpio = texto.replace(/\s+/g, ' ').trim();
  return limpio.length > max ? `${limpio.slice(0, max - 1).trimEnd()}…` : limpio;
}

type FuenteOg = { name: string; data: ArrayBuffer; weight: 500 | 700; style: 'normal' };

/**
 * Space Grotesk, la fuente de títulos del sitio. Satori no lee woff2: sin
 * User-Agent de navegador, Google Fonts entrega TTF. Si falla, fuente por defecto.
 */
// Sin caché entre peticiones: en el runtime edge los datos de una petición no
// sirven en la siguiente. La CDN ya guarda cada miniatura.
async function cargarFuentes(): Promise<FuenteOg[]> {
  const pesos = [500, 700] as const;
  try {
    return await Promise.all(
      pesos.map(async (weight) => {
        const css = await fetch(`https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@${weight}`).then((r) =>
          r.text()
        );
        const url = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/)?.[1];
        if (!url) throw new Error('Space Grotesk sin TTF');
        const data = await fetch(url).then((r) => r.arrayBuffer());
        return { name: 'Space Grotesk', data, weight, style: 'normal' as const };
      })
    );
  } catch {
    return [];
  }
}

/**
 * Descarga la foto antes de dibujar: si Satori recibe una URL que no carga, la
 * imagen entera falla. Si la descarga falla, la miniatura sale con el emoji.
 */
async function cargarFoto(foto: string | ArrayBuffer | undefined): Promise<ArrayBuffer | null> {
  if (!foto) return null;
  if (typeof foto !== 'string') return foto;
  try {
    const res = await fetch(foto, { signal: AbortSignal.timeout(5000) });
    const tipo = res.headers.get('content-type') ?? '';
    if (!res.ok || !/image\/(jpeg|png)/.test(tipo)) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

const CACHE = 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400';

/**
 * Genera la miniatura completa antes de responder: ImageResponse dibuja al
 * enviarse y un fallo (foto, fuente, emoji que no cargan) cortaría la respuesta.
 * Si el dibujo completo falla, se reintenta sin foto ni emoji.
 */
export async function buildOgImage(input: OgInput): Promise<Response> {
  const [foto, fonts] = await Promise.all([cargarFoto(input.foto), cargarFuentes()]);
  const intentos: [ArrayBuffer | null, boolean][] = [
    [foto, true],
    [null, false],
  ];
  for (const [f, conEmoji] of intentos) {
    try {
      const png = await dibujar(input, f, fonts, conEmoji).arrayBuffer();
      return new Response(png, { headers: { 'Content-Type': OG_CONTENT_TYPE, 'Cache-Control': CACHE } });
    } catch (e) {
      console.error('[og] no se pudo dibujar la miniatura', conEmoji ? '(completa)' : '(simple)', e);
    }
  }
  return new Response('No se pudo generar la miniatura', { status: 500 });
}

function dibujar(input: OgInput, foto: ArrayBuffer | null, fonts: FuenteOg[], conEmoji: boolean): ImageResponse {
  if (!conEmoji) input = { ...input, emoji: undefined };
  const lado = Boolean(foto || input.emoji);
  const titulo = recortar(input.titulo, 90) ?? 'Cielocanto';
  const descripcion = recortar(input.descripcion, lado ? 110 : 150);
  const datos = (input.datos ?? []).filter(Boolean).slice(0, 3);
  const tamTitulo = lado
    ? titulo.length > 50 ? 46 : titulo.length > 28 ? 56 : 68
    : titulo.length > 55 ? 52 : titulo.length > 30 ? 62 : 78;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          background: `linear-gradient(135deg, #1c1508 0%, ${NOCHE} 55%)`,
          color: CREMA,
          position: 'relative',
          // Satori falla con fontFamily: undefined; sin fuentes, la clave no va.
          ...(fonts.length ? { fontFamily: 'Space Grotesk' } : {}),
        }}
      >
        {/* Brillo ámbar, como la luz de una ventana de noche. */}
        <div
          style={{
            position: 'absolute',
            top: -240,
            left: -180,
            width: 640,
            height: 640,
            borderRadius: 9999,
            background: AMBAR,
            opacity: 0.16,
            filter: 'blur(120px)',
          }}
        />
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '54px 60px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', fontSize: 38, fontWeight: 700, letterSpacing: -1 }}>
            <span>cielo</span>
            <span style={{ color: AMBAR }}>canto</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {input.etiqueta ? (
              <div style={{ display: 'flex' }}>
                <div
                  style={{
                    fontSize: 20,
                    fontWeight: 700,
                    color: AMBAR,
                    border: `2px solid ${AMBAR}`,
                    borderRadius: 9999,
                    padding: '6px 20px',
                    textTransform: 'uppercase',
                    letterSpacing: 2,
                  }}
                >
                  {recortar(input.etiqueta, 40)}
                </div>
              </div>
            ) : null}
            <div style={{ fontSize: tamTitulo, fontWeight: 700, lineHeight: 1.06, marginTop: 22, letterSpacing: -1 }}>
              {titulo}
            </div>
            {descripcion ? (
              <div style={{ fontSize: 25, fontWeight: 500, lineHeight: 1.35, marginTop: 18, color: GRIS }}>
                {descripcion}
              </div>
            ) : null}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {datos.map((dato) => (
              <div key={dato} style={{ display: 'flex', alignItems: 'center', fontSize: 25, fontWeight: 500 }}>
                <div style={{ width: 10, height: 10, borderRadius: 9999, background: AMBAR, marginRight: 14 }} />
                {recortar(dato, 48)}
              </div>
            ))}
            <div style={{ fontSize: 20, fontWeight: 500, color: GRIS, marginTop: datos.length ? 10 : 0 }}>
              cielocanto.com · Chapinero, Bogotá
            </div>
          </div>
        </div>

        {foto ? (
          <div style={{ width: 470, height: '100%', display: 'flex', position: 'relative' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={foto as unknown as string} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: `linear-gradient(90deg, ${NOCHE} 0%, rgba(14,15,19,0) 35%)`,
              }}
            />
          </div>
        ) : input.emoji ? (
          <div
            style={{
              width: 380,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            <div
              style={{
                position: 'absolute',
                width: 300,
                height: 300,
                borderRadius: 9999,
                background: AMBAR,
                opacity: 0.12,
              }}
            />
            <div style={{ fontSize: 190, display: 'flex' }}>{input.emoji}</div>
          </div>
        ) : null}
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: fonts.length ? fonts : undefined,
      ...(conEmoji ? { emoji: 'twemoji' as const } : {}),
    }
  );
}
