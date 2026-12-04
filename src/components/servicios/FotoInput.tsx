'use client';

import { Camera, FileText, RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { prepararFoto } from './cliente';

export interface FotoLista {
  archivo: File;
  tomadaEn: string;
}

/**
 * Botón grande para tomar la foto con la cámara trasera del teléfono.
 * Muestra la vista previa ya sellada con fecha y hora.
 */
export default function FotoInput({
  etiqueta,
  texto = 'Tomar foto',
  permitirPdf = false,
  valor,
  onChange,
  existente,
}: {
  etiqueta: string;
  texto?: string;
  permitirPdf?: boolean;
  valor: FotoLista | null;
  onChange: (f: FotoLista | null) => void;
  existente?: string | null;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [vista, setVista] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);

  useEffect(() => {
    if (!valor || valor.archivo.type === 'application/pdf') return setVista(null);
    const url = URL.createObjectURL(valor.archivo);
    setVista(url);
    return () => URL.revokeObjectURL(url);
  }, [valor]);

  const elegir = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setProcesando(true);
    try {
      onChange(await prepararFoto(f, etiqueta));
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={ref}
        type="file"
        accept={permitirPdf ? 'image/*,application/pdf' : 'image/*'}
        capture={permitirPdf ? undefined : 'environment'}
        className="hidden"
        onChange={elegir}
      />
      {valor ? (
        <div className="glass overflow-hidden">
          {vista ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={vista} alt={`Foto: ${etiqueta}`} className="max-h-72 w-full object-contain bg-black" />
          ) : (
            <div className="flex items-center gap-2 p-4 text-sm"><FileText size={18} /> PDF listo</div>
          )}
          <button type="button" className="flex w-full items-center justify-center gap-2 py-3 text-sm text-ambar" onClick={() => ref.current?.click()}>
            <RefreshCw size={16} /> Repetir foto
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => ref.current?.click()}
          disabled={procesando}
          className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ambar/50 bg-ambar/5 text-ambar active:scale-[0.99]"
        >
          <Camera size={32} />
          <span className="font-semibold">{procesando ? 'Procesando…' : texto}</span>
          {existente && <span className="text-xs text-gris">Si no tomas otra, se deja la foto anterior</span>}
        </button>
      )}
    </div>
  );
}
