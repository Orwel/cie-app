import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Lightbulb } from 'lucide-react';
import AppShell from '@/components/shell/AppShell';
import WhatsAppButton from '../../components/WhatsAppButton';
import Compartir from '@/components/blog/Compartir';
import { TextoRico, textoPlano } from '@/components/blog/TextoRico';
import { ARTICULOS, buscarArticulo, fechaLarga } from '@/data/blog';
import { AIRBNBS, slugLoft } from '@/data/airbnbs';
import { SITE_URL, urlAbsoluta, whatsappUrl } from '@/lib/site';

type Props = { params: { slug: string } };

export const dynamicParams = false;

export function generateStaticParams() {
  return ARTICULOS.map((a) => ({ slug: a.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const a = buscarArticulo(params.slug);
  if (!a) return {};
  const ruta = `/blog/${a.slug}`;
  return {
    title: `${a.titulo} | Cielocanto`,
    description: a.descripcion,
    alternates: { canonical: ruta },
    openGraph: {
      title: a.titulo,
      description: a.descripcion,
      url: ruta,
      type: 'article',
      publishedTime: a.fecha,
      modifiedTime: a.actualizado ?? a.fecha,
      locale: 'es_CO',
      siteName: 'Cielocanto',
    },
    twitter: { card: 'summary_large_image', title: a.titulo, description: a.descripcion },
  };
}

export default function ArticuloPage({ params }: Props) {
  const a = buscarArticulo(params.slug);
  if (!a) notFound();
  const url = urlAbsoluta(`/blog/${a.slug}`);
  const otros = ARTICULOS.filter((o) => o.slug !== a.slug).slice(0, 3);

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: a.titulo,
      description: a.descripcion,
      datePublished: a.fecha,
      dateModified: a.actualizado ?? a.fecha,
      inLanguage: 'es-CO',
      mainEntityOfPage: url,
      image: `${url}/opengraph-image`,
      author: { '@type': 'Organization', name: 'Cielocanto', url: SITE_URL },
      publisher: { '@type': 'Organization', name: 'Cielocanto', url: SITE_URL },
      keywords: a.palabraClave,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: a.faq.map((f) => ({
        '@type': 'Question',
        name: f.p,
        acceptedAnswer: { '@type': 'Answer', text: f.r },
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: urlAbsoluta('/blog') },
        { '@type': 'ListItem', position: 3, name: a.titulo, item: url },
      ],
    },
  ];

  return (
    <AppShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <article className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6 lg:pt-10">
        <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm text-gris hover:text-crema">
          <ArrowLeft size={16} aria-hidden /> Blog
        </Link>

        <header className="mt-5">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold uppercase tracking-widest text-ambar">{a.etiqueta}</span>
            <span className="text-xs text-gris">
              <time dateTime={a.fecha}>{fechaLarga(a.fecha)}</time> · {a.minutos} min de lectura
            </span>
          </div>
          <h1 className="mt-3 font-display text-[34px] font-semibold leading-[1.08] tracking-tight sm:text-5xl">
            {a.titulo}
          </h1>
          <p className="mt-4 text-[17px] leading-relaxed text-gris">{a.descripcion}</p>
          <div className="mt-5">
            <Compartir url={url} texto={a.tituloCorto} />
          </div>
        </header>

        <div className="mt-8 flex flex-col gap-5 text-[17px] leading-[1.75] text-crema/90">
          {a.cuerpo.map((b, i) => {
            switch (b.t) {
              case 'h2':
                return (
                  <h2 key={i} className="mt-4 font-display text-2xl font-semibold leading-snug text-crema">
                    {b.x}
                  </h2>
                );
              case 'ul':
                return (
                  <ul key={i} className="flex flex-col gap-2 pl-1">
                    {b.items.map((it) => (
                      <li key={it} className="flex gap-3">
                        <span className="mt-[11px] h-2 w-2 shrink-0 rounded-full bg-ambar" aria-hidden />
                        <span>
                          <TextoRico texto={it} />
                        </span>
                      </li>
                    ))}
                  </ul>
                );
              case 'tip':
                return (
                  <aside key={i} className="glass flex gap-3 border-ambar/30 bg-ambar/[0.07] p-4 text-[16px]">
                    <Lightbulb size={20} className="mt-1 shrink-0 text-ambar" aria-hidden />
                    <p>
                      <TextoRico texto={b.x} />
                    </p>
                  </aside>
                );
              default:
                return (
                  <p key={i}>
                    <TextoRico texto={b.x} />
                  </p>
                );
            }
          })}
        </div>

        <section className="mt-12">
          <h2 className="font-display text-2xl font-semibold">Preguntas frecuentes</h2>
          <div className="mt-4 flex flex-col gap-3">
            {a.faq.map((f) => (
              <details key={f.p} className="glass group p-4 open:bg-white/[0.07]">
                <summary className="cursor-pointer list-none font-medium marker:hidden">
                  <span className="flex items-center justify-between gap-3">
                    {f.p}
                    <span className="text-ambar transition group-open:rotate-45" aria-hidden>
                      +
                    </span>
                  </span>
                </summary>
                <p className="mt-3 text-gris">{textoPlano(f.r)}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="glass mt-12 flex flex-col gap-4 border-ambar/30 p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold">¿Buscas apartaestudio en Chapinero?</h2>
          <p className="text-gris">
            Lofts para 2 personas a 5 minutos a pie de la Zona T, con cocina, zona de trabajo y wifi. Por semanas o por
            meses.
          </p>
          <div className="flex flex-wrap gap-2">
            {AIRBNBS.map((l) => (
              <Link key={l.codigo} href={`/airbnbs/${slugLoft(l)}`} className="chip hover:border-ambar/50 hover:text-crema">
                Loft {l.codigo}
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/airbnbs" className="btn-ambar">
              Ver los lofts
            </Link>
            <a
              href={whatsappUrl(`Hola, leí "${a.tituloCorto}" y quisiera información de un apartaestudio.`)}
              target="_blank"
              rel="noopener"
              className="btn-glass"
            >
              Preguntar por WhatsApp
            </a>
          </div>
        </section>

        <div className="mt-10">
          <Compartir url={url} texto={a.tituloCorto} />
        </div>

        <section className="mt-12">
          <h2 className="font-display text-xl font-semibold">Sigue leyendo</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {otros.map((o) => (
              <Link key={o.slug} href={`/blog/${o.slug}`} className="glass flex flex-col gap-2 p-4 hover:border-ambar/40">
                <span className="text-2xl" aria-hidden>
                  {o.emoji}
                </span>
                <span className="text-sm font-medium leading-snug">{o.titulo}</span>
              </Link>
            ))}
          </div>
        </section>
      </article>
      <WhatsAppButton />
    </AppShell>
  );
}
