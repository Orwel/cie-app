import Image from 'next/image';
import Link from 'next/link';
import QRCode from 'qrcode';
import { seo } from '@/lib/seo';
import { SITE_URL, WHATSAPP } from '@/lib/site';

/**
 * Pliego «Se arrienda» para imprimir (interno, noindex). El QR lleva a
 * /arriendos, que se alimenta de src/data/arriendos.ts: el pliego no dice qué
 * se arrienda ni a cuánto, así que no hay que reimprimirlo cuando eso cambie.
 *
 * Abre /arriendos/pliego, elige el formato e imprime o guarda en PDF
 * (o corre `node scripts/pliego-pdf.mjs` con el servidor encendido).
 */
export const metadata = seo({
  titulo: 'Pliego Se arrienda (imprimir)',
  descripcion: 'Aviso vertical con QR a cielocanto.com/arriendos para imprimir.',
  ruta: '/arriendos/pliego',
  privada: true,
});

const FORMATOS = {
  columna: {
    nombre: 'Columna 35 × 100 cm',
    nota: 'salen 2 de un pliego',
    w: 35,
    h: 100,
  },
  pliego: {
    nombre: 'Pliego 70 × 100 cm',
    nota: 'pliego entero',
    w: 70,
    h: 100,
  },
  carta: {
    nombre: 'Carta (prueba)',
    nota: 'para probar el QR en casa',
    w: 21.59,
    h: 27.94,
  },
} as const;
type Formato = keyof typeof FORMATOS;

const URL_QR = `${SITE_URL}/arriendos`;
const WEB_VISIBLE = URL_QR.replace(/^https?:\/\//, '');
const TELEFONO = WHATSAPP.replace(/^57(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');

function IconoWhatsApp({ className, size }: { className?: string; size: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
    </svg>
  );
}

export default async function PliegoPage({ searchParams }: { searchParams: { formato?: string } }) {
  const formato: Formato =
    searchParams.formato && searchParams.formato in FORMATOS ? (searchParams.formato as Formato) : 'columna';
  const f = FORMATOS[formato];
  // Corrección de errores H: el QR se sigue leyendo aunque el pliego se ensucie o se raye.
  const qr = await QRCode.toString(URL_QR, {
    type: 'svg',
    errorCorrectionLevel: 'H',
    margin: 0,
    color: { dark: '#0e0f13', light: '#ffffff' },
  });
  // Columna (angosta): todo se mide por el ancho. Pliego/carta: por el lado corto.
  const u = (n: number) => `calc(${n} * var(--u))`;

  return (
    <div className="min-h-screen bg-[#2a2c33] print:bg-transparent">
      <style>{`
        @page { size: ${f.w}cm ${f.h}cm; margin: 0; }
        html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .pliego { --u: ${formato === 'columna' ? '1cqw' : '0.52cqh'}; container-type: size; aspect-ratio: ${f.w} / ${f.h}; height: 88vh; }
        @media print {
          body { margin: 0; background: #0e0f13; }
          .pliego { width: ${f.w}cm; height: ${f.h}cm; aspect-ratio: auto; }
        }
      `}</style>

      {/* Barra de herramientas: no se imprime */}
      <div className="flex flex-wrap items-center justify-center gap-2 p-3 text-sm text-crema print:hidden">
        {(Object.keys(FORMATOS) as Formato[]).map((k) => (
          <Link
            key={k}
            href={`?formato=${k}`}
            className={`rounded-lg px-3 py-2 ${k === formato ? 'bg-ambar text-[#1a1206]' : 'bg-white/10 hover:bg-white/20'}`}
          >
            {FORMATOS[k].nombre} <span className="opacity-70">· {FORMATOS[k].nota}</span>
          </Link>
        ))}
        <span className="text-gris">Ctrl + P → Guardar como PDF (márgenes: ninguno, gráficos de fondo: sí)</span>
      </div>

      <div className="flex justify-center pb-6 print:block print:pb-0">
        <div className="pliego relative overflow-hidden bg-noche">
          {/* El relleno va adentro: las unidades cq se miden contra el contenido del pliego. */}
          <div className="absolute inset-0 flex flex-col items-center text-center text-crema" style={{ padding: u(7) }}>
            {/* Brillo ámbar de fondo */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-1/2"
              style={{
                background: 'radial-gradient(ellipse at 50% 0%, rgba(242,165,65,0.28), transparent 70%)',
              }}
              aria-hidden
            />

            <Image
              src="/brand/cielocanto-horizontal-blanco.png"
              alt="Cielocanto"
              width={720}
              height={201}
              priority
              className="relative h-auto"
              style={{ width: u(58) }}
            />

            <h1
              className="relative font-display font-bold uppercase leading-[0.88] text-ambar"
              style={{
                marginTop: 'auto',
                fontSize: u(formato === 'columna' ? 15 : 17),
                letterSpacing: '-0.02em',
                textShadow: '0 0 0.18em rgba(242,165,65,0.55)',
              }}
            >
              Se
              <br />
              arrienda
            </h1>

            <p className="relative font-display font-semibold" style={{ fontSize: u(5.6), marginTop: u(4) }}>
              Escanea y mira fotos y precio
            </p>
            <div
              className="relative font-display font-bold text-[#39ff88]"
              style={{ fontSize: u(9), lineHeight: 1, marginTop: u(2) }}
            >
              ↓
            </div>

            {/* QR: fondo blanco con margen, que es lo que necesita la cámara */}
            <div
              className="relative bg-white"
              style={{
                width: u(formato === 'columna' ? 74 : 56),
                padding: u(4.5),
                borderRadius: u(4),
                marginTop: u(2),
                boxShadow: '0 0 0 0.6cqmin #39ff88, 0 0 4cqmin rgba(57,255,136,0.45)',
              }}
            >
              <div className="[&>svg]:block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
            </div>

            <p className="relative text-gris" style={{ fontSize: u(4.4), marginTop: u(6) }}>
              ¿No te abre el QR? Entra a
            </p>
            <p
              className="relative font-display font-bold text-ambar"
              style={{
                fontSize: u(formato === 'columna' ? 7.6 : 6.4),
                lineHeight: 1.1,
              }}
            >
              {WEB_VISIBLE}
            </p>

            <div
              className="relative flex w-full flex-col items-center"
              style={{
                marginTop: 'auto',
                paddingTop: u(5),
                borderTop: `${u(0.4)} solid rgba(255,255,255,0.15)`,
              }}
            >
              <p
                className="flex items-center justify-center font-display font-semibold"
                style={{ fontSize: u(4.8), gap: u(2) }}
              >
                <IconoWhatsApp className="shrink-0 text-[#39ff88]" size={u(5.5)} />
                Escríbenos o llámanos
              </p>
              <p
                className="font-display font-bold text-[#39ff88]"
                style={{
                  fontSize: u(formato === 'columna' ? 12.5 : 10),
                  lineHeight: 1.05,
                  textShadow: '0 0 0.25em rgba(57,255,136,0.6)',
                }}
              >
                {TELEFONO}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
