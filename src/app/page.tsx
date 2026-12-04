import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, CalendarDays, MapPin, Sparkles, Star, Store, Wifi } from 'lucide-react';
import AppShell from '@/components/shell/AppShell';
import HeroMosaic from '@/components/home/HeroMosaic';
import ListingsExplorer from '@/components/airbnbs/ListingsExplorer';
import WhatsAppButton from './components/WhatsAppButton';
import { ANFITRIONA } from '@/data/airbnbs';
import { ARTICULOS } from '@/data/blog';
import { getAirbnbs } from '@/lib/airbnb-live';
import { t as tr } from '@/lib/i18n';
import { getLang } from '@/lib/i18n-server';
import { ogPath, seo } from '@/lib/seo';
import { SITE_URL, WHATSAPP, urlAbsoluta } from '@/lib/site';

// Las fotos y datos de Airbnb se refrescan cada 6 horas.
export const revalidate = 21600;

const OG_INICIO = {
  titulo: 'Apartaestudios en Bogotá amoblados en Chapinero, Zona T',
  tituloSocial: 'Apartaestudios en Chapinero, a pasos de la Zona T',
  descripcion:
    'Apartaestudios amoblados en Bogotá para 2 personas, en Chapinero a pasos de la Zona T. Cocina, zona de trabajo y wifi. Por semanas o por meses.',
  ruta: '/',
  etiqueta: 'Apartaestudios en Bogotá',
  emoji: '🌇',
  datos: [
    `${ANFITRIONA.calificacion.toString().replace('.', ',')} de 5 · ${ANFITRIONA.resenas} reseñas en Airbnb`,
    'A 5 min a pie de Atlantis Plaza',
  ],
};

export const metadata = seo(OG_INICIO);

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'LodgingBusiness',
  name: 'Cielocanto',
  description: OG_INICIO.descripcion,
  url: SITE_URL,
  telephone: `+${WHATSAPP}`,
  image: urlAbsoluta(ogPath(OG_INICIO)),
  address: { '@type': 'PostalAddress', addressLocality: 'Bogotá', addressRegion: 'Bogotá D.C.', addressCountry: 'CO' },
  areaServed: 'Chapinero, Bogotá',
  amenityFeature: ['Cocina', 'Wifi', 'Zona de trabajo', 'Lavadora'].map((name) => ({
    '@type': 'LocationFeatureSpecification',
    name,
    value: true,
  })),
};

const coma = (n: number) => n.toString().replace('.', ',');

