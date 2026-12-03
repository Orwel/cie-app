import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, Bath, BedDouble, Star, Users } from 'lucide-react';
import AppShell from '@/components/shell/AppShell';
import WhatsAppButton from '../../components/WhatsAppButton';
import Compartir from '@/components/blog/Compartir';
import { AIRBNBS, ANFITRIONA, airbnbUrl, buscarLoftPorSlug, nombreCama, slugLoft, tituloSinCodigo } from '@/data/airbnbs';
import { ARTICULOS } from '@/data/blog';
import { getAirbnbs, type AirbnbVista } from '@/lib/airbnb-live';
import { foto } from '@/lib/fotos';
import { seo } from '@/lib/seo';
import { SITE_URL, urlAbsoluta, whatsappUrl } from '@/lib/site';

type Props = { params: { codigo: string } };

// Las fotos y datos de Airbnb se refrescan cada 6 horas.
export const revalidate = 21600;
export const dynamicParams = false;

export function generateStaticParams() {
  return AIRBNBS.map((a) => ({ codigo: slugLoft(a) }));
}

async function cargar(slug: string): Promise<{ loft: AirbnbVista; todos: AirbnbVista[] } | null> {
  if (!buscarLoftPorSlug(slug)) return null;
  const todos = await getAirbnbs();
  const loft = todos.find((a) => slugLoft(a) === slug);
  return loft ? { loft, todos } : null;
}

const coma = (n: number) => n.toString().replace('.', ',');

const tituloLimpio = tituloSinCodigo;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const datos = await cargar(params.codigo);
  if (!datos) return {};
  const { loft } = datos;
  const titulo = tituloLimpio(loft);
  return seo({
    titulo: `Loft ${loft.codigo}: ${titulo} · Apartaestudio en Chapinero`,
    tituloSocial: titulo,
    descripcion: `${loft.resumen || 'Loft amoblado en Chapinero, Bogotá, cerca de la Zona T.'} Para ${loft.huespedes} personas.`.slice(0, 200),
    ruta: `/airbnbs/${slugLoft(loft)}`,
    etiqueta: `Loft ${loft.codigo}`,
    datos: [
      `${loft.huespedes} huéspedes · cama ${nombreCama(loft).split(' · ')[0].toLowerCase()}${loft.balcon ? ' · balcón' : ''}`,
      loft.calificacion ? `${coma(loft.calificacion)} de 5 · ${loft.resenas} reseñas en Airbnb` : 'Nuevo en Airbnb',
      loft.zona,
    ],
    imagen: loft.fotos[0],
    emoji: loft.balcon ? '🌇' : '🛋️',
  });
}

