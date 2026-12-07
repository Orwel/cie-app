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

export default async function PliegoPage({ searchParams }: { searchParams: { formato?: string } }) {
  const formato: Formato =
    searchParams.formato && searchParams.formato in FORMATOS ? (searchParams.formato as Formato) : 'columna';
  const f = FORMATOS[formato];
  // Corrección de errores H: el QR se sigue leyendo aunque el pliego se ensucie o se raye.
  const qr = await QRCode.toString(URL_QR, {
    type: 'svg',
    errorCorrectionLevel: 'H',
    margin: 0,
    color: { dark: '#000000', light: '#ffffff' },
  });
  // Columna (angosta): todo se mide por el ancho. Pliego/carta: por el lado corto.
  const u = (n: number) => `calc(${n} * var(--u))`;

  return (
    <div className="min-h-screen bg-[#2a2c33] print:min-h-0 print:bg-white">
      <style>{`
        @page { size: ${f.w}cm ${f.h}cm; margin: 0; }
        html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .pliego { --u: ${formato === 'columna' ? '1cqw' : '0.52cqh'}; container-type: size; aspect-ratio: ${f.w} / ${f.h}; height: 88vh; }
        @media print {
          html, body { margin: 0; background: #ffffff !important; }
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
        {/* Sencillo a propósito: blanco y negro, sin logo ni colores. */}
        <div className="pliego relative overflow-hidden bg-white">
          {/* El relleno va adentro: las unidades cq se miden contra el contenido del pliego. */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-evenly text-center text-black"
            style={{ padding: u(6), fontFamily: 'Arial, Helvetica, sans-serif' }}
          >
            <h1
              className="font-bold uppercase"
              style={{ fontSize: u(formato === 'columna' ? 16 : 17), lineHeight: 0.92, letterSpacing: '-0.02em' }}
            >
              Se
              <br />
              arrienda
            </h1>

            <div style={{ width: u(formato === 'columna' ? 78 : 56) }}>
              <div className="[&>svg]:block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
            </div>

            <div>
              <p className="font-bold" style={{ fontSize: u(formato === 'columna' ? 7.4 : 6.4), lineHeight: 1.15 }}>
                {WEB_VISIBLE}
              </p>
              <p
                className="font-bold"
                style={{ fontSize: u(formato === 'columna' ? 12.5 : 10), lineHeight: 1.1, marginTop: u(4) }}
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