export default async function Home() {
  const lang = getLang();
  const t = (es: string, en: string) => tr(lang, es, en);
  const lofts = await getAirbnbs(lang);
  const num = (n: number) => (lang === 'en' ? n.toString() : coma(n));
  const conBalcon = lofts.filter((l) => l.balcon).length;

  return (
    <AppShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      {/* Hero */}
      <section className="relative mx-auto grid max-w-6xl items-center gap-6 px-4 pt-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-12 lg:pt-12">
        <div className="order-2 flex flex-col gap-6 lg:order-1">
          <p className="text-[12px] uppercase tracking-[0.3em] text-gris">Chapinero · Bogotá</p>
          <h1 className="font-display text-[42px] font-semibold leading-[1] tracking-tight sm:text-6xl">
            {lang === 'en' ? (
              <>
                {lofts.length} studios steps from the <span className="text-ambar">Zona T</span>.
              </>
            ) : (
              <>
                {lofts.length} apartaestudios a pasos de la <span className="text-ambar">Zona T</span>.
              </>
            )}
          </h1>
          <p className="max-w-xl text-[17px] leading-relaxed text-gris">
            {t(
              'Estudios en edificios antiguos remodelados, con cocina equipada, espacio de trabajo y wifi, a 5 minutos a pie de Atlantis Plaza. Sencillos, limpios y a buen precio, para una semana o para varios meses.',
              'Studios in renovated classic buildings, with a fully equipped kitchen, workspace and wifi, a 5-minute walk from Atlantis Plaza. Simple, clean and well priced, for a week or for several months.'
            )}
          </p>
          <dl className="grid max-w-md grid-cols-3 gap-3">
            <div className="glass p-3">
              <dt className="text-xs text-gris">{t('Calificación', 'Rating')}</dt>
              <dd className="mt-1 flex items-center gap-1 font-display text-xl font-semibold">
                <Star size={16} className="fill-ambar text-ambar" aria-hidden />
                {num(ANFITRIONA.calificacion)}
              </dd>
            </div>
            <div className="glass p-3">
              <dt className="text-xs text-gris">{t('Reseñas', 'Reviews')}</dt>
              <dd className="mt-1 font-display text-xl font-semibold">{ANFITRIONA.resenas}</dd>
            </div>
            <div className="glass p-3">
              <dt className="text-xs text-gris">{t('Con balcón', 'With balcony')}</dt>
              <dd className="mt-1 font-display text-xl font-semibold">{conBalcon}</dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-3">
            <a href="#lofts" className="btn-ambar">
              {t('Ver los lofts', 'See the lofts')} <ArrowDown size={18} aria-hidden />
            </a>
            <Link href="/reservas" className="btn-glass">
              {t('Reservar lavadora', 'Book the washer')}
            </Link>
          </div>
        </div>
        <div className="order-1 lg:order-2">
          <HeroMosaic items={lofts.map(({ codigo, titulo, fotos }) => ({ codigo, titulo, fotos: fotos.slice(0, 4) }))} />
        </div>
      </section>

      {/* Lofts */}
      <section id="lofts" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[12px] uppercase tracking-[0.3em] text-gris">{t('Nuestros lofts', 'Our lofts')}</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{t('Elige dónde quedarte', 'Choose where to stay')}</h2>
          </div>
          <p className="text-sm text-gris">{t('Fotos y calificaciones actualizadas desde Airbnb', 'Photos and ratings updated from Airbnb')}</p>
        </div>
        <ListingsExplorer listings={lofts} />
      </section>

      {/* Por qué */}
      <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-16 sm:grid-cols-3 sm:px-6">
        {[
          {
            icon: MapPin,
            titulo: t('Ubicación', 'Location'),
            d: t(
              'A 5 minutos a pie de la Zona T, Atlantis Plaza, restaurantes y universidades.',
              'A 5-minute walk from the Zona T, Atlantis Plaza, restaurants and universities.'
            ),
          },
          {
            icon: Wifi,
            titulo: t('Para trabajar', 'Work-friendly'),
            d: t(
              'Zona de trabajo en cada loft y wifi ultrarrápido en varios de ellos.',
              'A workspace in every loft and ultra-fast wifi in several of them.'
            ),
          },
          {
            icon: Sparkles,
            titulo: t('Limpieza verificada', 'Verified cleaning'),
            d: t(
              'Cada cambio de huésped sigue un checklist con video de cierre.',
              'Every turnover follows a checklist with a final video check.'
            ),
          },
        ].map(({ icon: Icon, titulo, d }) => (
          <div key={titulo} className="glass p-5">
            <Icon className="text-ambar" size={24} aria-hidden />
            <h3 className="mt-3 font-display text-lg font-semibold">{titulo}</h3>
            <p className="mt-1 text-sm leading-relaxed text-gris">{d}</p>
          </div>
        ))}
      </section>

      {/* Servicios */}
      <section className="mx-auto grid max-w-6xl gap-3 px-4 pb-16 sm:grid-cols-3 sm:px-6">
        {[
          { href: '/reservas', icon: CalendarDays, titulo: t('Lavadora', 'Washer & dryer'), d: t('Reserva tu turno de lavado y secado', 'Book your wash and dry slot') },
          { href: '/limpieza', icon: Sparkles, titulo: t('Equipo de limpieza', 'Cleaning team'), d: t('Checklist y tutoriales', 'Checklist and tutorials (in Spanish)') },
          { href: '/arriendos', icon: Store, titulo: t('Se arrienda', 'For rent'), d: t('Local comercial disponible', 'Retail space available') },
        ].map(({ href, icon: Icon, titulo, d }) => (
          <Link key={href} href={href} className="glass flex items-center gap-4 p-4 hover:border-ambar/40">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ambar/15 text-ambar">
              <Icon size={22} aria-hidden />
            </span>
            <span>
              <strong className="font-display">{titulo}</strong>
              <br />
              <span className="text-sm text-gris">{d}</span>
            </span>
          </Link>
        ))}
      </section>

      {/* Blog */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-display text-2xl font-semibold">{t('Guías para tu estadía en Bogotá', 'Guides for your stay in Bogotá (in Spanish)')}</h2>
          <Link href="/blog" className="text-sm text-ambar">
            {t('Ver el blog →', 'Read the blog →')}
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

      <footer className="border-t border-white/[0.06] py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 text-center">
          <Image src="/brand/cielocanto-vertical-blanco.png" alt="Cielocanto" width={480} height={392} className="h-20 w-auto opacity-90" />
          <p className="text-xs text-gris">Chapinero, Bogotá · {t('Anfitriona', 'Host')}: {ANFITRIONA.nombre}</p>
        </div>
      </footer>
      <WhatsAppButton />
    </AppShell>
  );
}
