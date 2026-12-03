import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, Bath, BedDouble, Star, Users } from 'lucide-react';
import AppShell from '@/components/shell/AppShell';
import WhatsAppButton from '../../components/WhatsAppButton';
import Compartir from '@/components/blog/Compartir';
import { AIRBNBS, ANFITRIONA, airbnbUrl, buscarLoftPorSlug, nombreCama, slugLoft } from '@/data/airbnbs';
import { ARTICULOS } from '@/data/blog';
import { SITE_URL, urlAbsoluta, whatsappUrl } from '@/lib/site';

type Props = { params: { codigo: string } };

export const dynamicParams = false;

export function generateStaticParams() {
  return AIRBNBS.map((a) => ({ codigo: slugLoft(a) }));
}

function nombreLoft(codigo: string) {
  return `Loft ${codigo}`;
}

export function generateMetadata({ params }: Props): Metadata {
  const l = buscarLoftPorSlug(params.codigo);
  if (!l) return {};
  const ruta = `/airbnbs/${slugLoft(l)}`;
  const titulo = `${nombreLoft(l.codigo)}: ${l.titulo} · Apartaestudio en Chapinero`;
  return {
    title: `${titulo} | Cielocanto`,
    description: `${l.descripcion} Para ${l.huespedes} personas en Chapinero, Bogotá.`,
    alternates: { canonical: ruta },
    openGraph: { title: titulo, description: l.descripcion, url: ruta, type: 'website', siteName: 'Cielocanto', locale: 'es_CO' },
    twitter: { card: 'summary_large_image', title: titulo, description: l.descripcion },
  };
}

export default function LoftPage({ params }: Props) {
  const l = buscarLoftPorSlug(params.codigo);
  if (!l) notFound();
  const nombre = nombreLoft(l.codigo);
  const url = urlAbsoluta(`/airbnbs/${slugLoft(l)}`);
  const otros = AIRBNBS.filter((o) => o.codigo !== l.codigo);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Accommodation',
    name: `${nombre} · ${l.titulo}`,
    description: l.descripcion,
    url,
    occupancy: { '@type': 'QuantitativeValue', maxValue: l.huespedes },
    numberOfBathroomsTotal: l.banos,
    bed: { '@type': 'BedDetails', typeOfBed: nombreCama(l) },
    amenityFeature: [
      { '@type': 'LocationFeatureSpecification', name: 'Cocina', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Wifi', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Zona de trabajo', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Balcón', value: l.balcon },
    ],
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Bogotá',
      addressRegion: 'Bogotá D.C.',
      addressCountry: 'CO',
    },
    containedInPlace: { '@type': 'LodgingBusiness', name: 'Cielocanto', url: SITE_URL },
  };

  return (
    <AppShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mx-auto max-w-4xl px-4 pb-16 pt-6 sm:px-6 lg:pt-10">
        <Link href="/airbnbs" className="inline-flex items-center gap-1.5 text-sm text-gris hover:text-crema">
          <ArrowLeft size={16} aria-hidden /> Todos los lofts
        </Link>

        <header className="mt-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip border-ambar/50 text-ambar">{nombre}</span>
            {l.piso ? <span className="chip">Piso {l.piso}</span> : null}
            {l.calificacion ? (
              <span className="chip">
                <Star size={13} className="fill-ambar text-ambar" aria-hidden />
                <strong className="text-crema">{l.calificacion.toString().replace('.', ',')}</strong> · {l.resenas}{' '}
                reseñas
              </span>
            ) : null}
          </div>
          <h1 className="font-display text-[34px] font-semibold leading-[1.08] tracking-tight sm:text-5xl">
            {l.titulo}
          </h1>
          <p className="max-w-2xl text-[17px] leading-relaxed text-gris">
            Apartaestudio amoblado en Chapinero, Bogotá, cerca de la Zona T. {l.descripcion}
          </p>
        </header>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="glass flex flex-col gap-1 p-4">
            <Users size={20} className="text-ambar" aria-hidden />
            <span className="text-sm text-gris">Huéspedes</span>
            <strong className="font-display text-lg">{l.huespedes}</strong>
          </div>
          <div className="glass flex flex-col gap-1 p-4">
            <BedDouble size={20} className="text-ambar" aria-hidden />
            <span className="text-sm text-gris">Cama</span>
            <strong className="font-display text-lg">{nombreCama(l)}</strong>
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
            href={whatsappUrl(`Hola, me interesa el ${nombre} (${l.titulo}) de Cielocanto. ¿Tienen disponibilidad?`)}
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
          <Compartir url={url} texto={`${nombre} en Chapinero: ${l.titulo}`} />
        </div>

        <section className="mt-12">
          <h2 className="font-display text-xl font-semibold">Otros lofts del edificio</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {otros.map((o) => (
              <Link
                key={o.codigo}
                href={`/airbnbs/${slugLoft(o)}`}
                className="glass flex items-center gap-4 p-4 hover:border-ambar/40"
              >
                <span className="font-display text-2xl font-bold text-ambar">{o.codigo}</span>
                <span className="text-sm">{o.titulo}</span>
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
