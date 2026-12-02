import AppShell from '@/components/shell/AppShell';
import ListingsExplorer from '@/components/airbnbs/ListingsExplorer';
import WhatsAppButton from '../components/WhatsAppButton';
import { getAirbnbs } from '@/lib/airbnb-live';

export const revalidate = 21600;

export const metadata = {
  title: 'Lofts en Chapinero | Cielocanto',
  description: 'Lofts para 2 y 3 personas en Chapinero, Bogotá, a pasos de la Zona T. Reserva en Airbnb.',
};

export default async function AirbnbsPage() {
  const lofts = await getAirbnbs();
  return (
    <AppShell>
      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Explora los lofts</h1>
        <p className="mb-6 mt-2 max-w-xl text-gris">
          Mira las fotos, filtra por lo que necesitas o recorre el edificio piso por piso.
        </p>
        <ListingsExplorer listings={lofts} vistaInicial="edificio" />
      </section>
      <WhatsAppButton />
    </AppShell>
  );
}
