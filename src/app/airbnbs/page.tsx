import Link from 'next/link';
import AppShell from '@/components/shell/AppShell';
import ListingsExplorer from '@/components/airbnbs/ListingsExplorer';
import WhatsAppButton from '../components/WhatsAppButton';
import { ANFITRIONA, nombreCama, slugLoft, tituloSinCodigo } from '@/data/airbnbs';
import { getAirbnbs } from '@/lib/airbnb-live';
import { seo } from '@/lib/seo';
import { t as tr } from '@/lib/i18n';
import { getLang } from '@/lib/i18n-server';

export const revalidate = 21600;

export const metadata = seo({
  titulo: 'Apartaestudios amoblados en Chapinero, Bogotá: elige tu loft',
  tituloSocial: 'Explora los lofts: elige dónde quedarte en Chapinero',
  descripcion:
    'Lofts amoblados para 2 personas en Chapinero, Bogotá, a pasos de la Zona T. Con cocina, wifi y zona de trabajo; varios con balcón. Reserva en Airbnb o escríbenos.',
  ruta: '/airbnbs',
  etiqueta: 'Apartaestudios en Bogotá',
  emoji: '🏢',
  datos: [
    'Para 2 personas · cocina · wifi',
    'Varios con balcón',
    `${ANFITRIONA.calificacion.toString().replace('.', ',')} de 5 · ${ANFITRIONA.resenas} reseñas en Airbnb`,
  ],
});

export default async function AirbnbsPage() {
  const lang = getLang();
  const t = (es: string, en: string) => tr(lang, es, en);
  const lofts = await getAirbnbs(lang);
  return (
    <AppShell>
      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{t('Explora los lofts', 'Explore the lofts')}</h1>
        <p className="mb-6 mt-2 max-w-xl text-gris">
          {t(
            'Mira las fotos, filtra por lo que necesitas o recorre el edificio piso por piso.',
            'Browse the photos, filter by what you need or walk through the building floor by floor.'
          )}
        </p>
        <ListingsExplorer listings={lofts} vistaInicial="edificio" />
      </section>

      {/* Enlaces rastreables a cada loft: el explorador abre fichas en un modal. */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <h2 className="font-display text-2xl font-semibold">{t('Todos los apartaestudios', 'All studios')}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lofts.map((a) => (
            <Link
              key={a.codigo}
              href={`/airbnbs/${slugLoft(a)}`}
              className="glass flex flex-col gap-1 p-4 hover:border-ambar/40"
            >
              <span className="font-display text-xl font-bold text-ambar">Loft {a.codigo}</span>
              <span className="line-clamp-1 font-medium">{tituloSinCodigo(a)}</span>
              <span className="text-sm text-gris">
                {a.huespedes} {t('huéspedes', 'guests')} · {nombreCama(a, lang).split(' · ')[0]}
                {a.balcon ? ` · ${t('balcón', 'balcony')}` : ''}
              </span>
            </Link>
          ))}
        </div>
        {lang === 'en' ? (
          <p className="mt-6 max-w-3xl text-sm leading-relaxed text-gris">
            Furnished studios in Bogotá, in the Chapinero area, a 5-minute walk from Atlantis Plaza and the Zona T.
            All of them have a kitchen, wifi and a workspace, for stays of weeks or months.
          </p>
        ) : (
        <p className="mt-6 max-w-3xl text-sm leading-relaxed text-gris">
          Apartaestudios amoblados en Bogotá, en el sector de Chapinero, a 5 minutos a pie de Atlantis Plaza y la Zona
          T. Todos tienen cocina, wifi y zona de trabajo, para estadías por semanas o por meses. ¿Primera vez en la
          ciudad? Lee la{' '}
          <Link href="/blog/apartaestudios-en-bogota-guia" className="text-ambar underline underline-offset-4">
            guía para elegir un apartaestudio en Bogotá
          </Link>
          .
        </p>
        )}
      </section>
      <WhatsAppButton />
    </AppShell>
  );
}
