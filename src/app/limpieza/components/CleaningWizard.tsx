'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Loader2,
  Timer,
  Video,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { UNIDADES_LIMPIEZA, buscarAirbnb, nombreCama } from '@/data/airbnbs';
import {
  MINUTOS_LAVADORA,
  PASOS_LIMPIEZA,
  PASO_FINAL,
  VIDEO_MAX_MB,
  itemsVisibles,
  type BloqueLimpieza,
  type EstadoRopa,
  type Prioridad,
} from '@/data/limpieza';
import Tutorial from './Tutorial';

const STORAGE_KEY = 'cielocanto-limpieza-v2';

type Fase = 'inicio' | 'checklist' | 'final' | 'enviado';

interface Estado {
  fase: Fase;
  empleada: string;
  airbnb: string;
  primeraVez: boolean;
  llegaHuesped: string;
  iniciadoAt: string | null;
  checks: Record<string, string[]>;
  itemsAt: Record<string, string>;
  lavadoraInicio: string | null;
  abiertos: string[];
  aplazados: string[];
  ropaEstado: EstadoRopa | null;
  notas: string;
}

const INICIAL: Estado = {
  fase: 'inicio',
  empleada: '',
  airbnb: '',
  primeraVez: false,
  llegaHuesped: '15:00',
  iniciadoAt: null,
  checks: {},
  itemsAt: {},
  lavadoraInicio: null,
  abiertos: [],
  aplazados: [],
  ropaEstado: null,
  notas: '',
};

const hora = (iso: string) => new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });

const PRIORIDAD: Record<Prioridad, { label: string; cls: string }> = {
  critica: { label: 'Prioridad máxima', cls: 'bg-ambar text-[#1a1206]' },
  alta: { label: 'Importante', cls: 'bg-ambar/20 text-ambar-claro' },
  normal: { label: 'Normal', cls: 'bg-white/10 text-[#cfcac2]' },
};

function useEstadoPersistido() {
  const [estado, setEstado] = useState<Estado>(INICIAL);
  const [listo, setListo] = useState(false);
  useEffect(() => {
    try {
      const g = localStorage.getItem(STORAGE_KEY);
      if (g) setEstado({ ...INICIAL, ...JSON.parse(g) });
    } catch {
      /* sin almacenamiento */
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

function useAhora(cadaMs = 1000) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), cadaMs);
    return () => clearInterval(t);
  }, [cadaMs]);
  return ahora;
}

