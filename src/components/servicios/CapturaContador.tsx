'use client';

import { CheckCircle2, ChevronLeft, Droplets, Gauge, Lock, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import FotoInput, { type FotoLista } from './FotoInput';

interface Contador {
  id: string;
  nombre: string;
  serial: string | null;
  servicio: 'ENERGIA' | 'AGUA' | 'GAS' | null;
  unidad: string;
  instrucciones: string | null;
  cuando: string;
  quien: string;
  ultima: { fecha: string; valor: number } | null;
}

const fmt = (v: number) => new Intl.NumberFormat('es-CO', { maximumFractionDigits: 3 }).format(v);
const CLAVE_NOMBRE = 'servicios.nombre';

/**
 * Subir la foto de un contador sin PIN (arrendataria: luz del local; propietario:
 * agua). Solo pide foto y número: la fecha sale de la foto y el cálculo cuadra el
 * consumo con el periodo de cada factura. No muestra valores en pesos.
 */
export default function CapturaContador({ onEntrarConPin }: { onEntrarConPin: () => void }) {
  const [contadores, setContadores] = useState<Contador[] | null>(null);
  const [modo, setModo] = useState<'supabase' | 'local'>('supabase');
  const [elegido, setElegido] = useState<Contador | null>(null);
  const [nombre, setNombre] = useState('');
  const [foto, setFoto] = useState<FotoLista | null>(null);
  const [lectura, setLectura] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [err, setErr] = useState('');
  const [listo, setListo] = useState<string | null>(null);

  const cargar = () =>
    fetch('/api/servicios/contadores', { cache: 'no-store' })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? 'No se pudo cargar');
        setContadores(j.contadores);
        setModo(j.modo);
      })
      .catch((e) => setErr(e.message));

  useEffect(() => {
    setNombre(localStorage.getItem(CLAVE_NOMBRE) ?? '');
    cargar();
  }, []);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!elegido) return;
    setErr('');
    if (!foto) return setErr('Falta la foto del contador.');
    setEnviando(true);
    try {
      localStorage.setItem(CLAVE_NOMBRE, nombre.trim());
      const fd = new FormData();
      fd.set('submedidor_id', elegido.id);
      fd.set('lectura_actual', lectura);
      fd.set('foto', foto.archivo);
      fd.set('foto_tomada_en', foto.tomadaEn);
      const r = await fetch('/api/servicios/lectura', {
        method: 'POST',
        body: fd,
        headers: { 'x-nombre': encodeURIComponent(nombre.trim()) },
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? `Error ${r.status}`);
      setListo(`${fmt(Number(lectura.replace(',', '.')))} ${elegido.unidad}`);
      setElegido(null);
      setFoto(null);
      setLectura('');
      cargar();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Error');
    } finally {
      setEnviando(false);
    }
  };

  const icono = (c: Contador) => (c.servicio === 'ENERGIA' ? <Zap size={28} /> : c.servicio === 'AGUA' ? <Droplets size={28} /> : <Gauge size={28} />);
  const act = Number(lectura.replace(',', '.'));
  const consumo = elegido?.ultima && lectura && Number.isFinite(act) ? act - elegido.ultima.valor : null;

  return (
    <main className="min-h-[100dvh] bg-noche pb-16 text-crema">
      {modo === 'local' && <p className="bg-ambar/20 px-4 py-1.5 text-center text-xs text-ambar-claro">Modo local de prueba: los datos no van a Supabase.</p>}
      <div className="mx-auto flex max-w-lg flex-col gap-4 px-4 py-6">
        {elegido ? (
          <form onSubmit={enviar} className="flex flex-col gap-4">
            <button type="button" className="flex items-center gap-1 self-start text-sm text-gris" onClick={() => setElegido(null)}>
              <ChevronLeft size={16} /> Volver
            </button>
            <h1 className="font-display text-3xl font-semibold leading-tight">{elegido.nombre}</h1>
            {elegido.ultima && (
              <p className="rounded-xl bg-white/[0.04] p-3 text-sm text-gris">
                Última lectura: <b className="text-crema tabular-nums">{fmt(elegido.ultima.valor)} {elegido.unidad}</b> el {elegido.ultima.fecha}
              </p>
            )}
            <p className="text-sm text-gris">{elegido.cuando}</p>
            {elegido.instrucciones && <p className="rounded-xl border border-ambar/40 bg-ambar/10 p-3 text-sm text-ambar-claro">{elegido.instrucciones}</p>}
            <FotoInput etiqueta={`${elegido.nombre}${elegido.serial ? ` ${elegido.serial}` : ''}`} texto="Foto del contador" valor={foto} onChange={setFoto} />
            <label className="flex flex-col gap-1.5">
              <span className="label">Lectura que marca ({elegido.unidad})</span>
              <input className="input text-2xl tabular-nums" inputMode="decimal" value={lectura} onChange={(e) => setLectura(e.target.value)} required />
            </label>
            {consumo !== null && consumo < 0 && (
              <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-200">Es menor que la última lectura. Revisa el número.</p>
            )}
            <label className="flex flex-col gap-1.5">
              <span className="label">Tu nombre</span>
              <input className="input" value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" required />
            </label>
            {err && <p className="text-sm text-red-300" role="alert">{err}</p>}
            <button className="btn-ambar text-lg" disabled={enviando}>
              {enviando ? 'Guardando…' : 'Guardar lectura'}
            </button>
          </form>
        ) : (
          <>
            <div>
              <h1 className="font-display text-3xl font-semibold">Lectura de contadores</h1>
              <p className="mt-1 text-sm text-gris">
                Toma la foto del contador el día en que la empresa lee su medidor y escribe el número: así el consumo cuadra con la factura.
              </p>
            </div>
            {listo && (
              <p className="flex items-center gap-2 rounded-xl bg-verde/15 p-3 text-sm" role="status">
                <CheckCircle2 size={18} className="text-[#7fd1ae]" /> Lectura guardada: {listo}. ¡Gracias!
              </p>
            )}
            {err && <p className="text-sm text-red-300" role="alert">{err}</p>}
            {!contadores && !err && <p className="text-sm text-gris">Cargando…</p>}
            <div className="grid gap-3">
              {contadores?.map((c) => (
                <button
                  key={c.id}
                  onClick={() => { setElegido(c); setListo(null); setErr(''); }}
                  className="flex items-center gap-4 rounded-2xl border border-ambar/40 bg-ambar/5 p-4 text-left active:scale-[0.99]"
                >
                  <span className="text-ambar">{icono(c)}</span>
                  <span className="flex-1">
                    <span className="block font-semibold">{c.nombre}</span>
                    <span className="block text-xs text-gris">
                      {c.quien}
                      {c.serial ? ` · serie ${c.serial}` : ''}
                      {c.ultima ? ` · última: ${c.ultima.fecha}` : ''}
                    </span>
                    <span className="block text-xs text-ambar-claro">{c.cuando}</span>
                  </span>
                </button>
              ))}
            </div>
            <button className="mt-6 flex items-center gap-1.5 self-center text-xs text-gris" onClick={onEntrarConPin}>
              <Lock size={13} /> Entrar con PIN (administración)
            </button>
          </>
        )}
      </div>
    </main>
  );
}
