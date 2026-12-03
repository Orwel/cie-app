import type { Metadata } from 'next';
import Link from 'next/link';
import AppShell from '@/components/shell/AppShell';
import WhatsAppButton from '../components/WhatsAppButton';
import BuildingPlan from './components/BuildingPlan';
import { AIRBNBS, nombreCama, slugLoft } from '@/data/airbnbs';

export const metadata: Metadata = {
  title: 'Apartaestudios amoblados en Chapinero, Bogotá: elige tu loft | Cielocanto',
  description:
    'Lofts amoblados para 2 personas en Chapinero, Bogotá, a pasos de la Zona T. Con cocina, wifi y zona de trabajo; algunos con balcón. Reserva en Airbnb o escríbenos.',
  alternates: { canonical: '/airbnbs' },
  openGraph: {
    title: 'Apartaestudios en Chapinero: elige tu loft',
    description: 'Lofts amoblados para 2 personas a pasos de la Zona T.',
    url: '/airbnbs',
    type: 'website',
  },
};

export default function AirbnbsPage() {
  return (
    <AppShell>
      <BuildingPlan />
      {/* Enlaces rastreables a cada loft: el plano interactivo usa botones. */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <h2 className="font-display text-2xl font-semibold">Todos los apartaestudios</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {AIRBNBS.map((a) => (
            <Link
              key={a.codigo}
              href={`/airbnbs/${slugLoft(a)}`}
              className="glass flex flex-col gap-1 p-4 hover:border-ambar/40"
            >
              <span className="font-display text-xl font-bold text-ambar">Loft {a.codigo}</span>
              <span className="font-medium">{a.titulo}</span>
              <span className="text-sm text-gris">
                {a.huespedes} huéspedes · {nombreCama(a)}
                {a.balcon ? ' · balcón' : ''}
              </span>
            </Link>
          ))}
        </div>
        <p className="mt-6 max-w-3xl text-sm leading-relaxed text-gris">
          Apartaestudios amoblados en Bogotá, en el sector de Chapinero, a 5 minutos a pie de Atlantis Plaza y la Zona
          T. Todos tienen cocina, wifi y zona de trabajo, para estadías por semanas o por meses. ¿Primera vez en la
          ciudad? Lee la{' '}
          <Link href="/blog/apartaestudios-en-bogota-guia" className="text-ambar underline underline-offset-4">
            guía para elegir un apartaestudio en Bogotá
          </Link>
          .
        </p>
      </section>
      <WhatsAppButton />
    </AppShell>
  );
}
