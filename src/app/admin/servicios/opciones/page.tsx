'use client';

import {
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Droplets,
  FileText,
  Flame,
  MessageCircle,
  Paperclip,
  Printer,
  Zap,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { calcularMes, fmtCOP, fmtN, nombreMes, saldoArrendatario, type CalculoCuenta } from '@/lib/servicios/calculo';
import { ARR_LOCAL3 } from '@/lib/servicios/semilla';
import type { Servicio } from '@/lib/servicios/tipos';
import { NOMBRE_SERVICIO } from '@/lib/servicios/tipos';
import { EJEMPLO, MES_ACTUAL, MESES_EJEMPLO } from './ejemplo';

/**
 * Prototipos para escoger el diseño del módulo de servicios (datos de ejemplo,
 * cálculo real). ?op=A|B|C muestra una sola opción.
 */
const ICONO: Record<Servicio, typeof Zap> = { ENERGIA: Zap, AGUA: Droplets, GAS: Flame };
const CORTO: Record<Servicio, string> = { ENERGIA: 'Luz', AGUA: 'Agua', GAS: 'Gas' };
const A = ARR_LOCAL3;

const mes = MES_ACTUAL;
const calc = calcularMes(EJEMPLO, mes);
const saldo = saldoArrendatario(EJEMPLO, A);
const parte = (c: CalculoCuenta) => c.partes[A]?.total ?? 0;
const precio = (c: CalculoCuenta) => `$ ${fmtN(c.precioUnitario ?? 0, 2)}`;
const fmtSaldo = (v: number) => (v < 0 ? `${fmtCOP(-v)} a favor` : fmtCOP(v));
const totalMes = calc.filter((c) => c.completo).reduce((s, c) => s + parte(c), 0);
const porMes = MESES_EJEMPLO.map((p) => {
  const cs = calcularMes(EJEMPLO, p);
  const pagos = saldo.movimientos.filter((m) => m.periodo === p && m.abono);
  return {
    p,
    cs,
    cobrado: cs.filter((c) => c.completo).reduce((s, c) => s + parte(c), 0),
    pagado: pagos.reduce((s, m) => s + m.abono, 0),
    pagos,
    completo: cs.every((c) => c.completo),
  };
});
let acum = 0;
const conSaldo = porMes.map((m) => ({ ...m, saldo: (acum += m.cobrado - m.pagado) }));
const saldoFinal = acum;

// ---------------------------------------------------------------------------
function Telefono({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <figure className="flex shrink-0 flex-col items-center gap-2">
      <figcaption className="text-xs uppercase tracking-[0.18em] text-gris">{titulo}</figcaption>
      <div className="h-[700px] w-[330px] overflow-hidden rounded-[36px] border-[6px] border-[#2a2c35] bg-noche text-crema shadow-2xl">
        <div className="h-full overflow-hidden">{children}</div>
      </div>
    </figure>
  );
}

function Foto({ className = '', etiqueta }: { className?: string; etiqueta?: string }) {
  return (
    <div className={`relative flex items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#d9d3c2] to-[#a9a291] text-[#3a3a3a] ${className}`}>
      <FileText size={20} className="opacity-50" />
      {etiqueta && <span className="absolute inset-x-0 bottom-0 bg-black/70 px-1 py-0.5 text-[8px] text-ambar">{etiqueta}</span>}
    </div>
  );
}

const Barra = ({ titulo, atras }: { titulo: string; atras?: boolean }) => (
  <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 pb-3 pt-5">
    {atras && <ChevronLeft size={20} className="text-gris" />}
    <p className="flex-1 font-display text-base font-semibold">{titulo}</p>
  </div>
);

// ===========================================================================
// Opción A · Tarjetas
// ===========================================================================
function A_Captura() {
  return (
    <>
      <Barra titulo="Servicios · Local 3" />
      <div className="flex flex-col gap-3 p-4">
        <div className="glass flex items-center justify-between p-2">
          <ChevronLeft size={18} />
          <div className="text-center">
            <p className="text-[10px] uppercase tracking-[0.18em] text-gris">Mes de cobro</p>
            <p className="font-display text-lg font-semibold capitalize">{nombreMes(mes)}</p>
          </div>
          <ChevronRight size={18} />
        </div>
        {calc.map((c) => {
          const Icono = ICONO[c.cuenta.servicio];
          const listo = c.completo;
          return (
            <div key={c.cuenta.id} className={`glass flex items-center gap-3 p-3 ${listo ? 'border-verde/50' : ''}`}>
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${listo ? 'bg-verde/25' : 'bg-ambar/15 text-ambar'}`}>
                <Icono size={20} />
              </span>
              <div className="flex-1 text-sm">
                <p className="font-semibold">{NOMBRE_SERVICIO[c.cuenta.servicio]} · {c.cuenta.proveedor}</p>
                <p className="text-[11px] text-gris">Cuenta {c.cuenta.numero_cuenta}</p>
                <p className="mt-1 flex gap-2 text-[11px]">
                  <Est ok={!!c.factura} t="Recibo" />
                  {c.lineas.length > 0 && <Est ok={c.lineas.every((l) => l.lectura)} t="Contador" />}
                </p>
              </div>
              <ChevronRight size={18} className="text-gris" />
            </div>
          );
        })}
        <div className="rounded-xl bg-white/[0.04] p-3 text-sm">
          <p className="text-gris">Local 3 debe este mes</p>
          <p className="font-display text-2xl font-semibold">{fmtCOP(totalMes)}</p>
          <p className="text-[11px] text-ambar-claro">Falta el recibo de gas</p>
        </div>
      </div>
    </>
  );
}

function A_Cruce() {
  return (
    <>
      <Barra titulo="Saldo · Local 3" atras />
      <div className="flex flex-col gap-3 p-4">
        <div className="grid grid-cols-3 gap-2">
          {[
            ['Cobrado', saldo.cargos],
            ['Pagado', saldo.abonos],
            ['Debe', saldoFinal],
          ].map(([t, v]) => (
            <div key={t as string} className="glass p-2">
              <p className="text-[10px] text-gris">{t}</p>
              <p className="font-display text-sm font-semibold">{fmtCOP(v as number)}</p>
            </div>
          ))}
        </div>
        {conSaldo.map((m) => (
          <div key={m.p} className="glass flex flex-col gap-2 p-3 text-sm">
            <div className="flex justify-between">
              <p className="font-semibold capitalize">{nombreMes(m.p)}</p>
              <span className={`chip py-0.5 text-[10px] ${m.completo ? 'border-verde/50 text-[#7fd1ae]' : 'text-ambar'}`}>{m.completo ? 'Completo' : 'Falta gas'}</span>
            </div>
            {m.cs.map((c) => (
              <p key={c.cuenta.id} className="flex justify-between text-[12px] text-gris">
                <span>{CORTO[c.cuenta.servicio]}</span>
                <span>{c.completo ? fmtCOP(parte(c)) : '—'}</span>
              </p>
            ))}
            {m.pagos.map((pg, i) => (
              <p key={i} className="flex justify-between text-[12px] text-[#7fd1ae]">
                <span>{pg.concepto}</span>
                <span>−{fmtCOP(pg.abono)}</span>
              </p>
            ))}
            <p className="flex justify-between border-t border-white/10 pt-1 font-semibold">
              <span>Saldo</span>
              <span className={m.saldo < 0 ? 'text-[#7fd1ae]' : ''}>{fmtSaldo(m.saldo)}</span>
            </p>
          </div>
        ))}
      </div>
    </>
  );
}

function Papel({ children }: { children: ReactNode }) {
  return <div className="m-3 rounded-lg bg-white p-4 text-[10.5px] leading-snug text-black">{children}</div>;
}

function A_Cobro() {
  return (
    <>
      <Barra titulo="Cuenta de cobro" atras />
      <Papel>
        <p className="text-sm font-bold uppercase">Cuenta de cobro N.º 202612-3</p>
        <p className="text-neutral-600">Servicios públicos · diciembre 2026</p>
        <p className="mt-2"><b>Debe:</b> Mi Dulce Jesús Mío S.A.S. · Local 3</p>
        {calc.map((c) => (
          <div key={c.cuenta.id} className="mt-2 border-t border-black/15 pt-1">
            <p className="font-semibold">{NOMBRE_SERVICIO[c.cuenta.servicio]} · {c.cuenta.proveedor} {c.cuenta.numero_cuenta}</p>
            {c.completo ? (
              <>
                <p>{fmtN(c.partes[A].consumo)} {c.cuenta.unidad} × {precio(c)} = {fmtCOP(c.partes[A].valorConsumo)}</p>
                {c.partes[A].aseo > 0 && <p>Aseo 50 %: {fmtCOP(c.partes[A].aseo)}</p>}
                <p className="text-right font-semibold">{fmtCOP(parte(c))}</p>
              </>
            ) : (
              <p className="text-red-700">Pendiente: falta el recibo</p>
            )}
          </div>
        ))}
        <div className="mt-2 border-t-2 border-black pt-1">
          <p className="flex justify-between"><span>Diciembre</span><span>{fmtCOP(totalMes)}</span></p>
          <p className="flex justify-between"><span>Saldo anterior</span><span>{fmtSaldo(conSaldo[1].saldo)}</span></p>
          <p className="flex justify-between text-sm font-bold"><span>TOTAL A PAGAR</span><span>{fmtCOP(saldoFinal)}</span></p>
        </div>
        <p className="mt-2">Consignar a Bancolombia dentro de 5 días.</p>
        <div className="mt-2 grid grid-cols-3 gap-1">
          {['Recibo luz', 'Contador luz', 'Recibo agua'].map((t) => <Foto key={t} className="h-12" etiqueta={t} />)}
        </div>
      </Papel>
      <div className="px-3"><span className="btn-ambar w-full text-sm"><Printer size={16} /> Imprimir / PDF</span></div>
    </>
  );
}

// ===========================================================================
// Opción B · Paso a paso (como el checklist de limpieza)
// ===========================================================================
function B_Captura() {
  const pasos = [
    ['Recibo de luz', true],
    ['Contador de luz 23016595', false],
    ['Recibo de agua', true],
    ['Contador de agua (AWA)', true],
    ['Recibo de gas', false],
  ] as const;
  return (
    <>
      <div className="px-4 pt-5">
        <p className="text-[11px] uppercase tracking-[0.18em] text-gris">Diciembre · paso 2 de 5</p>
        <div className="mt-2 flex gap-1">
          {pasos.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < 1 || i === 2 || i === 3 ? 'bg-verde' : i === 1 ? 'bg-ambar' : 'bg-white/10'}`} />)}
        </div>
      </div>
      <div className="flex flex-col gap-3 p-4">
        <h3 className="font-display text-2xl font-semibold leading-tight">Contador de luz<br /><span className="text-ambar">N.º 23016595</span></h3>
        <p className="rounded-xl border border-ambar/40 bg-ambar/10 p-2.5 text-[12px] text-ambar-claro">
          La pantalla va rotando: espera a que salga el total en kWh y toma la foto.
        </p>
        <div className="flex min-h-[120px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-ambar/50 bg-ambar/5 text-ambar">
          <Camera size={32} />
          <span className="font-semibold">Tomar foto</span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-white/[0.04] p-2">
            <p className="text-[10px] text-gris">El mes pasado</p>
            <p className="font-display text-xl font-semibold">8.450</p>
          </div>
          <div className="rounded-xl border border-ambar p-2">
            <p className="text-[10px] text-gris">Hoy</p>
            <p className="font-display text-xl font-semibold">9.112</p>
          </div>
        </div>
        <p className="rounded-xl bg-verde/15 p-2 text-center text-sm">Consumo: <b>662 kWh</b></p>
        <span className="btn-ambar text-lg">Siguiente →</span>
        <ol className="mt-1 flex flex-col gap-1 text-[12px]">
          {pasos.map(([t, ok], i) => (
            <li key={t} className={`flex items-center gap-2 ${i === 1 ? 'text-crema' : ok ? 'text-[#7fd1ae]' : 'text-gris'}`}>
              {ok ? <CheckCircle2 size={14} /> : <Circle size={14} />} {t}
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}

function B_Cruce() {
  return (
    <>
      <Barra titulo="Mes a mes · Local 3" atras />
      <div className="p-4">
        <div className="mb-3 rounded-2xl bg-ambar p-3 text-[#1a1206]">
          <p className="text-[11px] font-semibold uppercase">Debe hoy</p>
          <p className="font-display text-3xl font-bold">{fmtCOP(saldoFinal)}</p>
          <p className="text-[11px]">Vence el 11 de diciembre (5 días)</p>
        </div>
        <ol className="relative flex flex-col gap-4 border-l border-white/15 pl-4">
          {[...conSaldo].reverse().map((m) => (
            <li key={m.p} className="relative">
              <span className={`absolute -left-[22px] top-1 h-3 w-3 rounded-full ${m.saldo <= 0 ? 'bg-verde' : 'bg-ambar'}`} />
              <p className="font-semibold capitalize">{nombreMes(m.p)}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {m.cs.map((c) => {
                  const Icono = ICONO[c.cuenta.servicio];
                  return (
                    <span key={c.cuenta.id} className={`chip gap-1 px-2 py-0.5 text-[11px] ${c.completo ? 'text-crema' : 'border-dashed'}`}>
                      <Icono size={11} /> {c.completo ? fmtCOP(parte(c)) : 'falta'}
                    </span>
                  );
                })}
              </div>
              {m.pagos.map((pg, i) => (
                <p key={i} className="mt-1 flex items-center gap-1 text-[11px] text-[#7fd1ae]">
                  <Check size={12} /> {pg.concepto}: {fmtCOP(pg.abono)}
                </p>
              ))}
              <p className="mt-1 text-[12px]">
                Saldo: <b className={m.saldo > 0 ? 'text-ambar' : 'text-[#7fd1ae]'}>{m.saldo > 0 ? fmtCOP(m.saldo) : `${fmtCOP(-m.saldo)} a favor`}</b>
              </p>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}

function B_Cobro() {
  const luz = calc[0];
  const agua = calc[1];
  return (
    <>
      <Barra titulo="Enviar cobro" atras />
      <div className="flex flex-col gap-3 p-4">
        <div className="rounded-2xl rounded-tl-sm bg-[#1f3b2d] p-3 text-[13px] leading-relaxed">
          Hola 👋 Les comparto la cuenta de servicios de <b>diciembre</b> del Local 3:
          <br />⚡ Luz: {fmtN(luz.partes[A].consumo)} kWh × {precio(luz)} + 50 % aseo = <b>{fmtCOP(parte(luz))}</b>
          <br />💧 Agua: {fmtN(agua.partes[A].consumo)} m³ × {precio(agua)} = <b>{fmtCOP(parte(agua))}</b>
          <br />🔥 Gas: llega más adelante
          <br />Saldo anterior: {fmtSaldo(conSaldo[1].saldo)}
          <br /><b>Total: {fmtCOP(saldoFinal)}</b> a Bancolombia, dentro de 5 días. Adjunto la cuenta de cobro con las fotos de recibos y contadores.
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-white/[0.05] p-2 text-[12px]">
          <FileText size={18} className="text-ambar" /> cuenta-cobro-202612-local3.pdf
        </div>
        <span className="btn-ambar"><MessageCircle size={16} /> Enviar por WhatsApp</span>
        <span className="btn-glass text-sm"><Printer size={16} /> Ver / imprimir PDF</span>
      </div>
    </>
  );
}

// ===========================================================================
// Opción C · Tablero de soportes y libro de cuenta
// ===========================================================================
function C_Captura() {
  const tiles = [
    ['Recibo luz', '$1.212.300', true],
    ['Contador luz', '9.112 kWh', true],
    ['Recibo agua', '$402.600', true],
    ['Contador agua', '15,030 m³', true],
    ['Recibo gas', null, false],
  ] as const;
  return (
    <>
      <Barra titulo="Diciembre 2026 · soportes" />
      <div className="p-4">
        <p className="mb-3 text-[12px] text-gris">Toca cada cuadro para tomar la foto y escribir el número. 4 de 5 listos.</p>
        <div className="grid grid-cols-2 gap-2">
          {tiles.map(([t, v, ok]) =>
            ok ? (
              <div key={t} className="overflow-hidden rounded-2xl border border-verde/40 bg-white/[0.03]">
                <Foto className="h-24 rounded-none" />
                <div className="p-2">
                  <p className="flex items-center gap-1 text-[11px] text-[#7fd1ae]"><CheckCircle2 size={12} /> {t}</p>
                  <p className="font-display text-base font-semibold">{v}</p>
                </div>
              </div>
            ) : (
              <div key={t} className="flex h-[150px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-ambar/50 bg-ambar/5 text-ambar">
                <Camera size={26} />
                <span className="text-sm font-semibold">{t}</span>
              </div>
            )
          )}
        </div>
        <div className="mt-3 flex items-center justify-between rounded-xl bg-white/[0.04] p-3 text-sm">
          <span className="text-gris">Calculado sin gas</span>
          <b className="font-display text-lg">{fmtCOP(totalMes)}</b>
        </div>
      </div>
    </>
  );
}

function C_Cruce() {
  const max = Math.max(...porMes.map((m) => m.cobrado));
  const colores: Record<Servicio, string> = { ENERGIA: 'bg-ambar', AGUA: 'bg-sky-400', GAS: 'bg-rose-400' };
  return (
    <>
      <Barra titulo="Libro · Local 3" atras />
      <div className="p-4">
        <div className="flex h-24 items-end gap-3 border-b border-white/10 pb-1">
          {porMes.map((m) => (
            <div key={m.p} className="flex flex-1 flex-col items-center gap-1">
              <div className="flex w-8 flex-col-reverse overflow-hidden rounded-t" style={{ height: `${(m.cobrado / max) * 72}px` }}>
                {m.cs.filter((c) => c.completo).map((c) => (
                  <span key={c.cuenta.id} className={colores[c.cuenta.servicio]} style={{ height: `${(parte(c) / m.cobrado) * 100}%` }} />
                ))}
              </div>
              <span className="text-[10px] capitalize text-gris">{nombreMes(m.p).slice(0, 3)}</span>
            </div>
          ))}
        </div>
        <table className="mt-3 w-full text-[11px] tabular-nums">
          <thead className="text-left text-gris">
            <tr><th className="py-1">Fecha</th><th>Concepto</th><th className="text-right">Debe</th><th className="text-right">Saldo</th></tr>
          </thead>
          <tbody>
            {(() => {
              let s = 0;
              return saldo.movimientos.filter((m) => m.completo).map((m, i) => {
                s += m.cargo - m.abono;
                return (
                  <tr key={i} className="border-t border-white/[0.06]">
                    <td className="py-1.5 pr-1 capitalize text-gris">{nombreMes(m.periodo).slice(0, 3)}</td>
                    <td className="pr-1">
                      {m.abono ? <span className="text-[#7fd1ae]">{m.concepto.replace('Pagó la factura directo a la empresa', 'Pagó Enel directo')}</span> : m.concepto.split(' ')[0]}{' '}
                      <Paperclip size={10} className="inline text-gris" />
                    </td>
                    <td className="text-right">{m.cargo ? fmtCOP(m.cargo) : `−${fmtCOP(m.abono)}`}</td>
                    <td className="text-right font-semibold">{fmtSaldo(s)}</td>
                  </tr>
                );
              });
            })()}
          </tbody>
        </table>
      </div>
    </>
  );
}

function C_Cobro() {
  return (
    <>
      <Barra titulo="Cuenta de cobro" atras />
      <Papel>
        <div className="flex justify-between border-b-2 border-black pb-1">
          <div>
            <p className="text-sm font-bold">CUENTA DE COBRO 202612-3</p>
            <p>Mi Dulce Jesús Mío S.A.S. · Local 3 · Contrato N.75, cl. 9</p>
          </div>
        </div>
        <table className="mt-2 w-full tabular-nums">
          <thead className="text-left text-[9px] uppercase text-neutral-500">
            <tr><th>Servicio</th><th className="text-right">Ant.</th><th className="text-right">Act.</th><th className="text-right">Cons.</th><th className="text-right">Valor</th></tr>
          </thead>
          <tbody>
            {calc.map((c) => {
              const l = c.lineas[0];
              return (
                <tr key={c.cuenta.id} className="border-t border-black/10">
                  <td className="py-1">{CORTO[c.cuenta.servicio]}{c.cuenta.servicio === 'AGUA' ? '*' : ''}</td>
                  <td className="text-right">{l?.anterior != null ? fmtN(l.anterior) : '—'}</td>
                  <td className="text-right">{l?.actual != null ? fmtN(l.actual) : '—'}</td>
                  <td className="text-right">{c.completo ? fmtN(c.partes[A].consumo) : '—'}</td>
                  <td className="text-right">{c.completo ? fmtCOP(c.partes[A].valorConsumo) : 'pend.'}</td>
                </tr>
              );
            })}
            <tr className="border-t border-black/10"><td colSpan={4} className="py-1">Aseo (50 % de {fmtCOP(96000)})</td><td className="text-right">{fmtCOP(48000)}</td></tr>
            <tr className="border-t border-black"><td colSpan={4} className="py-1 font-semibold">Diciembre</td><td className="text-right font-semibold">{fmtCOP(totalMes)}</td></tr>
            <tr><td colSpan={4}>Saldo anterior</td><td className="text-right">{fmtSaldo(conSaldo[1].saldo)}</td></tr>
            <tr className="text-[12px] font-bold"><td colSpan={4} className="py-1">TOTAL</td><td className="text-right">{fmtCOP(saldoFinal)}</td></tr>
          </tbody>
        </table>
        <p className="mt-1 text-[9px] text-neutral-600">
          * Agua: m³ de la factura − contador del propietario. Precios por unidad tomados de cada factura.
        </p>
        <p className="mt-2 font-semibold">Anexo: 4 fotos con fecha, hora y huella</p>
        <div className="mt-1 grid grid-cols-4 gap-1">
          {[1, 2, 3, 4].map((i) => <Foto key={i} className="h-10" />)}
        </div>
      </Papel>
      <div className="px-3"><span className="btn-ambar w-full text-sm"><Printer size={16} /> Imprimir / PDF</span></div>
    </>
  );
}

function Est({ ok, t }: { ok: boolean; t: string }) {
  return (
    <span className={`flex items-center gap-1 ${ok ? 'text-[#7fd1ae]' : 'text-gris'}`}>
      {ok ? <CheckCircle2 size={12} /> : <Circle size={12} />} {t}
    </span>
  );
}

// ===========================================================================
const OPCIONES = [
  {
    id: 'A',
    nombre: 'Tarjetas',
    idea: 'Una tarjeta por servicio con su estado. El saldo va mes por mes en tarjetas. Cuenta de cobro clásica. Es lo que ya está construido.',
    pantallas: [A_Captura, A_Cruce, A_Cobro],
  },
  {
    id: 'B',
    nombre: 'Paso a paso',
    idea: 'Como el checklist de limpieza: quien toma las lecturas sigue 5 pasos, uno por pantalla, sin pensar. El saldo es una línea de tiempo. El cobro sale listo para mandar por WhatsApp con el PDF.',
    pantallas: [B_Captura, B_Cruce, B_Cobro],
  },
  {
    id: 'C',
    nombre: 'Tablero de soportes',
    idea: 'Quien captura ve el mes como 5 cuadros de foto (recibos y contadores) que se van llenando. El saldo es un libro de cuenta tipo extracto, con gráfica. Cuenta de cobro en tabla compacta.',
    pantallas: [C_Captura, C_Cruce, C_Cobro],
  },
];
const TITULOS = ['Captura en el celular', 'Cruce mes a mes', 'Cuenta de cobro'];

function Opciones() {
  const sel = useSearchParams().get('op');
  const lista = OPCIONES.filter((o) => !sel || o.id === sel);
  return (
    <main className="min-h-[100dvh] bg-[#08090c] px-6 py-8 text-crema">
      <h1 className="font-display text-3xl font-semibold">Servicios Local 3 · opciones de diseño</h1>
      <p className="mt-1 text-sm text-gris">
        Datos de ejemplo (octubre a diciembre de 2026) con las cuentas, contadores y reglas reales de la cláusula novena. Los valores salen del cálculo real.
      </p>
      {lista.map((o) => (
        <section key={o.id} className="mt-8">
          <h2 className="font-display text-2xl font-semibold">
            <span className="text-ambar">Opción {o.id}</span> · {o.nombre}
          </h2>
          <p className="mt-1 max-w-3xl text-sm text-gris">{o.idea}</p>
          <div className="mt-4 flex gap-6 overflow-x-auto pb-4">
            {o.pantallas.map((P, i) => (
              <Telefono key={i} titulo={TITULOS[i]}>
                <P />
              </Telefono>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}

export default function OpcionesPage() {
  return (
    <Suspense>
      <Opciones />
    </Suspense>
  );
}
