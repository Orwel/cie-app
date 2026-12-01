'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, Check, CheckCircle2, Loader2, Video } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { AIRBNBS, buscarAirbnb, nombreCama } from '@/data/airbnbs';
import {
  PASOS_LIMPIEZA,
  PASO_FINAL,
  VIDEO_MAX_MB,
  itemsVisibles,
  type EstadoRopa,
} from '@/data/limpieza';
import Tutorial from './Tutorial';

const STORAGE_KEY = 'cielocanto-limpieza-v1';

type Fase = 'inicio' | 'pasos' | 'final' | 'enviado';

interface Estado {
  fase: Fase;
  empleada: string;
  airbnb: string;
  primeraVez: boolean;
  iniciadoAt: string | null;
  pasoIdx: number;
  checks: Record<string, string[]>;
  hechos: Record<string, string>;
  ropaEstado: EstadoRopa | null;
  notas: string;
}

const INICIAL: Estado = {
  fase: 'inicio',
  empleada: '',
  airbnb: '',
  primeraVez: false,
  iniciadoAt: null,
  pasoIdx: 0,
  checks: {},
  hechos: {},
  ropaEstado: null,
  notas: '',
};

const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });

function useEstadoPersistido() {
  const [estado, setEstado] = useState<Estado>(INICIAL);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY);
      if (guardado) setEstado({ ...INICIAL, ...JSON.parse(guardado) });
    } catch {
      /* sin almacenamiento: seguimos en memoria */
    }
    setListo(true);
  }, []);

  useEffect(() => {
    if (!listo) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
    } catch {
      /* ignorar */
    }
  }, [estado, listo]);

  return [estado, setEstado, listo] as const;
}

