import { seo } from '@/lib/seo';
import AppShell from '@/components/shell/AppShell';
import WhatsAppButton from '../components/WhatsAppButton';
import WasherBooking from './components/WasherBooking';

export const metadata = seo({
  titulo: 'Reserva de lavadora',
  tituloSocial: 'Reserva tu turno de lavadora',
  descripcion: 'Reserva tu turno en la torre lavadora y secadora de Cielocanto desde el celular.',
  ruta: '/reservas',
  etiqueta: 'Para huéspedes',
  emoji: '🧺',
});

export default function ReservasPage() {
  return (
    <AppShell>
      <WasherBooking />
      <WhatsAppButton />
    </AppShell>
  );
}
