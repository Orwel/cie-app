'use client';

import { useState } from 'react';
import { Lock } from 'lucide-react';
import AppShell from '@/components/shell/AppShell';
import { PASOS_LIMPIEZA } from '@/data/limpieza';

interface Registro {
  id: string;
  empleada: string;
  airbnb: string;
  iniciado_at: string;
  finalizado_at: string;
  pasos: { paso: string; items: string[]; total?: number; hecho_at: string | null }[];
  ropa_estado: 'lista' | 'remojo' | null;
  notas: string | null;
  video_url: string | null;
}

const hora = (iso: string) => new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });

function duracion(a: string, b: string) {
  const min = Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000));
  return min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`;
}

export default function RegistrosPage() {
  const [pin, setPin] = useState('');
  const [registros, setRegistros] = useState<Registro[] | null>(null);
  const [sel, setSel] = useState<Registro | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const cargar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setCargando(true);
    setError('');
    try {
      const res = await fetch('/api/limpiezas', { headers: { 'x-pin': pin } });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Error');
      setRegistros(json.limpiezas);
      setSel(json.limpiezas[0] ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setCargando(false);
    }
  };

  if (!registros) {
    return (
      <AppShell hideTabs>
        <form onSubmit={cargar} className="mx-auto flex max-w-sm flex-col gap-4 px-4 py-20">
          <Lock className="text-ambar" size={32} aria-hidden />
          <h1 className="font-display text-3xl font-semibold">Historial de limpiezas</h1>
          <label className="flex flex-col gap-1.5">
            <span className="label">PIN de administración</span>
            <input
              className="input"
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              autoFocus
            />
          </label>
          {error && (
            <p className="text-sm text-red-300" role="alert">
              {error}
            </p>
          )}
          <button className="btn-ambar" disabled={!pin || cargando}>
            {cargando ? 'Cargando…' : 'Entrar'}
          </button>
        </form>
      </AppShell>
    );
  }

  return (
    <AppShell hideTabs>
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[400px_minmax(0,1fr)]">
        <section>
          <h1 className="mb-4 font-display text-2xl font-semibold">Historial de limpiezas</h1>
          {registros.length === 0 && <p className="text-gris">Todavía no hay registros.</p>}
          <ul className="flex flex-col gap-1">
            {registros.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => setSel(r)}
                  className={`grid w-full grid-cols-[minmax(0,1fr)_auto] gap-1 rounded-xl px-4 py-3 text-left ${
                    sel?.id === r.id ? 'bg-ambar/10' : 'hover:bg-white/5'
                  }`}
                >
                  <span className="font-medium">{r.airbnb}</span>
                  <span className="text-sm text-gris">{fecha(r.finalizado_at)}</span>
                  <span className="text-sm text-gris">{r.empleada}</span>
                  <span
                    className={`justify-self-end rounded-full px-2.5 py-0.5 text-xs ${
                      r.ropa_estado === 'remojo' ? 'bg-ambar/20 text-ambar-claro' : 'bg-verde/25 text-[#8fe0be]'
                    }`}
                  >
                    {r.ropa_estado === 'remojo' ? 'Ropa de cama en remojo' : 'Completa'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        {sel && (
          <section className="grid gap-6 md:grid-cols-[minmax(0,1fr)_300px]">
            <div>
              <p className="label">
                {sel.airbnb.toUpperCase()} · {sel.empleada.toUpperCase()} · {fecha(sel.finalizado_at).toUpperCase()}
              </p>
              <h2 className="mb-5 mt-1 font-display text-2xl font-semibold">
                {duracion(sel.iniciado_at, sel.finalizado_at)} de limpieza
              </h2>
              <ol className="flex flex-col gap-3">
                <li className="grid grid-cols-[64px_16px_minmax(0,1fr)] items-start gap-3">
                  <span className="text-xs text-gris">{hora(sel.iniciado_at)}</span>
                  <span className="mt-1 h-3.5 w-3.5 rounded-full bg-verde" />
                  <span>Inicio</span>
                </li>
                {sel.pasos.map((p) => {
                  const def = PASOS_LIMPIEZA.find((d) => d.id === p.paso);
                  return (
                    <li key={p.paso} className="grid grid-cols-[64px_16px_minmax(0,1fr)] items-start gap-3">
                      <span className="text-xs text-gris">{p.hecho_at ? hora(p.hecho_at) : '—'}</span>
                      <span className={`mt-1 h-3.5 w-3.5 rounded-full ${p.hecho_at ? 'bg-verde' : 'bg-white/20'}`} />
                      <span>
                        {def?.corto ?? p.paso}{' '}
                        <span className="text-sm text-gris">
                          · {p.items.length}
                          {p.total ? `/${p.total}` : ''} tareas
                        </span>
                      </span>
                    </li>
                  );
                })}
                <li className="grid grid-cols-[64px_16px_minmax(0,1fr)] items-start gap-3">
                  <span className="text-xs text-gris">{hora(sel.finalizado_at)}</span>
                  <span className="mt-1 h-3.5 w-3.5 rounded-full bg-ambar" />
                  <span>Video final enviado</span>
                </li>
              </ol>
            </div>
            <div className="flex flex-col gap-3">
              {sel.video_url ? (
                <video src={sel.video_url} controls playsInline className="aspect-[9/16] w-full rounded-2xl bg-black" />
              ) : (
                <p className="glass p-4 text-sm text-gris">Video no disponible</p>
              )}
              {sel.notas && (
                <div className="glass p-4 text-sm">
                  <span className="label">Notas</span>
                  <p className="mt-1">{sel.notas}</p>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
