'use client';

import { FileText, X } from 'lucide-react';
import { useState } from 'react';

/** Miniatura de una foto de evidencia; al tocarla se abre en grande con sus datos. */
export default function Evidencia({
  url,
  ruta,
  titulo,
  detalle,
  tamano = 'h-20 w-20',
}: {
  url?: string;
  ruta: string;
  titulo: string;
  detalle?: string[];
  tamano?: string;
}) {
  const [abierta, setAbierta] = useState(false);
  const pdf = ruta.endsWith('.pdf');
  if (!url) return <div className={`${tamano} shrink-0 rounded-xl bg-white/[0.06]`} title="Foto no disponible" />;
  if (pdf) {
    return (
      <a href={url} target="_blank" rel="noreferrer" className={`${tamano} flex shrink-0 flex-col items-center justify-center rounded-xl bg-white/[0.06] text-xs text-gris`}>
        <FileText /> PDF
      </a>
    );
  }
  return (
    <>
      <button type="button" onClick={() => setAbierta(true)} className={`shrink-0 ${tamano.includes('w-full') ? 'block w-full' : ''}`} aria-label={`Ver foto: ${titulo}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={titulo} className={`${tamano} rounded-xl object-cover`} />
      </button>
      {abierta && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-black/95" role="dialog" aria-label={titulo} onClick={() => setAbierta(false)}>
          <div className="flex items-start gap-3 p-3 text-sm">
            <div className="flex-1">
              <p className="font-semibold">{titulo}</p>
              {detalle?.map((d) => (
                <p key={d} className="break-all text-xs text-gris">{d}</p>
              ))}
            </div>
            <a href={url} target="_blank" rel="noreferrer" className="chip" onClick={(e) => e.stopPropagation()}>
              Abrir original
            </a>
            <button className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10" aria-label="Cerrar">
              <X />
            </button>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={titulo} className="min-h-0 flex-1 object-contain" />
        </div>
      )}
    </>
  );
}

export const fmtFechaHora = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString('es-CO', { timeZone: 'America/Bogota', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';
