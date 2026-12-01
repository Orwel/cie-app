import AppShell from '@/components/shell/AppShell';
import WhatsAppButton from '../components/WhatsAppButton';
import WasherBooking from './components/WasherBooking';

export const metadata = {
  title: 'Reserva de lavadora | Cielocanto',
  description: 'Reserva tu turno en la torre lavadora y secadora de Cielocanto.',
};

export default function ReservasPage() {
  return (
    <AppShell>
      <WasherBooking />
      <WhatsAppButton />
    </AppShell>
  );
}
