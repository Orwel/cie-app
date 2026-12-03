import Link from 'next/link';
import { ArrowRight, BedDouble, CalendarDays, Sparkles, Star, Store } from 'lucide-react';
import AppShell from '@/components/shell/AppShell';
import HeroScene from '@/components/home/HeroScene';
import WhatsAppButton from './components/WhatsAppButton';
import type { Metadata } from 'next';
import { AIRBNBS, ANFITRIONA, slugLoft } from '@/data/airbnbs';
import { ARTICULOS } from '@/data/blog';
import { SITE_URL, WHATSAPP } from '@/lib/site';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'LodgingBusiness',
  name: 'Cielocanto',
  description:
    'Apartaestudios amoblados para 2 personas en Chapinero, Bogotá, a pasos de la Zona T. Estadías por semanas o por meses.',
  url: SITE_URL,
  telephone: `+${WHATSAPP}`,
  image: `${SITE_URL}/opengraph-image`,
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Bogotá',
    addressRegion: 'Bogotá D.C.',
    addressCountry: 'CO',
  },
  areaServed: 'Chapinero, Bogotá',
  amenityFeature: ['Cocina', 'Wifi', 'Zona de trabajo', 'Lavadora'].map((name) => ({
    '@type': 'LocationFeatureSpecification',
    name,
    value: true,
  })),
};

const ACCESOS = [
  { href: '/airbnbs', titulo: 'Apartaestudios', sub: 'Lofts para 2 personas', icon: BedDouble },
  { href: '/reservas', titulo: 'Lavadoras', sub: 'Reserva tu turno', icon: CalendarDays },
  { href: '/limpieza', titulo: 'Limpieza', sub: 'Checklist del equipo', icon: Sparkles },
  { href: '/local', titulo: 'Local', sub: 'En arriendo', icon: Store },
];

export default function Home() {
  return (
    <AppShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      <section className="mx-auto grid max-w-6xl items-center gap-2 px-4 pt-6 sm:px-6 lg:grid-cols-2 lg:gap-10 lg:pt-10">
        <div className="order-2 flex flex-col gap-5 lg:order-1">
          <div className="flex flex-wrap gap-2">
            <span className="chip">Chapinero · Zona T</span>
            <span className="chip">
              <Star size={13} className="fill-ambar text-ambar" aria-hidden />
              <strong className="text-crema">{ANFITRIONA.calificacion.toString().replace('.', ',')}</strong> ·{' '}
              {ANFITRIONA.resenas} reseñas
            </span>
            <span className="chip">{ANFITRIONA.respuesta}</span>
          </div>
          <h1 className="font-display text-[40px] font-semibold leading-[1.02] tracking-tight sm:text-6xl">
            Apartaestudios en Chapinero, a pasos de la Zona T.
          </h1>
          <p className="max-w-xl text-[17px] leading-relaxed text-gris">
            Estudios en un edificio antiguo remodelado, con cocina equipada, espacio de trabajo y wifi, a 5 minutos a
            pie de Atlantis Plaza. Sencillos, limpios y a buen precio, para una semana o para varios meses.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/airbnbs" className="btn-ambar">
              Ver apartaestudios
            </Link>
            <Link href="/reservas" className="btn-glass">
              Reservar lavadora
            </Link>
          </div>
        </div>
        <div className="order-1 lg:order-2">
          <HeroScene />
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl grid-cols-2 gap-3 px-4 py-10 sm:px-6 lg:grid-cols-4">
        {ACCESOS.map(({ href, titulo, sub, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="glass group flex flex-col gap-3 p-4 transition hover:border-ambar/40 hover:bg-white/[0.07] sm:p-5"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ambar/15 text-ambar">
              <Icon size={22} strokeWidth={1.8} aria-hidden />
            </span>
            <span className="flex items-end justify-between gap-2">
              <span>
                <strong className="font-display text-[17px]">{titulo}</strong>
                <br />
                <span className="text-sm text-gris">{sub}</span>
              </span>
              <ArrowRight size={18} className="text-ambar transition group-hover:translate-x-0.5" aria-hidden />
            </span>
          </Link>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-display text-2xl font-semibold">Nuestros lofts</h2>
          <Link href="/airbnbs" className="text-sm text-ambar">
            Ver el edificio →
          </Link>
        </div>
        <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-5">
          {AIRBNBS.map((a) => (
            <Link
              key={a.codigo}
              href={`/airbnbs/${slugLoft(a)}`}
              className="glass flex min-w-[220px] snap-start flex-col gap-2 p-4 hover:border-ambar/40 sm:min-w-0"
            >
              <span className="font-display text-3xl font-bold text-ambar">{a.codigo}</span>
              <span className="line-clamp-2 text-sm font-medium">{a.titulo}</span>
              <span className="mt-auto flex items-center gap-1 text-xs text-gris">
                <Star size={12} className="fill-ambar text-ambar" aria-hidden />
                {a.calificacion?.toString().replace('.', ',')} · {a.resenas} reseñas
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-display text-2xl font-semibold">Guías para tu estadía en Bogotá</h2>
          <Link href="/blog" className="text-sm text-ambar">
            Ver el blog →
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {ARTICULOS.slice(0, 3).map((a) => (
            <Link key={a.slug} href={`/blog/${a.slug}`} className="glass flex flex-col gap-2 p-4 hover:border-ambar/40">
              <span className="text-2xl" aria-hidden>
                {a.emoji}
              </span>
              <span className="font-medium leading-snug">{a.titulo}</span>
              <span className="line-clamp-2 text-sm text-gris">{a.descripcion}</span>
            </Link>
          ))}
        </div>
      </section>
      <WhatsAppButton />
    </AppShell>
  );
}
