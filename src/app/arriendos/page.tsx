import Image from 'next/image';
import Link from 'next/link';
import { CalendarCheck, Check, MapPin } from 'lucide-react';
import AppShell from '@/components/shell/AppShell';
import ContactoNeon from '@/components/arriendos/ContactoNeon';
import { DISPONIBLES, type Espacio } from '@/data/arriendos';
import { seo } from '@/lib/seo';

/**
 * cielocanto.com/arriendos: a donde lleva el QR del pliego «Se arrienda».
 * Muestra lo disponible en src/data/arriendos.ts con solo lo clave y empuja
 * a WhatsApp (neón) o a llamar. El pliego no se reimprime: se edita la lista.
 */

const principal = DISPONIBLES[0];

export const metadata = seo({
  titulo: principal
    ? `Se arrienda: ${principal.tipo.toLowerCase()} en Chapinero, Bogotá`
    : 'Espacios en arriendo en Chapinero, Bogotá',
  tituloSocial: principal ? `Se arrienda: ${principal.titulo}` : 'Se arrienda en Chapinero',
  descripcion: principal
    ? `${principal.titulo}. ${principal.ubicacion}. ${principal.precio} ${principal.notaPrecio ?? ''}. Escríbenos por WhatsApp.`
    : 'Locales y espacios en arriendo de Cielocanto en Chapinero, Bogotá. Escríbenos por WhatsApp.',
  ruta: '/arriendos',
  etiqueta: 'Se arrienda',
  datos: principal ? principal.datos.slice(0, 3).map((d) => `${d.valor} · ${d.etiqueta}`) : undefined,
  imagen: principal?.fotos[0],
});

function Llamado({ mensaje }: { mensaje: string }) {
  return (
    <div>
      <p className="mb-3 text-center font-display text-lg font-bold uppercase tracking-widest">
        <span className="neon-flecha mr-2 inline-block" aria-hidden>
          ↓
        </span>
        ¿Te interesa?
        <span className="neon-flecha ml-2 inline-block" aria-hidden>
          ↓
        </span>
      </p>
      <ContactoNeon mensaje={mensaje} />
      <p className="mt-3 text-center text-sm text-gris">Te respondemos por WhatsApp y coordinamos la visita.</p>
    </div>
  );
}

function FichaEspacio({ e, primero }: { e: Espacio; primero: boolean }) {
  return (
    <article className="grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
      {/* Fotos */}
      <div className="order-2 min-w-0 lg:order-1">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10">
          <Image
            src={e.fotos[0]}
            alt={`${e.titulo}: fachada`}
            fill
            priority={primero}
            sizes="(max-width: 1024px) 100vw, 55vw"
            className="object-cover"
          />
        </div>
        <div className="no-scrollbar mt-3 flex snap-x gap-3 overflow-x-auto">
          {e.fotos.slice(1).map((f, i) => (
            <div
              key={f}
              className="relative aspect-[4/3] w-40 shrink-0 snap-start overflow-hidden rounded-xl border border-white/10 sm:w-48"
            >
              <Image src={f} alt={`${e.titulo}: foto ${i + 2}`} fill sizes="200px" className="object-cover" />
            </div>
          ))}
        </div>

        <ul className="mt-6 space-y-2">
          {e.claves.map((c) => (
            <li key={c} className="flex gap-3 text-[15px] leading-relaxed">
              <Check size={20} className="mt-0.5 shrink-0 text-ambar" aria-hidden />
              {c}
            </li>
          ))}
        </ul>
        <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-gris">Ideal para</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {e.usos.map((u) => (
            <span key={u} className="chip">
              {u}
            </span>
          ))}
        </div>
      </div>

      {/* Lo clave + llamado a la acción */}
      <div className="order-1 min-w-0 lg:order-2">
        <div className="lg:sticky lg:top-24">
          <span className="chip border-ambar/50 text-ambar">Se arrienda · {e.tipo}</span>
          <h1 className="mt-3 font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">{e.titulo}</h1>
          <p className="mt-3 flex items-start gap-2 text-gris">
            <MapPin size={18} className="mt-0.5 shrink-0 text-ambar" aria-hidden />
            {e.ubicacion}
          </p>

          <div className="mt-5 flex flex-wrap items-end gap-x-4 gap-y-1">
            <span className="font-display text-5xl font-bold text-ambar sm:text-6xl">{e.precio}</span>
            {e.notaPrecio && <span className="pb-2 text-sm text-gris">{e.notaPrecio}</span>}
          </div>
          {e.entrega && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white/[0.06] px-3 py-2 text-sm">
              <CalendarCheck size={18} className="text-ambar" aria-hidden />
              Entrega: <strong>{e.entrega}</strong>
            </p>
          )}

          <dl className="mt-6 grid grid-cols-2 gap-3">
            {e.datos.map((d) => (
              <div key={d.valor} className="glass p-4">
                <dt className="font-display text-2xl font-bold">{d.valor}</dt>
                <dd className="mt-0.5 text-sm leading-snug text-gris">{d.etiqueta}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8">
            <Llamado mensaje={e.mensaje} />
          </div>
        </div>
      </div>
    </article>
  );
}

export default function ArriendosPage() {
  const mensajeGeneral = 'Hola, vi el aviso de Se Arrienda de Cielocanto y quiero información.';

  return (
    <AppShell hideTabs>
      <section className="mx-auto max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:pb-16 lg:pt-10">
        {DISPONIBLES.length === 0 ? (
          <div className="mx-auto max-w-xl py-10 text-center">
            <span className="chip border-ambar/50 text-ambar">Se arrienda</span>
            <h1 className="mt-4 font-display text-4xl font-bold leading-tight">Lo que teníamos ya se arrendó</h1>
            <p className="mt-3 text-gris">Escríbenos y te avisamos apenas tengamos el próximo espacio disponible.</p>
            <div className="mt-8">
              <Llamado mensaje={mensajeGeneral} />
            </div>
          </div>
        ) : (
          <div className="space-y-16">
            {DISPONIBLES.map((e, i) => (
              <FichaEspacio key={e.slug} e={e} primero={i === 0} />
            ))}
          </div>
        )}

        <p className="mt-16 text-center text-sm text-gris">
          ¿Buscas dónde vivir?{' '}
          <Link href="/airbnbs" className="text-ambar underline-offset-4 hover:underline">
            Apartaestudios amoblados por semanas o meses →
          </Link>
        </p>
      </section>

      {/* Barra fija en celular: el botón siempre a la mano */}
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-noche/90 px-4 pt-3 backdrop-blur-md lg:hidden">
        <div className="pb-safe mb-3">
          <ContactoNeon mensaje={principal?.mensaje ?? mensajeGeneral} fijo />
        </div>
      </div>
    </AppShell>
  );
}
