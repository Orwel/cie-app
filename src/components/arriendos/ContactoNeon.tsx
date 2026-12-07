'use client';

import { MessageCircle, Phone } from 'lucide-react';
import { event } from '@/lib/gtag';
import { WHATSAPP, whatsappUrl } from '@/lib/site';

/** Teléfono para mostrar: 311 346 3082. */
export const TELEFONO_VISIBLE = WHATSAPP.replace(/^57(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');

/**
 * El llamado a la acción de /arriendos: WhatsApp en neón que titila (lo principal)
 * y «Llamar» debajo. Lo demás de la página solo existe para traer a la gente aquí.
 */
export default function ContactoNeon({ mensaje, fijo = false }: { mensaje: string; fijo?: boolean }) {
  const clic = (canal: 'whatsapp' | 'llamada') => event(`arriendos_${canal}`, 'engagement', 'arriendos', 1);

  return (
    <div className={fijo ? 'flex gap-2' : 'flex flex-col items-stretch gap-3'}>
      <a
        href={whatsappUrl(mensaje)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => clic('whatsapp')}
        className={`neon-wa flex flex-1 items-center justify-center gap-3 rounded-2xl font-display font-bold uppercase tracking-wide text-[#04140b] ${
          fijo ? 'min-h-[56px] px-4 text-base' : 'min-h-[72px] px-5 text-lg sm:text-2xl'
        }`}
      >
        <MessageCircle size={fijo ? 22 : 28} strokeWidth={2.5} aria-hidden />
        {fijo ? 'Escríbenos' : 'Haz clic aquí y escríbenos'}
      </a>
      <a
        href={`tel:+${WHATSAPP}`}
        onClick={() => clic('llamada')}
        className={`neon-tel flex items-center justify-center gap-2 rounded-2xl border-2 font-display font-semibold ${
          fijo ? 'min-h-[56px] px-4 text-base' : 'min-h-[56px] px-6 text-lg'
        }`}
        aria-label={`Llamar al ${TELEFONO_VISIBLE}`}
      >
        <Phone size={20} strokeWidth={2.5} aria-hidden />
        {fijo ? 'Llamar' : `O llámanos: ${TELEFONO_VISIBLE}`}
      </a>
    </div>
  );
}