export default function CleaningWizard() {
  const [e, setE, listo] = useEstadoPersistido();
  const airbnb = useMemo(() => buscarAirbnb(e.airbnb), [e.airbnb]);
  const tieneBalcon = airbnb ? airbnb.balcon : null;
  const set = (patch: Partial<Estado>) => setE((prev) => ({ ...prev, ...patch }));

  const bloques = useMemo(
    () => PASOS_LIMPIEZA.map((b) => ({ ...b, visibles: itemsVisibles(b, tieneBalcon) })),
    [tieneBalcon]
  );
  const estadoBloque = (b: (typeof bloques)[number]) => {
    const marcados = (e.checks[b.id] ?? []).filter((id) => b.visibles.some((i) => i.id === id));
    const completo = marcados.length === b.visibles.length;
    const aplazado = !completo && e.aplazados.includes(b.id);
    return { hechos: marcados.length, total: b.visibles.length, completo, aplazado, resuelto: completo || aplazado };
  };
  const recomendado = bloques.find((b) => !estadoBloque(b).resuelto);
  const totalItems = bloques.reduce((n, b) => n + b.visibles.length, 0);
  const hechosItems = bloques.reduce((n, b) => n + estadoBloque(b).hechos, 0);
  const progreso = totalItems ? Math.round((hechosItems / totalItems) * 100) : 0;
  const faltanObligatorios = bloques.filter((b) => b.obligatorio && !estadoBloque(b).completo);
  const obligatoriosListos = faltanObligatorios.length === 0;

  const [foco, setFoco] = useState<string | null>(null);
  const refs = useRef<Record<string, HTMLElement | null>>({});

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

  if (e.fase === 'final') {
    const pendientes = bloques.filter((b) => !estadoBloque(b).resuelto);
    return (
      <div className="mx-auto max-w-2xl px-4 pb-32 pt-6 sm:px-6 md:pb-10">
        <Final
          e={e}
          set={set}
          bloques={bloques}
          aplazados={e.aplazados}
          pendientes={pendientes.map((b) => b.corto)}
          airbnbCodigo={airbnb?.codigo ?? e.airbnb}
          onAtras={() => set({ fase: 'checklist' })}
        />
      </div>
    );
  }

  const abierto = (id: string) => e.abiertos.includes(id) || (e.abiertos.length === 0 && id === recomendado?.id);
  const alternar = (id: string) => {
    const actuales = e.abiertos.length === 0 && recomendado ? [recomendado.id] : e.abiertos;
    set({ abiertos: actuales.includes(id) ? actuales.filter((x) => x !== id) : [...actuales, id] });
  };
  const irA = (id: string) => {
    if (!abierto(id)) alternar(id);
    setFoco(id);
    setTimeout(() => refs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const toggle = (b: BloqueLimpieza, itemId: string, cronometro?: boolean) => {
    const lista = e.checks[b.id] ?? [];
    const on = lista.includes(itemId);
    const key = `${b.id}:${itemId}`;
    const itemsAt = { ...e.itemsAt };
    if (on) delete itemsAt[key];
    else itemsAt[key] = new Date().toISOString();
    set({
      checks: { ...e.checks, [b.id]: on ? lista.filter((x) => x !== itemId) : [...lista, itemId] },
      itemsAt,
      ...(cronometro ? { lavadoraInicio: on ? null : new Date().toISOString() } : {}),
    });
  };

  const bloqueFoco = bloques.find((b) => b.id === (foco ?? recomendado?.id)) ?? bloques[0];

  return (
    <div className="mx-auto grid max-w-6xl md:grid-cols-[270px_minmax(0,1fr)] lg:grid-cols-[270px_minmax(0,1fr)_300px]">
      {/* Flujo y prioridades */}
      <aside className="hidden border-r border-white/[0.06] px-3 py-6 md:block">
        <p className="label px-2">{airbnb ? `${airbnb.codigo} · ${nombreCama(airbnb)}` : e.airbnb}</p>
        <p className="px-2 pb-4 pt-1 font-display text-lg font-semibold">
          {e.empleada} · {e.iniciadoAt ? hora(e.iniciadoAt) : ''}
        </p>
        <p className="label px-2 pb-2">FLUJO RECOMENDADO</p>
        <ol className="flex flex-col gap-0.5">
          {bloques.map((b, i) => {
            const s = estadoBloque(b);
            const esRec = recomendado?.id === b.id;
            return (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => irA(b.id)}
                  className={`grid w-full grid-cols-[26px_minmax(0,1fr)_auto] items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] ${
                    esRec ? 'bg-ambar/[0.12] text-crema' : s.completo ? 'text-[#cfcac2]' : 'text-gris hover:bg-white/5'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full border font-display text-[11px] font-semibold ${
                      s.completo
                        ? 'border-verde bg-verde text-white'
                        : esRec
                          ? 'border-ambar bg-ambar text-[#1a1206]'
                          : 'border-white/20'
                    } ${b.prioridad === 'critica' ? 'ring-2 ring-ambar/30' : ''}`}
                  >
                    {s.completo ? <Check size={13} aria-hidden /> : i + 1}
                  </span>
                  <span>
                    {b.corto}
                    <span className="block text-[11px] text-gris">{b.momento}</span>
                  </span>
                  <span className="text-[11px] text-gris">{s.aplazado ? 'remojo' : `${s.hechos}/${s.total}`}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </aside>

      {/* Tareas */}
      <section className="min-h-[calc(100dvh-4rem)] px-4 pb-32 pt-5 sm:px-6 md:pb-10">
        <Barra e={e} progreso={progreso} airbnbCodigo={airbnb?.codigo ?? e.airbnb} set={set} />

        {recomendado && (
          <p className="mb-3 mt-5 text-sm text-[#cfcac2]">
            Puedes marcar las tareas en el orden que quieras. <strong className="text-ambar">Ahora te recomendamos:</strong>{' '}
            {recomendado.corto.toLowerCase()}.
          </p>
        )}

        <div className="flex flex-col gap-3">
          {bloques.map((b) => {
            const s = estadoBloque(b);
            const open = abierto(b.id);
            const esRec = recomendado?.id === b.id;
            return (
              <article
                key={b.id}
                ref={(el) => {
                  refs.current[b.id] = el;
                }}
                className={`glass scroll-mt-24 overflow-hidden ${esRec ? 'border-ambar/50' : ''} ${
                  s.resuelto ? 'opacity-80' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    alternar(b.id);
                    setFoco(b.id);
                  }}
                  aria-expanded={open}
                  className="flex w-full items-center gap-3 px-4 py-4 text-left"
                >
                  <span
                    className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                    style={{
                      background: `conic-gradient(${s.completo ? '#3c8c6e' : '#f2a541'} ${(s.hechos / s.total) * 100}%, rgba(255,255,255,.1) 0)`,
                    }}
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-noche-2 font-display text-[11px] font-semibold">
                      {s.completo ? <Check size={16} className="text-verde" aria-hidden /> : `${s.hechos}/${s.total}`}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] uppercase tracking-[0.14em] text-gris">{b.momento}</span>
                      {s.aplazado && (
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#cfcac2]">
                          Quedó en remojo
                        </span>
                      )}
                      {b.obligatorio && !s.completo && (
                        <span className="rounded-full border border-white/20 px-2 py-0.5 text-[10px] text-[#cfcac2]">
                          Obligatorio
                        </span>
                      )}
                      {!s.resuelto && (
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${PRIORIDAD[b.prioridad].cls}`}>
                          {PRIORIDAD[b.prioridad].label}
                        </span>
                      )}
                      {esRec && <span className="text-[11px] font-semibold text-ambar">· Recomendado ahora</span>}
                    </span>
                    <span className="mt-0.5 block font-display text-[17px] font-semibold leading-snug">{b.titulo}</span>
                  </span>
                  <ChevronDown
                    size={20}
                    className={`shrink-0 text-gris transition ${open ? 'rotate-180' : ''}`}
                    aria-hidden
                  />
                </button>

                {open && (
                  <div className="border-t border-white/[0.06] px-4 pb-4 pt-3">
                    <p className="text-[15px] leading-relaxed text-[#cfcac2]">{b.descripcion}</p>
                    {b.id === 'cierre' && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className="chip text-crema">
                          Cama <strong className="text-ambar">{airbnb ? nombreCama(airbnb) : 'revisa la etiqueta'}</strong>
                        </span>
                        <span className="chip text-crema">
                          Casillero <strong>{airbnb?.codigo ?? e.airbnb}</strong>
                        </span>
                      </div>
                    )}
                    {b.id === 'lavanderia' && <Cronometro inicio={e.lavadoraInicio} />}
                    {b.tutorial && (
                      <details className="glass mt-3 p-3 lg:hidden" open={e.primeraVez}>
                        <summary className="cursor-pointer font-display font-semibold text-ambar">
                          ¿Primera vez? Mira cómo se hace
                        </summary>
                        <div className="mt-3">
                          <Tutorial data={b.tutorial} compacto />
                        </div>
                      </details>
                    )}
                    <ul className="mt-3 flex flex-col gap-2">
                      {b.visibles.map((it) => {
                        const on = (e.checks[b.id] ?? []).includes(it.id);
                        const at = e.itemsAt[`${b.id}:${it.id}`];
                        return (
                          <li key={it.id}>
                            <label
                              className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-[15px] transition ${
                                on ? 'bg-ambar/[0.10]' : 'bg-white/[0.04] hover:bg-white/[0.07]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                className="peer sr-only"
                                checked={on}
                                onChange={() => toggle(b, it.id, it.cronometro)}
                              />
                              <span
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-[1.5px] peer-focus-visible:ring-2 peer-focus-visible:ring-ambar ${
                                  on ? 'border-ambar bg-ambar text-[#1a1206]' : 'border-[#6e6a64]'
                                }`}
                              >
                                {on && <Check size={15} strokeWidth={3} aria-hidden />}
                              </span>
                              <span className="flex-1">{it.texto}</span>
                              {on && at && <span className="text-[11px] text-gris">{hora(at)}</span>}
                              {it.cronometro && !on && <Timer size={16} className="text-ambar" aria-hidden />}
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                    {b.aviso && (
                      <div className="mt-3 flex gap-3 rounded-2xl border border-ambar/45 bg-ambar/10 p-4 text-sm leading-relaxed">
                        <AlertTriangle className="shrink-0 text-ambar" size={20} aria-hidden />
                        <span>{b.aviso}</span>
                      </div>
                    )}
                    {b.aplazable && !s.completo && (
                      <button
                        type="button"
                        onClick={() =>
                          set({
                            aplazados: s.aplazado ? e.aplazados.filter((x) => x !== b.id) : [...e.aplazados, b.id],
                            ...(s.aplazado ? {} : { ropaEstado: 'remojo' as EstadoRopa }),
                          })
                        }
                        aria-pressed={s.aplazado}
                        className={`mt-3 w-full rounded-xl border px-4 py-3 text-left text-sm ${
                          s.aplazado ? 'border-ambar bg-ambar/10 text-crema' : 'border-dashed border-white/20 text-[#cfcac2]'
                        }`}
                      >
                        {s.aplazado ? '✓ ' : ''}
                        {b.aplazable}
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>

        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-noche/95 px-4 py-3 pb-safe backdrop-blur md:static md:mt-6 md:border-0 md:bg-transparent md:px-0">
          <button
            type="button"
            className="btn-ambar w-full"
            disabled={!obligatoriosListos}
            onClick={() => {
              set({ fase: 'final' });
              window.scrollTo({ top: 0 });
            }}
          >
            <Video size={18} aria-hidden />
            {obligatoriosListos
              ? 'Terminar: grabar video final'
              : `Para terminar, completa la habitación (faltan ${faltanObligatorios.length})`}
          </button>
        </div>
      </section>

      {/* Ayuda */}
      <aside className="hidden border-l border-white/[0.06] bg-noche-2 px-5 py-6 lg:block">
        <div className="sticky top-24">
          <p className="label mb-3">{e.primeraVez ? 'MODO PRIMERA VEZ' : 'AYUDA'}</p>
          <Tutorial data={bloqueFoco.tutorial ?? PASOS_LIMPIEZA[0].tutorial!} />
        </div>
      </aside>
    </div>
  );
}

function Barra({
  e,
  progreso,
  airbnbCodigo,
  set,
}: {
  e: Estado;
  progreso: number;
  airbnbCodigo: string;
  set: (p: Partial<Estado>) => void;
}) {
  const ahora = useAhora(30000);
  let faltan = '';
  if (e.llegaHuesped) {
    const [h, m] = e.llegaHuesped.split(':').map(Number);
    const llegada = new Date();
    llegada.setHours(h, m, 0, 0);
    const min = Math.round((llegada.getTime() - ahora) / 60000);
    faltan = min > 0 ? `${Math.floor(min / 60)} h ${min % 60} min` : 'ya es la hora';
  }
  return (
    <div className="glass flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
      <div className="min-w-[140px] flex-1">
        <div className="flex justify-between text-xs text-gris">
          <span className="md:hidden">
            {airbnbCodigo} · {e.empleada}
          </span>
          <span className="hidden md:inline">Progreso</span>
          <span>{progreso}%</span>
        </div>
        <div className="mt-1.5 h-1.5 rounded-full bg-white/10">
          <div className="h-1.5 rounded-full bg-ambar transition-all" style={{ width: `${progreso}%` }} />
        </div>
      </div>
      <label className="flex items-center gap-2 text-xs text-gris">
        <Clock size={15} className="text-ambar" aria-hidden />
        Huésped llega
        <input
          type="time"
          value={e.llegaHuesped}
          onChange={(ev) => set({ llegaHuesped: ev.target.value })}
          className="rounded-lg border border-white/15 bg-transparent px-2 py-1 text-crema"
        />
        {faltan && <strong className="text-crema">· {faltan}</strong>}
      </label>
    </div>
  );
}

function Cronometro({ inicio }: { inicio: string | null }) {
  const ahora = useAhora(1000);
  const aviso = useRef(false);
  if (!inicio) {
    return (
      <p className="mt-3 flex items-center gap-2 rounded-xl bg-white/[0.04] px-4 py-3 text-sm text-gris">
        <Timer size={16} className="text-ambar" aria-hidden />
        Al marcar «Prendí la lavadora» empieza un cronómetro de {MINUTOS_LAVADORA} minutos.
      </p>
    );
  }
  const restante = MINUTOS_LAVADORA * 60 - Math.floor((ahora - new Date(inicio).getTime()) / 1000);
  const listo = restante <= 0;
  if (listo && !aviso.current) {
    aviso.current = true;
    try {
      navigator.vibrate?.([300, 150, 300]);
    } catch {
      /* ignorar */
    }
  }
  const mm = String(Math.floor(Math.max(0, restante) / 60)).padStart(2, '0');
  const ss = String(Math.max(0, restante) % 60).padStart(2, '0');
  return (
    <div
      className={`mt-3 flex items-center gap-3 rounded-xl px-4 py-3 ${
        listo ? 'animate-pulse bg-ambar text-[#1a1206]' : 'bg-ambar/10 text-ambar-claro'
      }`}
      role="timer"
      aria-live="polite"
    >
      <Timer size={22} aria-hidden />
      {listo ? (
        <strong>¡Lavadora lista! Plumón y cobija a la secadora, y la segunda carga a la lavadora.</strong>
      ) : (
        <span>
          Lavadora: <strong className="font-display text-xl">{mm}:{ss}</strong> restantes
        </span>
      )}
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
        Primero la lavandería, luego la limpieza mientras la máquina trabaja y, al final, la cama tendida. Al terminar
        grabas un video corto.
      </p>
      <form
        className="mt-8 flex flex-col gap-5"
        onSubmit={(ev) => {
          ev.preventDefault();
          if (puede) set({ fase: 'checklist', iniciadoAt: new Date().toISOString() });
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
            {UNIDADES_LIMPIEZA.map((a) => (
              <option key={a.codigo} value={a.codigo} />
            ))}
          </datalist>
          {airbnb && (
            <span className="text-sm text-[#cfcac2]">
              Cama <strong className="text-ambar">{nombreCama(airbnb)}</strong>
              {airbnb.balcon ? ' · con balcón' : ''}
            </span>
          )}
        </label>
        <div className="grid grid-cols-2 gap-3">
          <div className="glass flex flex-col gap-1 px-4 py-3">
            <span className="label">Inicio (automático)</span>
            <span className="font-display">
              {ahora.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })} · {hora(ahora.toISOString())}
            </span>
          </div>
          <label className="glass flex flex-col gap-1 px-4 py-3">
            <span className="label">Huésped llega a las</span>
            <input
              type="time"
              value={e.llegaHuesped}
              onChange={(ev) => set({ llegaHuesped: ev.target.value })}
              className="bg-transparent font-display text-crema"
            />
          </label>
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
            <span className="text-sm text-gris">Te mostramos la explicación de cada tarea.</span>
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
  bloques,
  aplazados,
  pendientes,
  airbnbCodigo,
  onAtras,
}: {
  e: Estado;
  set: (p: Partial<Estado>) => void;
  bloques: (BloqueLimpieza & { visibles: { id: string }[] })[];
  aplazados: string[];
  pendientes: string[];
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

      const pasos = bloques.map((b) => {
        const items = (e.checks[b.id] ?? []).filter((id) => b.visibles.some((v) => v.id === id));
        const tiempos = items.map((id) => e.itemsAt[`${b.id}:${id}`]).filter(Boolean).sort();
        return {
          paso: b.id,
          items,
          total: b.visibles.length,
          aplazado: aplazados.includes(b.id) && items.length < b.visibles.length,
          items_at: Object.fromEntries(items.map((id) => [id, e.itemsAt[`${b.id}:${id}`] ?? null])),
          hecho_at: items.length === b.visibles.length ? tiempos[tiempos.length - 1] ?? null : null,
        };
      });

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

      set({ fase: 'enviado' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al enviar. Intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="label">ÚLTIMO PASO</p>
        <h1 className="mt-1 font-display text-[26px] font-semibold leading-tight sm:text-4xl">{PASO_FINAL.titulo}</h1>
        <p className="mt-2 text-[15px] text-[#cfcac2]">
          Recorre el {airbnbCodigo} terminado: cama tendida, cocina, baño y dotación. Máximo 1 minuto.
        </p>
      </div>

      {pendientes.length > 0 && (
        <div className="flex gap-3 rounded-2xl border border-ambar/45 bg-ambar/10 p-4 text-sm">
          <AlertTriangle className="shrink-0 text-ambar" size={20} aria-hidden />
          <span>
            Quedan tareas sin marcar: <strong>{pendientes.join(', ')}</strong>. Puedes volver a completarlas o enviar
            así y explicarlo en las notas.
          </span>
        </div>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-display font-semibold">¿Cómo quedó la ropa de cama que lavaste? (sábanas, fundas, duvet, plumón, cobija)</legend>
        {(
          [
            ['lista', 'Lista en el casillero', 'Lavada, seca y planchada, guardada en el casillero del apartamento'],
            ['remojo', 'En remojo', 'La ropa de cama que no alcancé quedó en agua con blanqueador, para la próxima persona'],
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
        <span className="label">Notas (algo que falte, esté dañado o no alcanzaste)</span>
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

      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t border-white/[0.08] bg-noche/95 px-4 py-3 pb-safe backdrop-blur md:static md:border-0 md:bg-transparent md:px-0">
        <button type="button" className="btn-glass" onClick={onAtras} aria-label="Volver a las tareas" disabled={enviando}>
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
