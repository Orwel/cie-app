import AppShell from '@/components/shell/AppShell';
import CleaningWizard from './components/CleaningWizard';

export const metadata = {
  title: 'Checklist de limpieza | Cielocanto',
  description: 'Checklist paso a paso para el equipo de limpieza de los Airbnbs de Cielocanto.',
  robots: { index: false },
};

export default function LimpiezaPage() {
  return (
    <AppShell hideTabs>
      <CleaningWizard />
    </AppShell>
  );
}
