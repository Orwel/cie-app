import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import AppShell from '@/components/shell/AppShell';
import WhatsAppButton from '../components/WhatsAppButton';
import { ARTICULOS, fechaLarga } from '@/data/blog';

export const metadata: Metadata = {
  title: 'Blog: vivir en Bogotá y apartaestudios en Chapinero | Cielocanto',
  description:
    'Guías para quedarte en Bogotá por semanas o meses: cómo elegir un apartaestudio, vivir en Chapinero, trabajo remoto, llegada desde El Dorado y clima.',
  alternates: { canonical: '/blog' },
  openGraph: {
    title: 'Blog de Cielocanto: vivir en Bogotá',
    description: 'Guías para quedarte en Bogotá por semanas o meses, desde Chapinero.',
    url: '/blog',
    type: 'website',
  },
};

export default function BlogPage() {
  return (
    <AppShell>
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:pt-12">
        <span className="chip">Blog</span>
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
          Guías para vivir Bogotá desde Chapinero
        </h1>
        <p className="mt-3 max-w-2xl text-[17px] text-gris">
          Lo que nos preguntan los huéspedes antes de llegar: cómo elegir un apartaestudio, cómo es el barrio, cómo
          trabajar remoto y qué empacar.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ARTICULOS.map((a) => (
            <Link
              key={a.slug}
              href={`/blog/${a.slug}`}
              className="glass group flex flex-col gap-3 p-5 transition hover:border-ambar/40 hover:bg-white/[0.07]"
            >
              <span className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-widest text-ambar">{a.etiqueta}</span>
                <span className="text-3xl" aria-hidden>
                  {a.emoji}
                </span>
              </span>
              <h2 className="font-display text-xl font-semibold leading-snug">{a.titulo}</h2>
              <p className="line-clamp-3 text-sm text-gris">{a.descripcion}</p>
              <span className="mt-auto flex items-center justify-between pt-2 text-xs text-gris">
                <span>
                  {fechaLarga(a.fecha)} · {a.minutos} min
                </span>
                <ArrowRight size={16} className="text-ambar transition group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      </section>
      <WhatsAppButton />
    </AppShell>
  );
}
