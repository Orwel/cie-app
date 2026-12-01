import AppShell from '@/components/shell/AppShell';
import WhatsAppButton from '../components/WhatsAppButton';
import BuildingPlan from './components/BuildingPlan';

export const metadata = {
  title: 'Lofts en Chapinero | Cielocanto',
  description: 'Lofts para 2 personas en Chapinero, Bogotá, a pasos de la Zona T. Reserva en Airbnb.',
};

export default function AirbnbsPage() {
  return (
    <AppShell>
      <BuildingPlan />
      <WhatsAppButton />
    </AppShell>
  );
}