export default function CleaningWizard() {
  const [e, setE, listo] = useEstadoPersistido();
  const airbnb = useMemo(() => buscarAirbnb(e.airbnb), [e.airbnb]);
  const tieneBalcon = airbnb ? airbnb.balcon : null;

  const set = (patch: Partial<Estado>) => setE((prev) => ({ ...prev, ...patch }));

  if (!listo) return <div className="min-h-[60vh]" />;

  if (e.fase === 'inicio') return <Inicio e={e} set={set} />;
  if (e.fase === 'enviado')
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-5 px-6 py-20 text-center">
        <CheckCircle2 size={64} className="text-verde" aria-hidden />
        <h1 className="font-display text-3xl font-semibold">¡Limpieza registrada!</h1>
        <p className="text-gris">Gracias, {e.empleada}. El registro y el video quedaron guardados.</p>
        <button type="button" className="btn-ambar w-full" onClick={() => setE(INICIAL)}>
          Empezar otra limpieza
        </button>
        <Link href="/" className="text-sm text-ambar">
          Volver al inicio
        </Link>
      </div>
    );

  const totalPasos = PASOS_LIMPIEZA.length + 1;
  const enFinal = e.fase === 'final';
  const idxActual = enFinal ? PASOS_LIMPIEZA.length : e.pasoIdx;
  const paso = PASOS_LIMPIEZA[e.pasoIdx];
  const items = paso ? itemsVisibles(paso, tieneBalcon) : [];
  const marcados = paso ? e.checks[paso.id] ?? [] : [];
  const completo = items.every((i) => marcados.includes(i.id));
  const progreso = Math.round((Object.keys(e.hechos).length / totalPasos) * 100);

  const toggle = (itemId: string) => {
    const lista = marcados.includes(itemId) ? marcados.filter((x) => x !== itemId) : [...marcados, itemId];
    set({ checks: { ...e.checks, [paso.id]: lista } });
  };

  const siguiente = () => {
    const hechos = { ...e.hechos, [paso.id]: e.hechos[paso.id] ?? new Date().toISOString() };
    if (e.pasoIdx + 1 >= PASOS_LIMPIEZA.length) set({ hechos, fase: 'final' });
    else set({ hechos, pasoIdx: e.pasoIdx + 1 });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const atras = () => {
    if (enFinal) set({ fase: 'pasos', pasoIdx: PASOS_LIMPIEZA.length - 1 });
    else if (e.pasoIdx > 0) set({ pasoIdx: e.pasoIdx - 1 });
  };

  const irA = (i: number) => {
    // Solo se puede volver a pasos ya hechos o al actual.
    if (i <= Object.keys(e.hechos).length) set({ fase: 'pasos', pasoIdx: i });
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-0 md:grid-cols-[280px_minmax(0,1fr)] lg:grid-cols-[280px_minmax(0,1fr)_320px]">
      {/* Línea de tiempo */}
      <aside className="hidden border-r border-white/[0.06] px-3 py-6 md:block">
        <p className="label px-2">
          {airbnb ? `${airbnb.codigo} · ${nombreCama(airbnb)}` : e.airbnb}
        </p>
        <p className="px-2 pb-4 pt-1 font-display text-lg font-semibold">
          {e.empleada} · inició {e.iniciadoAt ? hora(e.iniciadoAt) : ''}
        </p>
        <ol className="flex flex-col gap-0.5">
          {[...PASOS_LIMPIEZA, PASO_FINAL].map((p, i) => {
            const hecho = e.hechos[p.id];
            const actual = i === idxActual;
            const clave = 'clave' in p && p.clave;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => irA(i)}
                  className={`grid w-full grid-cols-[26px_minmax(0,1fr)_auto] items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] ${
                    actual ? 'bg-ambar/[0.12] text-crema' : hecho ? 'text-[#cfcac2]' : 'text-gris'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full border font-display text-[11px] font-semibold ${
                      hecho && !actual
                        ? 'border-verde bg-verde text-white'
                        : actual
                          ? 'border-ambar bg-ambar text-[#1a1206]'
                          : 'border-white/20'
                    } ${clave ? 'ring-2 ring-ambar/25' : ''}`}
                  >
                    {hecho && !actual ? <Check size={13} aria-hidden /> : i + 1}
                  </span>
                  <span>{p.corto}</span>
                  <span className="text-[11px] text-gris">{hecho ? hora(hecho) : actual ? 'ahora' : ''}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </aside>

      {/* Paso actual */}
      <section className="flex min-h-[calc(100dvh-4rem)] flex-col px-4 pb-32 pt-5 sm:px-8 md:pb-10">
        <div className="mb-4 md:hidden">
          <div className="label flex justify-between">
            <span>
              {airbnb?.codigo ?? e.airbnb} · {e.empleada}
            </span>
            <span>
              Paso {idxActual + 1} de {totalPasos}
            </span>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-white/10">
            <div className="h-1.5 rounded-full bg-ambar transition-all" style={{ width: `${progreso}%` }} />
          </div>
        </div>

        {enFinal ? (
          <Final e={e} set={set} airbnbCodigo={airbnb?.codigo ?? e.airbnb} onAtras={atras} />
        ) : (
          <>
            <p className="label">
              PASO {idxActual + 1} DE {totalPasos}
              {paso.clave ? ' · NO SE PUEDE SALTAR' : ''}
            </p>
            <h1 className="mt-1 font-display text-[26px] font-semibold leading-tight tracking-tight sm:text-4xl">
              {paso.titulo}
            </h1>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-[#cfcac2]">{paso.descripcion}</p>

            {paso.id === 'cama-tender' && (
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="chip text-crema">
                  Cama{' '}
                  <strong className="text-ambar">{airbnb ? nombreCama(airbnb) : 'revisa la etiqueta'}</strong>
                </span>
                <span className="chip text-crema">
                  Casillero <strong>{airbnb?.codigo ?? e.airbnb}</strong>
                </span>
              </div>
            )}

            {paso.tutorial && (e.primeraVez || paso.clave) && (
              <details className="glass mt-4 p-4 lg:hidden" open={e.primeraVez}>
                <summary className="cursor-pointer font-display font-semibold text-ambar">
                  ¿Primera vez? Mira cómo se hace
                </summary>
                <div className="mt-3">
                  <Tutorial data={paso.tutorial} compacto />
                </div>
              </details>
            )}

            <ul className="mt-5 flex flex-col gap-2">
              {items.map((it) => {
                const on = marcados.includes(it.id);
                return (
                  <li key={it.id}>
                    <label
                      className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-[15px] transition ${
                        on ? 'bg-ambar/[0.10]' : 'bg-white/[0.04] hover:bg-white/[0.07]'
                      }`}
                    >
                      <input type="checkbox" className="peer sr-only" checked={on} onChange={() => toggle(it.id)} />
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-[1.5px] peer-focus-visible:ring-2 peer-focus-visible:ring-ambar ${
                          on ? 'border-ambar bg-ambar text-[#1a1206]' : 'border-[#6e6a64]'
                        }`}
                      >
                        {on && <Check size={15} strokeWidth={3} aria-hidden />}
                      </span>
                      {it.texto}
                    </label>
                  </li>
                );
              })}
            </ul>

            {paso.aviso && (
              <div className="mt-4 flex gap-3 rounded-2xl border border-ambar/45 bg-ambar/10 p-4 text-sm leading-relaxed">
                <AlertTriangle className="shrink-0 text-ambar" size={20} aria-hidden />
                <span>{paso.aviso}</span>
              </div>
            )}

            <div className="fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t border-white/[0.08] bg-noche/95 px-4 py-3 pb-safe backdrop-blur md:static md:mt-auto md:border-0 md:bg-transparent md:px-0 md:pt-8">
              <button type="button" className="btn-glass" onClick={atras} disabled={e.pasoIdx === 0} aria-label="Paso anterior">
                <ArrowLeft size={18} aria-hidden />
                <span className="hidden sm:inline">Atrás</span>
              </button>
              <button type="button" className="btn-ambar flex-1" onClick={siguiente} disabled={!completo}>
                {completo
                  ? `Siguiente: ${(PASOS_LIMPIEZA[e.pasoIdx + 1] ?? PASO_FINAL).corto.toLowerCase()}`
                  : `Marca todo para seguir (${items.filter((i) => marcados.includes(i.id)).length}/${items.length})`}
              </button>
            </div>
          </>
        )}
      </section>

      {/* Tutorial (escritorio grande) */}
      <aside className="hidden border-l border-white/[0.06] bg-noche-2 px-5 py-6 lg:block">
        <p className="label mb-3">{e.primeraVez ? 'MODO PRIMERA VEZ' : 'AYUDA'}</p>
        {!enFinal && paso.tutorial ? (
          <Tutorial data={paso.tutorial} />
        ) : (
          <Tutorial data={PASOS_LIMPIEZA[0].tutorial!} />
        )}
      </aside>
    </div>
  );
}

function Inicio({ e, set }: { e: Estado; set: (p: Partial<Estado>) => void }) {
  const ahora = new Date();
  const puede = e.empleada.trim().length > 1 && e.airbnb.trim().length > 0;
  const airbnb = buscarAirbnb(e.airbnb);

  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:py-14">
      <p className="label">CHECKLIST DE LIMPIEZA</p>
      <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Empecemos</h1>
      <p className="mt-2 text-gris">
        Te vamos guiando paso a paso. Al final grabas un video corto del apartamento terminado.
      </p>

      <form
        className="mt-8 flex flex-col gap-5"
        onSubmit={(ev) => {
          ev.preventDefault();
          if (puede) set({ fase: 'pasos', iniciadoAt: new Date().toISOString(), pasoIdx: 0 });
        }}
      >
        <label className="flex flex-col gap-1.5">
          <span className="label">Tu nombre</span>
          <input
            className="input"
            value={e.empleada}
            onChange={(ev) => set({ empleada: ev.target.value })}
            autoComplete="given-name"
            placeholder="Escribe tu nombre"
            required
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="label">¿Qué Airbnb vas a limpiar? (escríbelo)</span>
          <input
            className="input"
            list="airbnbs-lista"
            value={e.airbnb}
            onChange={(ev) => set({ airbnb: ev.target.value })}
            placeholder="Ej. 401"
            required
          />
          <datalist id="airbnbs-lista">
            {AIRBNBS.map((a) => (
              <option key={a.codigo} value={a.codigo}>
                {a.titulo}
              </option>
            ))}
          </datalist>
          {airbnb && (
            <span className="text-sm text-[#cfcac2]">
              {airbnb.titulo} · cama <strong className="text-ambar">{nombreCama(airbnb)}</strong>
              {airbnb.balcon ? ' · con balcón' : ''}
            </span>
          )}
        </label>
        <div className="glass flex items-center justify-between px-4 py-3">
          <span className="label">Fecha y hora (automático)</span>
          <span className="font-display">
            {ahora.toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' })} ·{' '}
            {hora(ahora.toISOString())}
          </span>
        </div>
        <label className="glass flex cursor-pointer items-center gap-3 border-ambar/40 px-4 py-4">
          <input
            type="checkbox"
            className="h-5 w-5 accent-[#f2a541]"
            checked={e.primeraVez}
            onChange={(ev) => set({ primeraVez: ev.target.checked })}
          />
          <span>
            <strong className="font-display">Es mi primera vez en Cielocanto</strong>
            <br />
            <span className="text-sm text-gris">Te mostramos la explicación de cada paso.</span>
          </span>
        </label>
        <button type="submit" className="btn-ambar mt-2" disabled={!puede}>
          Empezar limpieza
        </button>
      </form>
    </div>
  );
}

function Final({
  e,
  set,
  airbnbCodigo,
  onAtras,
}: {
  e: Estado;
  set: (p: Partial<Estado>) => void;
  airbnbCodigo: string;
  onAtras: () => void;
}) {
  const [video, setVideo] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const pesoMb = video ? video.size / 1024 / 1024 : 0;
  const muyGrande = pesoMb > VIDEO_MAX_MB;
  const puede = !!video && !muyGrande && !!e.ropaEstado && !enviando;

  const enviar = async () => {
    if (!video || !e.ropaEstado || !e.iniciadoAt) return;
    setEnviando(true);
    setError('');
    try {
      const ext = (video.name.split('.').pop() || 'mp4').toLowerCase();
      const ahora = new Date();
      const carpeta = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}`;
      const path = `${carpeta}/${crypto.randomUUID()}.${ext}`;

      const { error: errVideo } = await supabase.storage
        .from('limpiezas')
        .upload(path, video, { contentType: video.type || 'video/mp4', upsert: false });
      if (errVideo) throw new Error(`No se pudo subir el video: ${errVideo.message}`);

      const pasos = PASOS_LIMPIEZA.map((p) => ({
        paso: p.id,
        items: e.checks[p.id] ?? [],
        hecho_at: e.hechos[p.id] ?? null,
      }));

      const { error: errRegistro } = await supabase.from('limpiezas').insert({
        empleada: e.empleada.trim(),
        airbnb: e.airbnb.trim(),
        iniciado_at: e.iniciadoAt,
        finalizado_at: ahora.toISOString(),
        pasos,
        ropa_estado: e.ropaEstado,
        notas: e.notas.trim() || null,
        video_path: path,
        user_agent: navigator.userAgent.slice(0, 200),
      });
      if (errRegistro) throw new Error(`No se pudo guardar el registro: ${errRegistro.message}`);

      set({ fase: 'enviado', hechos: { ...e.hechos, [PASO_FINAL.id]: ahora.toISOString() } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al enviar. Intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div>
        <p className="label">ÚLTIMO PASO</p>
        <h1 className="mt-1 font-display text-[26px] font-semibold leading-tight sm:text-4xl">{PASO_FINAL.titulo}</h1>
        <p className="mt-2 text-[15px] text-[#cfcac2]">
          Recorre el {airbnbCodigo} terminado: cama tendida, cocina, baño y dotación. Máximo 1 minuto.
        </p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-display font-semibold">¿Cómo quedó la ropa que lavaste?</legend>
        {(
          [
            ['lista', 'Lista en el casillero', 'Lavada, seca y planchada'],
            ['remojo', 'En remojo', 'Con agua y blanqueador, para la próxima persona'],
          ] as const
        ).map(([valor, titulo, sub]) => (
          <label
            key={valor}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${
              e.ropaEstado === valor ? 'border-ambar bg-ambar/10' : 'border-white/[0.12]'
            }`}
          >
            <input
              type="radio"
              name="ropa"
              className="mt-1 h-4 w-4 accent-[#f2a541]"
              checked={e.ropaEstado === valor}
              onChange={() => set({ ropaEstado: valor })}
            />
            <span>
              <strong>{titulo}</strong>
              <br />
              <span className="text-sm text-gris">{sub}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <label className="flex flex-col gap-1.5">
        <span className="label">Notas (algo que falte o esté dañado)</span>
        <textarea
          className="input min-h-[88px] py-3"
          value={e.notas}
          onChange={(ev) => set({ notas: ev.target.value })}
          placeholder="Ej. faltan bolsas de basura en el casillero"
        />
      </label>

      <label className="glass flex cursor-pointer flex-col items-center gap-2 border-dashed px-4 py-8 text-center">
        <Video size={32} className="text-ambar" aria-hidden />
        <span className="font-display font-semibold">{video ? video.name : 'Grabar o elegir el video final'}</span>
        <span className={`text-sm ${muyGrande ? 'text-red-300' : 'text-gris'}`}>
          {video
            ? muyGrande
              ? `Pesa ${pesoMb.toFixed(0)} MB: el máximo es ${VIDEO_MAX_MB} MB. Graba uno más corto.`
              : `${pesoMb.toFixed(1)} MB · listo para enviar`
            : `Máximo ${VIDEO_MAX_MB} MB (más o menos 1 minuto)`}
        </span>
        <input
          type="file"
          accept="video/*"
          capture="environment"
          className="sr-only"
          onChange={(ev) => setVideo(ev.target.files?.[0] ?? null)}
        />
      </label>

      {error && (
        <p className="rounded-xl border border-red-400/40 bg-red-400/10 p-3 text-sm text-red-200" role="alert">
          {error}
        </p>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t border-white/[0.08] bg-noche/95 px-4 py-3 pb-safe backdrop-blur md:static md:mt-auto md:border-0 md:bg-transparent md:px-0">
        <button type="button" className="btn-glass" onClick={onAtras} aria-label="Paso anterior" disabled={enviando}>
          <ArrowLeft size={18} aria-hidden />
        </button>
        <button type="button" className="btn-ambar flex-1" onClick={enviar} disabled={!puede}>
          {enviando ? (
            <>
              <Loader2 className="animate-spin" size={18} aria-hidden /> Subiendo video…
            </>
          ) : (
            'Enviar registro'
          )}
        </button>
      </div>
    </div>
  );
}
