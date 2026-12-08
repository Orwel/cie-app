'use client';

import { Check, ChevronLeft, ChevronRight, Droplets, Flame, LogOut, Printer, Zap } from 'lucide-react';
import Link from 'next/link';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { api, useSesion, type Respuesta } from '@/components/servicios/cliente';
import Evidencia, { fmtFechaHora } from '@/components/servicios/Evidencia';
import FotoInput, { type FotoLista } from '@/components/servicios/FotoInput';
import { Campo, FormFactura, FormLectura } from '@/components/servicios/Formularios';
import PinGate from '@/components/servicios/PinGate';
import {
  calcularMes,
  describirReparto,
  fmtCOP,
  fmtN,
  historia,
  moverPeriodo,
  nombreMes,
  periodoDe,
  periodosConDatos,
  reglaVigente,
  saldoArrendatario,
  vigentes,
  type CalculoCuenta,
  type Saldo,
} from '@/lib/servicios/calculo';
import type { Cuenta, Datos, Factura, Lectura, Pago, Reparto, Submedidor } from '@/lib/servicios/tipos';
import { NOMBRE_SERVICIO } from '@/lib/servicios/tipos';

type Pestana = 'mes' | 'saldo' | 'historial' | 'config';

type Edicion =
  | { tipo: 'factura'; cuenta: Cuenta; corrige: Factura | null }
  | { tipo: 'lectura'; cuenta: Cuenta; sub: Submedidor; corrige: Lectura | null }
  | null;