export default async function LoftPage({ params }: Props) {
  const datos = await cargar(params.codigo);
  if (!datos) notFound();
  const { loft: l, todos } = datos;
  const nombre = `Loft ${l.codigo}`;
  const titulo = tituloLimpio(l);
  const url = urlAbsoluta(`/airbnbs/${slugLoft(l)}`);
  const otros = todos.filter((o) => o.codigo !== l.codigo);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Accommodation',
    name: `${nombre} · ${titulo}`,
    description: l.resumen,
    url,
    image: l.fotos.slice(0, 4).map((f) => foto(f, 1200)),
    occupancy: { '@type': 'QuantitativeValue', maxValue: l.huespedes },
    numberOfBathroomsTotal: l.banos,
    bed: { '@type': 'BedDetails', typeOfBed: nombreCama(l) },
    amenityFeature: [
      { '@type': 'LocationFeatureSpecification', name: 'Cocina', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Wifi', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Zona de trabajo', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Balcón', value: l.balcon },
    ],
    address: { '@type': 'PostalAddress', addressLocality: 'Bogotá', addressRegion: 'Bogotá D.C.', addressCountry: 'CO' },
    containedInPlace: { '@type': 'LodgingBusiness', name: 'Cielocanto', url: SITE_URL },
  };

  return (
    <AppShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6 lg:pt-10">
        <Link href="/airbnbs" className="inline-flex items-center gap-1.5 text-sm text-gris hover:text-crema">
          <ArrowLeft size={16} aria-hidden /> Todos los lofts
        </Link>

        <header className="mt-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip border-ambar/50 text-ambar">{nombre}</span>
            {l.piso ? <span className="chip">Piso {l.piso}</span> : null}
            <span className="chip">{l.zona}</span>
            {l.calificacion ? (
              <span className="chip">
                <Star size={13} className="fill-ambar text-ambar" aria-hidden />
                <strong className="text-crema">{coma(l.calificacion)}</strong> · {l.resenas} reseñas
              </span>
            ) : (
              <span className="chip text-ambar">Nuevo</span>
            )}
          </div>
          <h1 className="font-display text-[34px] font-semibold leading-[1.08] tracking-tight sm:text-5xl">{titulo}</h1>
          <p className="max-w-2xl text-[17px] leading-relaxed text-gris">
            Apartaestudio amoblado en Chapinero, Bogotá, cerca de la Zona T. {l.resumen}
          </p>
        </header>

        {l.fotos.length > 0 && (
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:grid-rows-2">
            {l.fotos.slice(0, 5).map((f, i) => (
              <div
                key={f}
                className={`relative overflow-hidden rounded-2xl bg-noche-3 ${
                  i === 0 ? 'col-span-2 aspect-[4/3] sm:row-span-2 sm:aspect-auto' : 'aspect-[4/3]'
                }`}
              >
                <Image
                  src={foto(f, i === 0 ? 1200 : 480)}
                  alt={`${nombre}, foto ${i + 1}`}
                  fill
                  unoptimized
                  sizes={i === 0 ? '(min-width: 640px) 50vw, 100vw' : '25vw'}
                  className="object-cover"
                  priority={i === 0}
                />
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="glass flex flex-col gap-1 p-4">
            <Users size={20} className="text-ambar" aria-hidden />
            <span className="text-sm text-gris">Huéspedes</span>
            <strong className="font-display text-lg">{l.huespedes}</strong>
          </div>
          <div className="glass flex flex-col gap-1 p-4">
            <BedDouble size={20} className="text-ambar" aria-hidden />
            <span className="text-sm text-gris">Cama</span>
            <strong className="font-display text-lg">{nombreCama(l).split(' · ')[0]}</strong>
          </div>
          <div className="glass flex flex-col gap-1 p-4">
            <Bath size={20} className="text-ambar" aria-hidden />
            <span className="text-sm text-gris">Baños</span>
            <strong className="font-display text-lg">{l.banos}</strong>
          </div>
        </div>

        <ul className="mt-5 flex flex-wrap gap-2">
          {[...l.destacados, 'Cocina', 'Wifi', 'Zona de trabajo', ...(l.balcon ? ['Balcón'] : [])]
            .filter((v, i, arr) => arr.indexOf(v) === i)
            .map((d) => (
              <li key={d} className="chip">
                {d}
              </li>
            ))}
        </ul>

        <div className="mt-7 flex flex-wrap gap-3">
          <a href={airbnbUrl(l.airbnbId)} target="_blank" rel="noopener" className="btn-ambar">
            Reservar en Airbnb <ArrowUpRight size={18} aria-hidden />
          </a>
          <a
            href={whatsappUrl(`Hola, me interesa el ${nombre} (${titulo}) de Cielocanto. ¿Tienen disponibilidad?`)}
            target="_blank"
            rel="noopener"
            className="btn-glass"
          >
            Estadía larga: escríbenos
          </a>
        </div>
        <p className="mt-3 text-sm text-gris">
          Anfitriona: {ANFITRIONA.nombre} · {ANFITRIONA.respuesta.toLowerCase()}.
        </p>

        <div className="mt-8">
          <Compartir url={url} texto={`${nombre} en Chapinero: ${titulo}`} />
        </div>

        <section className="mt-12">
          <h2 className="font-display text-xl font-semibold">Otros lofts</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {otros.map((o) => (
              <Link key={o.codigo} href={`/airbnbs/${slugLoft(o)}`} className="glass flex flex-col gap-1 p-4 hover:border-ambar/40">
                <span className="font-display text-xl font-bold text-ambar">{o.codigo}</span>
                <span className="line-clamp-2 text-sm">{tituloLimpio(o)}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-xl font-semibold">Antes de llegar</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {ARTICULOS.slice(0, 3).map((a) => (
              <Link key={a.slug} href={`/blog/${a.slug}`} className="glass flex flex-col gap-2 p-4 hover:border-ambar/40">
                <span className="text-2xl" aria-hidden>
                  {a.emoji}
                </span>
                <span className="text-sm font-medium leading-snug">{a.titulo}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
      <WhatsAppButton />
    </AppShell>
  );
}
