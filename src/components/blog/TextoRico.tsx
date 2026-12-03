import Link from 'next/link';
import type { ReactNode } from 'react';

/** Convierte [texto](/ruta) en enlace y **texto** en negrita. Nada más. */
export function TextoRico({ texto }: { texto: string }) {
  const partes: ReactNode[] = [];
  const patron = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*/g;
  let ultimo = 0;
  let m: RegExpExecArray | null;
  while ((m = patron.exec(texto))) {
    if (m.index > ultimo) partes.push(texto.slice(ultimo, m.index));
    if (m[1]) {
      const href = m[2];
      partes.push(
        href.startsWith('/') ? (
          <Link key={m.index} href={href} className="text-ambar underline decoration-ambar/40 underline-offset-4 hover:decoration-ambar">
            {m[1]}
          </Link>
        ) : (
          <a key={m.index} href={href} target="_blank" rel="noopener" className="text-ambar underline underline-offset-4">
            {m[1]}
          </a>
        )
      );
    } else {
      partes.push(
        <strong key={m.index} className="font-semibold text-crema">
          {m[3]}
        </strong>
      );
    }
    ultimo = m.index + m[0].length;
  }
  if (ultimo < texto.length) partes.push(texto.slice(ultimo));
  return <>{partes}</>;
}

/** Texto plano para JSON-LD y descripciones. */
export function textoPlano(texto: string) {
  return texto.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1');
}