export default function AdminServicios() {
  const { pin, setPin, listo } = useSesion();
  const [res, setRes] = useState<Respuesta | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [pestana, setPestana] = useState<Pestana>('mes');
  const [periodo, setPeriodo] = useState(() => periodoDe(new Date()));
  const [edicion, setEdicion] = useState<Edicion>(null);

  const cargar = useCallback(
    async (p = pin) => {
      if (!p) return;
      setCargando(true);
      setError('');
      try {
        const r = await api<Respuesta>(p, '', '/api/servicios/datos');
        if (r.rol !== 'admin') {
          setError('Ese PIN es el de captura. Esta página necesita el PIN de administración.');
          setRes(null);
          return;
        }
        setRes(r);
      } catch (e) {
        const err = e as Error & { status?: number };
        if (err.status === 401) setPin(null);
        setError(err.message);
      } finally {
        setCargando(false);
      }
    },
    [pin, setPin]
  );

  useEffect(() => {
    if (listo && pin) cargar();
  }, [listo, pin]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!listo) return <div className="min-h-[100dvh] bg-noche" />;
  if (!pin || !res) {
    return (
      <main className="min-h-[100dvh] bg-noche text-crema">
        <PinGate
          titulo="Servicios · administración"
          error={error}
          cargando={cargando}
          onEntrar={(p) => {
            setPin(p);
            cargar(p);
          }}
        />
      </main>
    );
  }

  const recargar = async () => {
    setEdicion(null);
    await cargar();
  };

  return (
    <main className="min-h-[100dvh] bg-noche pb-20 text-crema">
      {res.modo === 'local' && (
        <p className="bg-ambar/20 px-4 py-1.5 text-center text-xs text-ambar-claro">Modo local de prueba: los datos no van a Supabase.</p>
      )}
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-noche/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <h1 className="flex-1 font-display text-lg font-semibold">Servicios públicos</h1>
          <Link href="/servicios" className="chip">Captura</Link>
          <button className="chip" onClick={() => { setPin(null); setRes(null); }}>
            <LogOut size={14} /> Salir
          </button>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 pb-2">
          {(
            [
              ['mes', 'Mes'],
              ['saldo', 'Saldo y pagos'],
              ['historial', 'Historial'],
              ['config', 'Configuración'],
            ] as [Pestana, string][]
          ).map(([k, t]) => (
            <button
              key={k}
              onClick={() => setPestana(k)}
              className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm ${pestana === k ? 'bg-white/10 text-crema' : 'text-gris'}`}
            >
              {t}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-5">
        {pestana === 'mes' && (
          <VistaMes res={res} pin={pin} periodo={periodo} setPeriodo={setPeriodo} onEditar={setEdicion} onCambio={recargar} />
        )}
        {pestana === 'saldo' && <VistaSaldo res={res} pin={pin} onCambio={recargar} />}
        {pestana === 'historial' && <VistaHistorial res={res} irAMes={(p) => { setPeriodo(p); setPestana('mes'); }} />}
        {pestana === 'config' && <VistaConfig res={res} pin={pin} onCambio={recargar} />}
      </div>

      {edicion && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-noche/95 backdrop-blur">
          <div className="mx-auto max-w-lg px-4 py-6">
            <h2 className="mb-1 font-display text-xl font-semibold">
              {edicion.corrige ? 'Corregir' : 'Registrar'} {edicion.tipo === 'factura' ? `factura ${edicion.cuenta.proveedor}` : edicion.sub.nombre}
            </h2>
            <p className="mb-4 text-sm capitalize text-gris">{nombreMes(periodo)}</p>
            {edicion.tipo === 'factura' ? (
              <FormFactura pin={pin} nombre="" cuenta={edicion.cuenta} periodo={periodo} corrige={edicion.corrige} onListo={recargar} onCancelar={() => setEdicion(null)} />
            ) : (
              <FormLectura
                pin={pin}
                nombre=""
                datos={res.datos}
                cuenta={edicion.cuenta}
                sub={edicion.sub}
                periodo={periodo}
                corrige={edicion.corrige}
                onListo={recargar}
                onCancelar={() => setEdicion(null)}
              />
            )}
          </div>
        </div>
      )}
    </main>
  );
}

// ===========================================================================
function SelectorMes({ periodo, setPeriodo }: { periodo: string; setPeriodo: (p: string) => void }) {
  return (
    <div className="glass flex items-center justify-between p-1.5">
      <button className="flex h-11 w-11 items-center justify-center rounded-xl active:bg-white/10" onClick={() => setPeriodo(moverPeriodo(periodo, -1))} aria-label="Mes anterior">
        <ChevronLeft />
      </button>
      <p className="font-display text-lg font-semibold capitalize">{nombreMes(periodo)}</p>
      <button className="flex h-11 w-11 items-center justify-center rounded-xl active:bg-white/10" onClick={() => setPeriodo(moverPeriodo(periodo, 1))} aria-label="Mes siguiente">
        <ChevronRight />
      </button>
    </div>
  );
}

function Versiones<T extends { id: string; reemplaza_id: string | null; motivo_correccion: string | null; registrado_por: string; registrado_en: string }>({
  filas,
  id,
  resumen,
}: {
  filas: T[];
  id: string;
  resumen: (f: T) => string;
}) {
  const cadena = historia(filas, id);
  if (cadena.length < 2) return null;
  return (
    <details className="text-xs text-gris">
      <summary className="cursor-pointer text-ambar">{cadena.length - 1} corrección(es): ver versiones</summary>
      <ol className="mt-2 flex flex-col gap-1.5 border-l border-white/10 pl-3">
        {cadena.map((v, i) => (
          <li key={v.id} className={i === cadena.length - 1 ? 'text-crema' : 'line-through decoration-white/30'}>
            <span className="no-underline">v{i + 1} · {fmtFechaHora(v.registrado_en)} · {v.registrado_por}</span>
            <br />
            {resumen(v)}
            {v.motivo_correccion && <span className="block italic text-ambar-claro">Motivo: {v.motivo_correccion}</span>}
          </li>
        ))}
      </ol>
    </details>
  );
}

// ===========================================================================
const NOMBRE_COMPONENTE: Record<string, string> = {
  acueducto: 'Acueducto',
  alcantarillado: 'Alcantarillado',
  intereses: 'Intereses de mora',
  financiacion: 'Financiación',
  ajustes: 'Ajustes y redondeos',
};
const nombreComp = (k: string) => NOMBRE_COMPONENTE[k] ?? k;
const ORIGEN: Record<string, string> = { MANUAL: 'digitada', PDF: 'leída del PDF', CORREO: 'llegó por correo' };

/** Sube uno o varios PDF (o ZIP) de facturas: la app los lee y los registra en su mes. */
function SubirFacturas({ pin, onCambio }: { pin: string; onCambio: () => void }) {
  const [enviando, setEnviando] = useState(false);
  const [resultados, setResultados] = useState<{ archivo: string; estado: string; mensaje: string }[]>([]);
  const [err, setErr] = useState('');
  const subir = async (archivos: FileList | null) => {
    if (!archivos?.length) return;
    setEnviando(true);
    setErr('');
    try {
      const fd = new FormData();
      Array.from(archivos).forEach((a) => fd.append('archivos', a));
      const r = await api<{ resultados: typeof resultados }>(pin, '', '/api/servicios/factura-pdf', { method: 'POST', body: fd });
      setResultados(r.resultados);
      onCambio();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Error');
    } finally {
      setEnviando(false);
    }
  };
  return (
    <section className="glass flex flex-col gap-2 p-4">
      <p className="text-sm">
        <b>Facturas en PDF.</b> <span className="text-gris">Las que llegan por correo se registran solas. Si alguna falta, súbela aquí: la app lee kWh, m³, periodo y valores.</span>
      </p>
      <label className="btn-glass min-h-[44px] cursor-pointer self-start text-sm">
        {enviando ? 'Leyendo…' : 'Subir PDF de factura'}
        <input type="file" accept="application/pdf,application/zip,.pdf,.zip" multiple className="hidden" disabled={enviando} onChange={(e) => { subir(e.target.files); e.target.value = ''; }} />
      </label>
      {err && <p className="text-sm text-red-300" role="alert">{err}</p>}
      {resultados.length > 0 && (
        <ul className="flex flex-col gap-1 text-xs">
          {resultados.map((r, i) => (
            <li key={i} className={r.estado === 'registrada' || r.estado === 'corregida' ? 'text-[#7fd1ae]' : r.estado === 'duplicada' ? 'text-gris' : 'text-ambar-claro'}>
              {r.estado === 'registrada' || r.estado === 'corregida' ? '✓' : r.estado === 'duplicada' ? '=' : '⚠'} {r.archivo}: {r.mensaje}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function VistaMes({
  res,
  pin,
  periodo,
  setPeriodo,
  onEditar,
  onCambio,
}: {
  res: Respuesta;
  pin: string;
  periodo: string;
  setPeriodo: (p: string) => void;
  onEditar: (e: Edicion) => void;
  onCambio: () => void;
}) {
  const { datos, fotos } = res;
  const calculos = useMemo(() => calcularMes(datos, periodo), [datos, periodo]);
  const nombres = Object.fromEntries(datos.arrendatarios.map((a) => [a.id, a.nombre]));

  const totales: Record<string, { total: number; completo: boolean }> = {};
  for (const c of calculos)
    for (const [id, p] of Object.entries(c.partes)) {
      totales[id] ??= { total: 0, completo: true };
      if (c.completo) totales[id].total += p.total;
      totales[id].completo &&= c.completo;
    }

  return (
    <div className="flex flex-col gap-5">
      <SelectorMes periodo={periodo} setPeriodo={setPeriodo} />

      <section className="grid gap-3 sm:grid-cols-2">
        {datos.arrendatarios.map((a) => (
          <div key={a.id} className="glass flex flex-col gap-2 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-gris">{a.local}</p>
            <p className="font-semibold">{a.nombre}</p>
            <p className="font-display text-2xl font-semibold tabular-nums">{fmtCOP(totales[a.id]?.total ?? 0)}</p>
            <p className="text-xs text-gris">{totales[a.id]?.completo ? 'Cálculo completo' : 'Faltan datos: el valor puede cambiar'}</p>
            <Link href={`/admin/servicios/cobro?arrendatario=${a.id}&periodo=${periodo}`} className="btn-glass min-h-[44px] text-sm">
              <Printer size={16} /> Cuenta de cobro
            </Link>
          </div>
        ))}
      </section>

      <SubirFacturas pin={pin} onCambio={onCambio} />

      {calculos.map((c) => (
        <TarjetaCuenta key={c.cuenta.id} c={c} datos={datos} fotos={fotos} nombres={nombres} onEditar={onEditar} />
      ))}
    </div>
  );
}

function TarjetaCuenta({
  c,
  datos,
  fotos,
  nombres,
  onEditar,
}: {
  c: CalculoCuenta;
  datos: Datos;
  fotos: Record<string, string>;
  nombres: Record<string, string>;
  onEditar: (e: Edicion) => void;
}) {
  const { cuenta, factura } = c;
  const u = cuenta.unidad;
  return (
    <section className="glass flex flex-col gap-4 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-lg font-semibold">
          {NOMBRE_SERVICIO[cuenta.servicio]} · {cuenta.proveedor} <span className="text-sm font-normal text-gris">cuenta {cuenta.numero_cuenta}</span>
        </h2>
        <span className={`chip ${c.completo ? 'border-verde/60 text-[#7fd1ae]' : ''}`}>{c.completo ? 'Completo' : 'Incompleto'}</span>
      </div>

      {/* Factura */}
      <div className="flex flex-col gap-2 rounded-xl bg-white/[0.03] p-3">
        <p className="text-xs uppercase tracking-[0.18em] text-gris">Factura</p>
        {factura ? (
          <>
            <div className="flex gap-3">
              <Evidencia
                url={fotos[factura.foto_path]}
                ruta={factura.foto_path}
                titulo={`Factura ${cuenta.proveedor} ${cuenta.numero_cuenta}`}
                detalle={[`Tomada: ${fmtFechaHora(factura.foto_tomada_en)}`, `Registrada: ${fmtFechaHora(factura.registrado_en)} · ${factura.registrado_por}`, `SHA-256: ${factura.foto_sha256 ?? '—'}`]}
              />
              <dl className="grid flex-1 grid-cols-2 gap-x-3 gap-y-1 text-sm">
                {factura.numero_factura && (<><dt className="text-gris">N.º</dt><dd>{factura.numero_factura}</dd></>)}
                <dt className="text-gris">Valor del periodo</dt>
                <dd className="tabular-nums">{fmtCOP(factura.valor_total)}</dd>
                {factura.total_a_pagar !== null && factura.total_a_pagar !== undefined && Math.abs(factura.total_a_pagar - factura.valor_total) >= 1 && (
                  <><dt className="text-gris">Total a pagar impreso</dt><dd className="tabular-nums">{fmtCOP(factura.total_a_pagar)} <span className="text-xs text-gris">(saldo anterior {fmtCOP(factura.saldo_anterior ?? 0)})</span></dd></>
                )}
                {Object.entries(factura.componentes ?? {}).map(([k, v]) => (
                  <Fragment key={k}><dt className="text-gris">{nombreComp(k)}</dt><dd className="tabular-nums">{fmtCOP(v)}</dd></Fragment>
                ))}
                <dt className="text-gris">Consumo</dt>
                <dd className="tabular-nums">{fmtN(factura.consumo_total)} {u}</dd>
                <dt className="text-gris">Periodo</dt>
                <dd>{factura.periodo_desde ?? '?'} a {factura.periodo_hasta ?? '?'}</dd>
                <dt className="text-gris">Vence</dt>
                <dd>{factura.fecha_vencimiento ?? '—'}</dd>
                {!!factura.aseo && (<><dt className="text-gris">Aseo</dt><dd className="tabular-nums">{fmtCOP(factura.aseo)}</dd></>)}
                {!!factura.cargos_fijos && (<><dt className="text-gris">Cargos fijos</dt><dd className="tabular-nums">{fmtCOP(factura.cargos_fijos)}</dd></>)}
              </dl>
            </div>
            {factura.notas && <p className="text-xs text-gris">Nota: {factura.notas}</p>}
            <p className="text-xs text-gris">
              {factura.origen ? `${ORIGEN[factura.origen] ?? factura.origen} · ` : ''}Registrada por {factura.registrado_por} · {fmtFechaHora(factura.registrado_en)}
            </p>
            <Versiones filas={datos.facturas} id={factura.id} resumen={(f) => `${fmtCOP(f.valor_total)} · ${fmtN(f.consumo_total)} ${u}${f.aseo ? ` · aseo ${fmtCOP(f.aseo)}` : ''}`} />
            <button className="self-start text-sm text-ambar" onClick={() => onEditar({ tipo: 'factura', cuenta, corrige: factura })}>
              Corregir factura
            </button>
          </>
        ) : (
          <button className="btn-glass self-start text-sm" onClick={() => onEditar({ tipo: 'factura', cuenta, corrige: null })}>
            Registrar factura
          </button>
        )}
      </div>

      {/* Lecturas */}
      <div className="flex flex-col gap-2 rounded-xl bg-white/[0.03] p-3">
        <p className="text-xs uppercase tracking-[0.18em] text-gris">Submedidores</p>
        {c.lineas.map((l) => (
          <div key={l.submedidor.id} className="flex flex-col gap-2 border-b border-white/[0.06] pb-2 last:border-0">
            <div className="flex gap-3">
              {l.lectura ? (
                <Evidencia
                  url={fotos[l.lectura.foto_path]}
                  ruta={l.lectura.foto_path}
                  titulo={l.submedidor.nombre}
                  detalle={[`Tomada: ${fmtFechaHora(l.lectura.foto_tomada_en)}`, `Registrada: ${fmtFechaHora(l.lectura.registrado_en)} · ${l.lectura.registrado_por}`, `SHA-256: ${l.lectura.foto_sha256 ?? '—'}`]}
                />
              ) : (
                <div className="h-20 w-20 shrink-0 rounded-xl bg-white/[0.06]" />
              )}
              <div className="flex-1 text-sm">
                <p className="font-semibold">{l.submedidor.nombre}</p>
                <p className="text-xs text-gris">{l.submedidor.arrendatario_id ? nombres[l.submedidor.arrendatario_id] : 'Área común / propietario'}</p>
                {l.lectura ? (
                  <>
                    <p className="tabular-nums">
                      {fmtN(l.anterior!)} → {fmtN(l.actual!)} = <b>{fmtN(l.consumo!)} {u}</b>
                    </p>
                    <p className="text-xs text-gris">
                      {l.detalle ?? `Anterior: ${l.anteriorOrigen === 'HISTORIAL' ? 'del mes anterior' : l.anteriorOrigen === 'INICIAL' ? 'lectura inicial' : 'escrita a mano (primera lectura)'}`}
                    </p>
                  </>
                ) : (
                  <p className="text-gris">Sin lectura</p>
                )}
              </div>
            </div>
            {l.lectura && (
              <Versiones filas={datos.lecturas} id={l.lectura.id} resumen={(x) => `${fmtN(x.lectura_anterior)} → ${fmtN(x.lectura_actual)}`} />
            )}
            <button
              className="self-start text-sm text-ambar"
              onClick={() => onEditar({ tipo: 'lectura', cuenta, sub: l.submedidor, corrige: l.lectura })}
            >
              {l.lectura ? 'Corregir lectura' : 'Registrar lectura'}
            </button>
          </div>
        ))}
      </div>

      {/* Cálculo */}
      {factura && c.precioUnitario !== null && (
        <div className="overflow-x-auto rounded-xl bg-white/[0.03] p-3 text-sm">
          <p className="mb-2 text-xs uppercase tracking-[0.18em] text-gris">Cálculo</p>
          <table className="w-full tabular-nums [&_td:last-child]:whitespace-nowrap [&_td:last-child]:pl-3 [&_td:last-child]:align-top">
            <tbody className="[&_td]:py-1 [&_td:last-child]:text-right">
              <tr><td className="text-gris">Total factura</td><td>{fmtCOP(factura.valor_total)}</td></tr>
              {!!factura.aseo && <tr><td className="text-gris">− Aseo</td><td>{fmtCOP(factura.aseo)}</td></tr>}
              {!!factura.cargos_fijos && <tr><td className="text-gris">− Cargos fijos</td><td>{fmtCOP(factura.cargos_fijos)}</td></tr>}
              {Object.entries(c.separados).map(([k, v]) => (
                <tr key={k}><td className="text-gris">− {nombreComp(k)} ({c.regla?.componentes?.[k] ? describirReparto(c.regla.componentes[k], nombres) : ''})</td><td>{fmtCOP(v)}</td></tr>
              ))}
              {c.intereses && (
                <tr><td className="text-gris">− Intereses de mora (a cargo {c.intereses.quien === 'PROPIETARIO' ? 'del propietario' : `de ${nombres[c.intereses.quien] ?? '?'}`}: {c.intereses.motivo})</td><td>{fmtCOP(c.intereses.valor)}</td></tr>
              )}
              <tr><td className="text-gris">= Valor del consumo</td><td>{fmtCOP(c.base)}</td></tr>
              <tr>
                <td className="text-gris">Precio por {u} ({c.precioOrigen === 'FACTURA' ? 'de la factura' : `${fmtCOP(c.base)} ÷ ${fmtN(factura.consumo_total)} ${u}`})</td>
                <td>{fmtCOP(c.precioUnitario)} <span className="text-xs text-gris">({fmtN(c.precioUnitario, 2)})</span></td>
              </tr>
              <tr><td className="text-gris">Submedidores / sin submedidor (factura − submedidores)</td><td>{fmtN(c.consumoSubmedidores)} / {fmtN(c.consumoRemanente)} {u}</td></tr>
              {Math.round(c.valorRemanente) !== 0 && <tr><td className="text-gris">Diferencia (total − consumo × precio)</td><td>{fmtCOP(c.valorRemanente)}</td></tr>}
              {Object.entries(c.partes).map(([id, p]) => (
                <tr key={id} className="border-t border-white/10">
                  <td>
                    <b>{nombres[id]}</b>
                    <span className="block text-xs text-gris">
                      {fmtN(p.consumo)} {u} × {fmtN(c.precioUnitario!, 2)} = {fmtCOP(p.valorConsumo)}
                      {Math.round(p.remanente) ? ` · diferencia ${fmtCOP(p.remanente)}` : ''}
                      {p.fijos ? ` · fijos ${fmtCOP(p.fijos)}` : ''}
                      {p.aseo ? ` · aseo ${fmtCOP(p.aseo)}` : ''}
                      {Object.entries(p.componentes).map(([k, v]) => (v ? ` · ${nombreComp(k).toLowerCase()} ${fmtCOP(v)}` : '')).join('')}
                      {p.intereses ? ` · intereses ${fmtCOP(p.intereses)}` : ''}
                    </span>
                  </td>
                  <td className="font-semibold">{fmtCOP(p.total)}</td>
                </tr>
              ))}
              <tr className="border-t border-white/10"><td className="text-gris">Propietario (áreas comunes y resto)</td><td>{fmtCOP(c.propietario)}</td></tr>
            </tbody>
          </table>
          {c.regla && (
            <p className="mt-2 text-xs text-gris">
              Regla: consumo sin submedidor {c.regla.resto === 'PROPIETARIO' ? 'del propietario' : `de ${nombres[c.regla.resto] ?? '?'}`}; diferencia {describirReparto(c.regla.remanente, nombres)}; cargos fijos {describirReparto(c.regla.fijos, nombres)}; aseo{' '}
              {describirReparto(c.regla.aseo as Reparto, nombres)}
              {Object.entries(c.regla.componentes ?? {}).map(([k, r]) => `; ${nombreComp(k).toLowerCase()} ${describirReparto(r, nombres)}`).join('')}.
            </p>
          )}
        </div>
      )}
      {(c.faltan.length > 0 || c.avisos.length > 0) && (
        <ul className="flex flex-col gap-1 text-xs">
          {c.faltan.map((f) => <li key={f} className="text-gris">• Falta: {f}</li>)}
          {c.avisos.map((a) => <li key={a} className="text-ambar-claro">⚠ {a}</li>)}
        </ul>
      )}
    </section>
  );
}

// ===========================================================================
function VistaSaldo({ res, pin, onCambio }: { res: Respuesta; pin: string; onCambio: () => void }) {
  const { datos, fotos } = res;
  const [arrId, setArrId] = useState(datos.arrendatarios[0]?.id ?? '');
  const saldo = useMemo(() => saldoArrendatario(datos, arrId), [datos, arrId]);
  const [corrigiendo, setCorrigiendo] = useState<Pago | null>(null);
  const [vista, setVista] = useState<'linea' | 'extracto'>('linea');
  const arr = datos.arrendatarios.find((a) => a.id === arrId);
  if (!arr) return <p className="text-gris">No hay arrendatarios.</p>;

  return (
    <div className="flex flex-col gap-5">
      {datos.arrendatarios.length > 1 && (
        <select className="input" value={arrId} onChange={(e) => setArrId(e.target.value)}>
          {datos.arrendatarios.map((a) => <option key={a.id} value={a.id}>{a.local} · {a.nombre}</option>)}
        </select>
      )}
      {saldo.pendientes > 0 && <p className="text-xs text-ambar-claro">⚠ {saldo.pendientes} cuenta(s)-mes con datos incompletos no suman al cobro.</p>}

      <div className="glass flex p-1 text-sm" role="tablist">
        {(['linea', 'extracto'] as const).map((v) => (
          <button key={v} role="tab" aria-selected={vista === v} onClick={() => setVista(v)} className={`flex-1 rounded-xl py-2 ${vista === v ? 'bg-white/10 text-crema' : 'text-gris'}`}>
            {v === 'linea' ? 'Mes a mes' : 'Extracto'}
          </button>
        ))}
      </div>

      {vista === 'linea' ? (
        <LineaTiempo datos={datos} saldo={saldo} arrId={arr.id} fotos={fotos} onCorregir={setCorrigiendo} />
      ) : (
      <>
      <Barras datos={datos} arrId={arr.id} />
      <section className="glass overflow-x-auto p-3">
        <table className="w-full min-w-[520px] text-sm tabular-nums">
          <thead className="text-left text-xs text-gris">
            <tr><th className="py-1">Mes</th><th>Concepto</th><th className="text-right">Cargo</th><th className="text-right">Abono</th><th className="text-right">Saldo</th></tr>
          </thead>
          <tbody>
            {saldo.movimientos.reduce<{ filas: JSX.Element[]; acum: number }>(
              (acc, m, i) => {
                acc.acum += m.cargo - m.abono;
                acc.filas.push(
                  <tr key={i} className={`border-t border-white/[0.06] ${m.completo ? '' : 'text-gris'}`}>
                    <td className="py-1.5 capitalize">{nombreMes(m.periodo)}</td>
                    <td>
                      {m.concepto}
                      {m.pago && (
                        <span className="ml-2 inline-flex items-center gap-2">
                          {m.pago.foto_path && (
                            <Evidencia url={fotos[m.pago.foto_path]} ruta={m.pago.foto_path} titulo={`Comprobante ${m.pago.fecha}`} tamano="h-8 w-8" />
                          )}
                          <button className="text-xs text-ambar" onClick={() => setCorrigiendo(m.pago!)}>corregir</button>
                        </span>
                      )}
                    </td>
                    <td className="text-right">{m.cargo ? fmtCOP(m.cargo) : ''}</td>
                    <td className="text-right">{m.abono ? fmtCOP(m.abono) : ''}</td>
                    <td className="text-right">{fmtCOP(acc.acum)}</td>
                  </tr>
                );
                return acc;
              },
              { filas: [], acum: 0 }
            ).filas}
            {!saldo.movimientos.length && <tr><td colSpan={5} className="py-3 text-center text-gris">Sin movimientos todavía.</td></tr>}
          </tbody>
        </table>
      </section>

      </>
      )}

      <FormPago key={corrigiendo?.id ?? 'nuevo'} pin={pin} datos={datos} arrendatarioId={arr.id} corrige={corrigiendo} onListo={() => { setCorrigiendo(null); onCambio(); }} onCancelar={corrigiendo ? () => setCorrigiendo(null) : undefined} />
    </div>
  );
}

const COLOR_SERVICIO: Record<string, string> = { ENERGIA: 'bg-ambar', AGUA: 'bg-sky-400', GAS: 'bg-rose-400' };
const ICONO_SERVICIO: Record<string, typeof Zap> = { ENERGIA: Zap, AGUA: Droplets, GAS: Flame };

/** Línea de tiempo: cada mes con lo que le toca por servicio, lo que pagó y el saldo acumulado. */
function LineaTiempo({
  datos,
  saldo,
  arrId,
  fotos,
  onCorregir,
}: {
  datos: Datos;
  saldo: Saldo;
  arrId: string;
  fotos: Record<string, string>;
  onCorregir: (p: Pago) => void;
}) {
  const meses = Array.from(new Set(saldo.movimientos.map((m) => m.periodo))).sort();
  let acum = 0;
  const filas = meses.map((p) => {
    const ms = saldo.movimientos.filter((m) => m.periodo === p);
    acum += ms.reduce((s, m) => s + m.cargo - m.abono, 0);
    return { p, cs: calcularMes(datos, p).filter((c) => c.partes[arrId]), pagos: ms.filter((m) => m.pago), saldo: acum };
  });
  if (!filas.length) return <p className="text-sm text-gris">Sin movimientos todavía.</p>;
  return (
    <ol className="relative flex flex-col gap-5 border-l border-white/15 pl-5">
      {[...filas].reverse().map((m) => (
        <li key={m.p} className="relative">
          <span className={`absolute -left-[27px] top-1.5 h-3.5 w-3.5 rounded-full ${m.saldo > 0 ? 'bg-ambar' : 'bg-verde'}`} />
          <p className="font-display text-lg font-semibold capitalize">{nombreMes(m.p)}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {m.cs.map((c) => {
              const Icono = ICONO_SERVICIO[c.cuenta.servicio];
              return (
                <span key={c.cuenta.id} className={`chip gap-1 text-crema ${c.completo ? '' : 'border-dashed text-gris'}`}>
                  <Icono size={12} /> {c.completo ? fmtCOP(c.partes[arrId].total) : `falta ${c.faltan.length > 1 ? 'soportes' : 'soporte'}`}
                </span>
              );
            })}
          </div>
          {m.pagos.map((mv) => (
            <p key={mv.pago!.id} className="mt-1.5 flex items-center gap-2 text-sm text-[#7fd1ae]">
              <Check size={14} /> {mv.concepto}: {fmtCOP(mv.abono)}
              {mv.pago!.foto_path && <Evidencia url={fotos[mv.pago!.foto_path]} ruta={mv.pago!.foto_path} titulo={`Comprobante ${mv.pago!.fecha}`} tamano="h-7 w-7" />}
              <button className="text-xs text-ambar" onClick={() => onCorregir(mv.pago!)}>corregir</button>
            </p>
          ))}
          <p className="mt-1.5 text-sm">
            Saldo:{' '}
            <b className={m.saldo > 0 ? 'text-ambar' : 'text-[#7fd1ae]'}>{m.saldo > 0 ? fmtCOP(m.saldo) : m.saldo < 0 ? `${fmtCOP(-m.saldo)} a favor` : 'al día'}</b>
          </p>
        </li>
      ))}
    </ol>
  );
}

/** Gráfica de barras: lo cobrado cada mes, partido por servicio. */
function Barras({ datos, arrId }: { datos: Datos; arrId: string }) {
  const meses = periodosConDatos(datos).slice(-12);
  const cols = meses.map((p) => {
    const cs = calcularMes(datos, p).filter((c) => c.completo && c.partes[arrId]);
    return { p, cs, total: cs.reduce((s, c) => s + c.partes[arrId].total, 0) };
  });
  const max = Math.max(1, ...cols.map((c) => c.total));
  if (!cols.length) return null;
  return (
    <section className="glass p-3">
      <div className="flex h-28 items-end gap-2 border-b border-white/10 pb-1">
        {cols.map((c) => (
          <div key={c.p} className="flex flex-1 flex-col items-center gap-1" title={`${nombreMes(c.p)}: ${fmtCOP(c.total)}`}>
            <div className="flex w-full max-w-[36px] flex-col-reverse overflow-hidden rounded-t" style={{ height: `${(c.total / max) * 96}px` }}>
              {c.cs.map((x) => (
                <span key={x.cuenta.id} className={COLOR_SERVICIO[x.cuenta.servicio]} style={{ height: `${(x.partes[arrId].total / (c.total || 1)) * 100}%` }} />
              ))}
            </div>
            <span className="text-[10px] capitalize text-gris">{nombreMes(c.p).slice(0, 3)}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 flex gap-3 text-[11px] text-gris">
        {Object.entries(COLOR_SERVICIO).map(([k, v]) => (
          <span key={k} className="flex items-center gap-1"><span className={`h-2 w-2 rounded-full ${v}`} /> {NOMBRE_SERVICIO[k as keyof typeof NOMBRE_SERVICIO]}</span>
        ))}
      </p>
    </section>
  );
}

function FormPago({
  pin,
  datos,
  arrendatarioId,
  corrige,
  onListo,
  onCancelar,
}: {
  pin: string;
  datos: Datos;
  arrendatarioId: string;
  corrige: Pago | null;
  onListo: () => void;
  onCancelar?: () => void;
}) {
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
  const [f, setF] = useState({
    tipo: corrige?.tipo ?? 'ABONO',
    fecha: corrige?.fecha ?? hoy,
    valor: corrige ? String(corrige.valor) : '',
    periodo: corrige?.periodo ?? periodoDe(new Date()),
    medio: corrige?.medio ?? 'Transferencia Bancolombia',
    referencia: corrige?.referencia ?? '',
    factura_id: corrige?.factura_id ?? '',
    notas: corrige?.notas ?? '',
  });
  const [foto, setFoto] = useState<FotoLista | null>(null);
  const [motivo, setMotivo] = useState('');
  const [err, setErr] = useState('');
  const [enviando, setEnviando] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const facturas = vigentes(datos.facturas).sort((a, b) => b.periodo.localeCompare(a.periodo));
  const cuentaDe = (id: string) => datos.cuentas.find((c) => c.id === id);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setEnviando(true);
    try {
      const fd = new FormData();
      fd.set('arrendatario_id', arrendatarioId);
      Object.entries(f).forEach(([k, v]) => fd.set(k, v));
      if (foto) fd.set('foto', foto.archivo);
      if (corrige) {
        fd.set('reemplaza_id', corrige.id);
        fd.set('motivo_correccion', motivo);
      }
      await api(pin, '', '/api/servicios/pago', { method: 'POST', body: fd });
      onListo();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Error');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="glass flex flex-col gap-4 p-4">
      <h2 className="font-display text-lg font-semibold">{corrige ? 'Corregir o anular pago' : 'Registrar pago'}</h2>
      <Campo label="Tipo">
        <select className="input" value={f.tipo} onChange={set('tipo')}>
          <option value="ABONO">Pago al propietario (transferencia, efectivo)</option>
          <option value="PAGO_FACTURA">Pagó la factura completa directo a la empresa</option>
        </select>
      </Campo>
      {f.tipo === 'PAGO_FACTURA' && (
        <Campo label="Factura que pagó" ayuda="Se le abona el valor pagado; queda debiendo solo su parte.">
          <select
            className="input"
            value={f.factura_id}
            onChange={(e) => {
              const fa = facturas.find((x) => x.id === e.target.value);
              setF({ ...f, factura_id: e.target.value, valor: fa ? String(fa.valor_total) : f.valor, periodo: fa?.periodo ?? f.periodo });
            }}
            required
          >
            <option value="">Elige…</option>
            {facturas.map((fa) => (
              <option key={fa.id} value={fa.id}>
                {nombreMes(fa.periodo)} · {cuentaDe(fa.cuenta_id)?.proveedor} · {fmtCOP(fa.valor_total)}
              </option>
            ))}
          </select>
        </Campo>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Campo label="Fecha del pago"><input className="input" type="date" value={f.fecha} onChange={set('fecha')} required /></Campo>
        <Campo label={corrige ? 'Valor ($) · 0 = anular' : 'Valor ($)'}><input className="input" inputMode="decimal" value={f.valor} onChange={set('valor')} required /></Campo>
      </div>
      <Campo label="Mes que paga">
        <input className="input" type="month" value={f.periodo.slice(0, 7)} onChange={(e) => setF({ ...f, periodo: e.target.value ? `${e.target.value}-01` : '' })} />
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo label="Medio"><input className="input" value={f.medio} onChange={set('medio')} /></Campo>
        <Campo label="Referencia"><input className="input" value={f.referencia} onChange={set('referencia')} /></Campo>
      </div>
      <FotoInput etiqueta={`Comprobante de pago · ${f.fecha}`} texto="Foto del comprobante" permitirPdf valor={foto} onChange={setFoto} existente={corrige?.foto_path} />
      <Campo label="Notas"><textarea className="input min-h-[60px] py-3" value={f.notas} onChange={set('notas')} /></Campo>
      {corrige && (
        <Campo label="Motivo de la corrección"><textarea className="input min-h-[60px] py-3" value={motivo} onChange={(e) => setMotivo(e.target.value)} required /></Campo>
      )}
      {err && <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-200" role="alert">{err}</p>}
      <button className="btn-ambar" disabled={enviando}>{enviando ? 'Guardando…' : corrige ? 'Guardar corrección' : 'Registrar pago'}</button>
      {onCancelar && <button type="button" className="btn-glass" onClick={onCancelar}>Cancelar</button>}
    </form>
  );
}

// ===========================================================================
function VistaHistorial({ res, irAMes }: { res: Respuesta; irAMes: (p: string) => void }) {
  const { datos, auditoria } = res;
  const periodos = periodosConDatos(datos).reverse();
  const nombres = Object.fromEntries(datos.arrendatarios.map((a) => [a.id, a.nombre]));
  return (
    <div className="flex flex-col gap-6">
      <section className="glass overflow-x-auto p-3">
        <h2 className="mb-2 font-display text-lg font-semibold">Por mes</h2>
        <table className="w-full min-w-[520px] text-sm tabular-nums">
          <thead className="text-left text-xs text-gris">
            <tr>
              <th className="py-1">Mes</th>
              {datos.cuentas.map((c) => <th key={c.id}>{c.proveedor}</th>)}
              <th className="text-right">Total arrendatarios</th>
            </tr>
          </thead>
          <tbody>
            {periodos.map((p) => {
              const cs = calcularMes(datos, p);
              const total = cs.reduce((s, c) => s + Object.values(c.partes).reduce((a, x) => a + x.total, 0), 0);
              return (
                <tr key={p} className="cursor-pointer border-t border-white/[0.06] hover:bg-white/[0.03]" onClick={() => irAMes(p)}>
                  <td className="py-1.5 capitalize text-ambar">{nombreMes(p)}</td>
                  {cs.map((c) => (
                    <td key={c.cuenta.id} className={c.completo ? '' : 'text-gris'}>
                      {c.completo ? fmtCOP(Object.values(c.partes).reduce((a, x) => a + x.total, 0)) : 'incompleto'}
                    </td>
                  ))}
                  <td className="text-right">{fmtCOP(total)}</td>
                </tr>
              );
            })}
            {!periodos.length && <tr><td colSpan={9} className="py-3 text-center text-gris">Todavía no hay meses registrados.</td></tr>}
          </tbody>
        </table>
      </section>

      <section className="glass p-3">
        <h2 className="mb-1 font-display text-lg font-semibold">Auditoría</h2>
        <p className="mb-3 text-xs text-gris">Cada registro, corrección y cambio de configuración, con lo que había antes. Nada se borra.</p>
        <ol className="flex flex-col gap-2 text-sm">
          {auditoria.map((a) => (
            <li key={a.id} className="border-t border-white/[0.06] pt-2">
              <p>
                <span className={`chip mr-2 ${a.accion === 'CORREGIR' ? 'border-ambar/60 text-ambar' : ''}`}>{a.accion}</span>
                {etiquetaTabla(a.tabla)} · <span className="text-gris">{a.actor} · {fmtFechaHora(a.en)}</span>
              </p>
              <details className="mt-1 text-xs text-gris">
                <summary className="cursor-pointer">Ver datos</summary>
                <pre className="mt-1 max-h-60 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-black/40 p-2">
                  {a.antes ? `ANTES:\n${JSON.stringify(a.antes, null, 1)}\n\n` : ''}DESPUÉS:{'\n'}{JSON.stringify(a.despues, null, 1)}
                </pre>
              </details>
            </li>
          ))}
          {!auditoria.length && <li className="text-gris">Sin movimientos.</li>}
        </ol>
      </section>
      <p className="text-xs text-gris">Arrendatarios: {Object.values(nombres).join(', ')}</p>
    </div>
  );
}

const etiquetaTabla = (t: string) =>
  ({ sp_facturas: 'Factura', sp_lecturas: 'Lectura', sp_pagos: 'Pago', sp_reglas: 'Regla de reparto', sp_submedidores: 'Submedidor' })[t] ?? t;

// ===========================================================================
function VistaConfig({ res, pin, onCambio }: { res: Respuesta; pin: string; onCambio: () => void }) {
  const { datos } = res;
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-gris">
        Los cambios no borran nada: una regla nueva rige desde el mes que elijas y los meses anteriores se siguen calculando con la regla que tenían.
      </p>
      {[...datos.cuentas].sort((a, b) => a.orden - b.orden).map((c) => (
        <ConfigCuenta key={c.id} cuenta={c} datos={datos} pin={pin} onCambio={onCambio} />
      ))}
    </div>
  );
}

function RepartoInput({ valor, onChange, arrendatarios }: { valor: Reparto; onChange: (r: Reparto) => void; arrendatarios: { id: string; nombre: string }[] }) {
  const modo = typeof valor === 'string' ? valor : 'PORCENTAJE';
  return (
    <div className="flex flex-col gap-2">
      <select
        className="input"
        value={modo}
        onChange={(e) => onChange(e.target.value === 'PORCENTAJE' ? Object.fromEntries(arrendatarios.map((a) => [a.id, 50])) : (e.target.value as Reparto))}
      >
        <option value="PROPIETARIO">Lo asume el propietario</option>
        <option value="PROPORCIONAL">En proporción al consumo</option>
        <option value="IGUAL">Por partes iguales (arrendatarios y propietario)</option>
        <option value="PORCENTAJE">Porcentaje fijo</option>
      </select>
      {typeof valor === 'object' &&
        arrendatarios.map((a) => (
          <label key={a.id} className="flex items-center gap-2 text-sm">
            <span className="flex-1">{a.nombre}</span>
            <input className="input w-24" inputMode="decimal" value={valor[a.id] ?? 0} onChange={(e) => onChange({ ...valor, [a.id]: Number(e.target.value) || 0 })} />%
          </label>
        ))}
    </div>
  );
}

function ConfigCuenta({ cuenta, datos, pin, onCambio }: { cuenta: Cuenta; datos: Datos; pin: string; onCambio: () => void }) {
  const actual = reglaVigente(datos, cuenta.id, '9999-12-01');
  const subs = datos.submedidores.filter((s) => s.cuenta_id === cuenta.id);
  const arrs = datos.arrendatarios;
  const nombres = Object.fromEntries(datos.arrendatarios.map((a) => [a.id, a.nombre]));
  const [regla, setRegla] = useState(actual?.regla ?? { resto: 'PROPIETARIO', aseo: {}, fijos: 'PROPIETARIO' as Reparto, remanente: 'PROPIETARIO' as Reparto });
  const [desde, setDesde] = useState(periodoDe(new Date()).slice(0, 7));
  const [nota, setNota] = useState('');
  const [sub, setSub] = useState({ nombre: '', arrendatario_id: '', serial: '', lectura_inicial: '' });
  const [msg, setMsg] = useState('');

  const enviar = async (body: unknown) => {
    setMsg('');
    try {
      await api(pin, '', '/api/servicios/config', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      onCambio();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Error');
    }
  };

  return (
    <section className="glass flex flex-col gap-4 p-4">
      <h2 className="font-display text-lg font-semibold">
        {NOMBRE_SERVICIO[cuenta.servicio]} · {cuenta.proveedor} <span className="text-sm font-normal text-gris">cuenta {cuenta.numero_cuenta}</span>
      </h2>
      {actual && (
        <p className="text-sm text-gris">
          Regla actual (desde {nombreMes(actual.vigente_desde)}): consumo sin submedidor{' '}
          {actual.regla.resto === 'PROPIETARIO' ? 'del propietario' : `de ${nombres[actual.regla.resto] ?? '?'}`}; diferencia {describirReparto(actual.regla.remanente, nombres)}; fijos{' '}
          {describirReparto(actual.regla.fijos, nombres)}; aseo {describirReparto(actual.regla.aseo as Reparto, nombres)}.
        </p>
      )}
      <details>
        <summary className="cursor-pointer text-sm text-ambar">Cambiar regla de reparto</summary>
        <div className="mt-3 flex flex-col gap-3">
          <Campo label="Rige desde el mes"><input className="input" type="month" value={desde} onChange={(e) => setDesde(e.target.value)} /></Campo>
          <Campo label="Consumo que no mide ningún submedidor (factura − submedidores)" ayuda="Luz: el submedidor mide a la arrendataria y el resto es del propietario. Agua: el submedidor mide al propietario y el resto es de la arrendataria.">
            <select className="input" value={regla.resto} onChange={(e) => setRegla({ ...regla, resto: e.target.value })}>
              <option value="PROPIETARIO">Del propietario (áreas comunes)</option>
              {arrs.map((a) => <option key={a.id} value={a.id}>De {a.nombre}</option>)}
            </select>
          </Campo>
          <Campo label="Diferencia de dinero (total − consumo × precio: contribuciones, ajustes)"><RepartoInput valor={regla.remanente} onChange={(r) => setRegla({ ...regla, remanente: r })} arrendatarios={arrs} /></Campo>
          <Campo label="Cargos fijos"><RepartoInput valor={regla.fijos} onChange={(r) => setRegla({ ...regla, fijos: r })} arrendatarios={arrs} /></Campo>
          <Campo label="Aseo (% de cada arrendatario)">
            <div className="flex flex-col gap-2">
              {arrs.map((a) => (
                <label key={a.id} className="flex items-center gap-2 text-sm">
                  <span className="flex-1">{a.nombre}</span>
                  <input className="input w-24" inputMode="decimal" value={regla.aseo[a.id] ?? 0} onChange={(e) => setRegla({ ...regla, aseo: { ...regla.aseo, [a.id]: Number(e.target.value) || 0 } })} />%
                </label>
              ))}
            </div>
          </Campo>
          <Campo label="Nota (por qué cambia)"><input className="input" value={nota} onChange={(e) => setNota(e.target.value)} /></Campo>
          <button className="btn-ambar" onClick={() => enviar({ tipo: 'regla', cuenta_id: cuenta.id, vigente_desde: `${desde}-01`, regla, nota })}>Guardar regla</button>
        </div>
      </details>

      <div className="flex flex-col gap-2">
        <p className="text-xs uppercase tracking-[0.18em] text-gris">Submedidores</p>
        {subs.map((s) => (
          <p key={s.id} className="text-sm">
            {s.nombre} <span className="text-gris">· {s.arrendatario_id ? nombres[s.arrendatario_id] : 'área común / propietario'}{s.serial ? ` · serial ${s.serial}` : ''}{s.lectura_inicial !== null ? ` · inicial ${fmtN(s.lectura_inicial)}` : ''}</span>
          </p>
        ))}
        <details>
          <summary className="cursor-pointer text-sm text-ambar">Agregar submedidor</summary>
          <div className="mt-3 flex flex-col gap-3">
            <Campo label="Nombre"><input className="input" value={sub.nombre} onChange={(e) => setSub({ ...sub, nombre: e.target.value })} placeholder="Ej: Áreas comunes (energía)" /></Campo>
            <Campo label="¿De quién es?">
              <select className="input" value={sub.arrendatario_id} onChange={(e) => setSub({ ...sub, arrendatario_id: e.target.value })}>
                <option value="">Área común / propietario</option>
                {datos.arrendatarios.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
              </select>
            </Campo>
            <div className="grid grid-cols-2 gap-3">
              <Campo label="Serial"><input className="input" value={sub.serial} onChange={(e) => setSub({ ...sub, serial: e.target.value })} /></Campo>
              <Campo label={`Lectura inicial (${cuenta.unidad})`}><input className="input" inputMode="decimal" value={sub.lectura_inicial} onChange={(e) => setSub({ ...sub, lectura_inicial: e.target.value.replace(',', '.') })} /></Campo>
            </div>
            <button className="btn-glass" onClick={() => enviar({ tipo: 'submedidor', cuenta_id: cuenta.id, ...sub })}>Agregar</button>
          </div>
        </details>
      </div>
      {msg && <p className="text-sm text-red-300" role="alert">{msg}</p>}
    </section>
  );
}
