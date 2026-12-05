'use client';

import { CheckCircle2, ChevronLeft, ChevronRight, Circle, Droplets, Flame, LogOut, Zap } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api, useSesion, type Respuesta } from '@/components/servicios/cliente';
import { FormFactura, FormLectura } from '@/components/servicios/Formularios';
import Evidencia from '@/components/servicios/Evidencia';
import PinGate from '@/components/servicios/PinGate';
import {
  calcularCuenta,
  facturaVigente,
  fmtCOP,
  fmtN,
  lecturaVigente,
  moverPeriodo,
  nombreMes,
  periodoDe,
} from '@/lib/servicios/calculo';
import type { Cuenta, Servicio } from '@/lib/servicios/tipos';
import { NOMBRE_SERVICIO } from '@/lib/servicios/tipos';

const ICONO: Record<Servicio, typeof Zap> = { ENERGIA: Zap, AGUA: Droplets, GAS: Flame };

type Pantalla =
  | { tipo: 'inicio' }
  | { tipo: 'cuenta'; cuentaId: string }
  | { tipo: 'factura'; cuentaId: string; corregir: boolean }
  | { tipo: 'lectura'; cuentaId: string; subId: string; corregir: boolean };

/**
 * Captura mensual de servicios públicos (Álvaro, desde el celular).
 * Por cada cuenta: foto y datos de la factura, y foto y lectura de cada submedidor.
 */
export default function CapturaServicios() {
  const { pin, setPin, nombre, setNombre, listo } = useSesion();
  const [res, setRes] = useState<Respuesta | null>(null);
  const [periodo, setPeriodo] = useState(() => periodoDe(new Date()));
  const [pantalla, setPantalla] = useState<Pantalla>({ tipo: 'inicio' });
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(
    async (p = pin, n = nombre) => {
      if (!p) return;
      setCargando(true);
      setError('');
      try {
        setRes(await api<Respuesta>(p, n, `/api/servicios/datos?periodo=${periodo}`));
      } catch (e) {
        const err = e as Error & { status?: number };
        if (err.status === 401) setPin(null);
        setError(err.message);
      } finally {
        setCargando(false);
      }
    },
    [pin, nombre, periodo, setPin]
  );

  useEffect(() => {
    if (listo && pin) cargar();
  }, [listo, pin, periodo]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pantalla]);

  if (!listo) return <div className="min-h-[100dvh] bg-noche" />;

  if (!pin || !res) {
    return (
      <main className="min-h-[100dvh] bg-noche text-crema">
        <PinGate
          titulo="Servicios públicos"
          pedirNombre
          nombreInicial={nombre}
          error={error}
          cargando={cargando}
          onEntrar={(p, n) => {
            setNombre(n);
            setPin(p);
            cargar(p, n);
          }}
        />
      </main>
    );
  }

  const { datos } = res;
  const cuentas = [...datos.cuentas].sort((a, b) => a.orden - b.orden);
  const cuentaDe = (id: string) => cuentas.find((c) => c.id === id)!;
  const subsDe = (c: Cuenta) => datos.submedidores.filter((s) => s.cuenta_id === c.id).sort((a, b) => a.orden - b.orden);

  const listo_ = async (msg: string, volverA: Pantalla) => {
    await cargar();
    setAviso(msg);
    setPantalla(volverA);
    setTimeout(() => setAviso(''), 4000);
  };

  const Encabezado = ({ titulo, volver }: { titulo: string; volver?: Pantalla }) => (
    <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-white/[0.06] bg-noche/90 px-3 py-3 backdrop-blur">
      {volver ? (
        <button className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.06]" onClick={() => setPantalla(volver)} aria-label="Volver">
          <ChevronLeft />
        </button>
      ) : null}
      <h1 className="flex-1 truncate font-display text-lg font-semibold">{titulo}</h1>
      {!volver && (
        <button className="flex h-11 items-center gap-1 rounded-xl px-3 text-xs text-gris" onClick={() => { setPin(null); setRes(null); }}>
          <LogOut size={16} /> Salir
        </button>
      )}
    </header>
  );

  const contenedor = (hijos: React.ReactNode) => (
    <main className="min-h-[100dvh] bg-noche pb-16 text-crema">
      {res.modo === 'local' && (
        <p className="bg-ambar/20 px-4 py-1.5 text-center text-xs text-ambar-claro">Modo local de prueba: los datos no van a Supabase.</p>
      )}
      {hijos}
      {aviso && (
        <div className="fixed inset-x-4 bottom-6 z-50 rounded-2xl bg-verde px-4 py-3 text-center font-semibold shadow-lg" role="status">
          {aviso}
        </div>
      )}
    </main>
  );

  // ------------------------------------------------------------------ inicio
  if (pantalla.tipo === 'inicio') {
    return contenedor(
      <>
        <Encabezado titulo="Servicios · Local 3" />
        <div className="mx-auto flex max-w-lg flex-col gap-4 px-4 py-5">
          <div className="glass flex items-center justify-between p-2">
            <button className="flex h-12 w-12 items-center justify-center rounded-xl active:bg-white/10" onClick={() => setPeriodo(moverPeriodo(periodo, -1))} aria-label="Mes anterior">
              <ChevronLeft />
            </button>
            <div className="text-center">
              <p className="text-xs uppercase tracking-[0.18em] text-gris">Mes de cobro</p>
              <p className="font-display text-xl font-semibold capitalize">{nombreMes(periodo)}</p>
            </div>
            <button className="flex h-12 w-12 items-center justify-center rounded-xl active:bg-white/10" onClick={() => setPeriodo(moverPeriodo(periodo, 1))} aria-label="Mes siguiente">
              <ChevronRight />
            </button>
          </div>
          <p className="text-sm text-gris">
            Cuando llegue cada factura: tómale foto y, el mismo día, toma foto a cada submedidor y copia la lectura.
          </p>
          {cargando && <p className="text-sm text-gris">Cargando…</p>}
          {cuentas.map((c) => {
            const Icono = ICONO[c.servicio];
            const f = facturaVigente(datos, c.id, periodo);
            const subs = subsDe(c);
            const hechas = subs.filter((s) => lecturaVigente(datos, s.id, periodo)).length;
            const todo = !!f && hechas === subs.length;
            return (
              <button
                key={c.id}
                onClick={() => setPantalla({ tipo: 'cuenta', cuentaId: c.id })}
                className={`glass flex items-center gap-4 p-4 text-left active:scale-[0.99] ${todo ? 'border-verde/50' : ''}`}
              >
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${todo ? 'bg-verde/25 text-crema' : 'bg-ambar/15 text-ambar'}`}>
                  <Icono />
                </span>
                <span className="flex-1">
                  <span className="block font-semibold">
                    {NOMBRE_SERVICIO[c.servicio]} · {c.proveedor}
                  </span>
                  <span className="block text-xs text-gris">Cuenta {c.numero_cuenta}</span>
                  <span className="mt-1 flex gap-3 text-xs">
                    <Estado ok={!!f} texto="Factura" />
                    {subs.length > 0 && <Estado ok={hechas === subs.length} texto={`Lecturas ${hechas}/${subs.length}`} />}
                  </span>
                </span>
                <ChevronRight className="text-gris" />
              </button>
            );
          })}
        </div>
      </>
    );
  }

  const cuenta = cuentaDe(pantalla.cuentaId);
  const factura = facturaVigente(datos, cuenta.id, periodo);
  const volverCuenta: Pantalla = { tipo: 'cuenta', cuentaId: cuenta.id };

  // ------------------------------------------------------------------ factura
  if (pantalla.tipo === 'factura') {
    return contenedor(
      <>
        <Encabezado titulo={`${pantalla.corregir ? 'Corregir' : 'Factura'} ${cuenta.proveedor}`} volver={volverCuenta} />
        <div className="mx-auto max-w-lg px-4 py-5">
          <p className="mb-4 text-sm capitalize text-gris">{nombreMes(periodo)}</p>
          <FormFactura
            pin={pin}
            nombre={nombre}
            cuenta={cuenta}
            periodo={periodo}
            corrige={pantalla.corregir ? factura : null}
            onListo={() => listo_('Factura guardada ✓', volverCuenta)}
            onCancelar={() => setPantalla(volverCuenta)}
          />
        </div>
      </>
    );
  }

  // ------------------------------------------------------------------ lectura
  if (pantalla.tipo === 'lectura') {
    const sub = datos.submedidores.find((s) => s.id === pantalla.subId)!;
    return contenedor(
      <>
        <Encabezado titulo={pantalla.corregir ? `Corregir lectura` : sub.nombre} volver={volverCuenta} />
        <div className="mx-auto max-w-lg px-4 py-5">
          <p className="mb-4 text-sm text-gris">
            <span className="capitalize">{nombreMes(periodo)}</span> · {cuenta.proveedor} {cuenta.numero_cuenta}
            {sub.serial ? ` · serial ${sub.serial}` : ''}
          </p>
          <FormLectura
            pin={pin}
            nombre={nombre}
            datos={datos}
            cuenta={cuenta}
            sub={sub}
            periodo={periodo}
            corrige={pantalla.corregir ? lecturaVigente(datos, sub.id, periodo) : null}
            onListo={() => listo_('Lectura guardada ✓', volverCuenta)}
            onCancelar={() => setPantalla(volverCuenta)}
          />
        </div>
      </>
    );
  }

  // ------------------------------------------------------------------ cuenta
  const calc = calcularCuenta(datos, cuenta, periodo);
  const nombres = Object.fromEntries(datos.arrendatarios.map((a) => [a.id, a.nombre]));
  return contenedor(
    <>
      <Encabezado titulo={`${NOMBRE_SERVICIO[cuenta.servicio]} · ${cuenta.proveedor}`} volver={{ tipo: 'inicio' }} />
      <div className="mx-auto flex max-w-lg flex-col gap-5 px-4 py-5">
        <p className="text-sm text-gris">
          <span className="capitalize">{nombreMes(periodo)}</span> · cuenta {cuenta.numero_cuenta}
          {cuenta.medidor_proveedor ? ` · medidor ${cuenta.medidor_proveedor}` : ''}
        </p>

        <section className="flex flex-col gap-3">
          <h2 className="text-xs uppercase tracking-[0.18em] text-gris">1. Factura</h2>
          {factura ? (
            <div className="glass flex flex-col gap-3 p-4">
              <div className="flex gap-3">
                <Evidencia url={res.fotos[factura.foto_path]} ruta={factura.foto_path} titulo={`Factura ${cuenta.proveedor}`} />
                <div className="flex-1 text-sm">
                  <p className="text-lg font-semibold">{fmtCOP(factura.valor_total)}</p>
                  <p className="text-gris">
                    {fmtN(factura.consumo_total)} {cuenta.unidad}
                    {factura.fecha_vencimiento ? ` · vence ${factura.fecha_vencimiento}` : ''}
                  </p>
                  <p className="mt-1 text-xs text-gris">Registrada por {factura.registrado_por.replace(/^\w+: /, '')}</p>
                </div>
              </div>
              <button className="btn-glass min-h-[44px] text-sm" onClick={() => setPantalla({ tipo: 'factura', cuentaId: cuenta.id, corregir: true })}>
                Corregir factura
              </button>
            </div>
          ) : (
            <button className="btn-ambar text-lg" onClick={() => setPantalla({ tipo: 'factura', cuentaId: cuenta.id, corregir: false })}>
              Registrar factura
            </button>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-xs uppercase tracking-[0.18em] text-gris">2. Submedidores</h2>
          {subsDe(cuenta).length === 0 && <p className="text-sm text-gris">Esta cuenta no tiene submedidor: solo la factura.</p>}
          {subsDe(cuenta).map((s) => {
            const l = lecturaVigente(datos, s.id, periodo);
            const linea = calc.lineas.find((x) => x.submedidor.id === s.id);
            return l ? (
              <div key={s.id} className="glass flex flex-col gap-3 p-4">
                <div className="flex gap-3">
                  <Evidencia url={res.fotos[l.foto_path]} ruta={l.foto_path} titulo={s.nombre} />
                  <div className="flex-1 text-sm">
                    <p className="font-semibold">{s.nombre}</p>
                    <p className="text-gris tabular-nums">
                      {fmtN(linea?.anterior ?? l.lectura_anterior)} → {fmtN(l.lectura_actual)}
                    </p>
                    <p className="font-semibold tabular-nums">
                      Consumo {fmtN(linea?.consumo ?? l.lectura_actual - l.lectura_anterior)} {cuenta.unidad}
                    </p>
                  </div>
                </div>
                <button className="btn-glass min-h-[44px] text-sm" onClick={() => setPantalla({ tipo: 'lectura', cuentaId: cuenta.id, subId: s.id, corregir: true })}>
                  Corregir lectura
                </button>
              </div>
            ) : (
              <button
                key={s.id}
                className="btn-ambar text-lg"
                onClick={() => setPantalla({ tipo: 'lectura', cuentaId: cuenta.id, subId: s.id, corregir: false })}
              >
                Leer {s.nombre}
              </button>
            );
          })}
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-xs uppercase tracking-[0.18em] text-gris">3. Resultado</h2>
          {calc.completo ? (
            <div className="glass flex flex-col gap-2 p-4 text-sm">
              {Object.entries(calc.partes).map(([id, p]) => (
                <p key={id} className="flex justify-between gap-3">
                  <span>{nombres[id] ?? id}</span>
                  <b className="tabular-nums">{fmtCOP(p.total)}</b>
                </p>
              ))}
              <p className="flex justify-between gap-3 text-gris">
                <span>Propietario (áreas comunes)</span>
                <span className="tabular-nums">{fmtCOP(calc.propietario)}</span>
              </p>
              {calc.avisos.map((a) => (
                <p key={a} className="text-xs text-ambar-claro">⚠ {a}</p>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gris">Falta: {calc.faltan.join(', ') || calc.avisos.join(' ')}</p>
          )}
        </section>
      </div>
    </>
  );
}

function Estado({ ok, texto }: { ok: boolean; texto: string }) {
  return (
    <span className={`flex items-center gap-1 ${ok ? 'text-[#7fd1ae]' : 'text-gris'}`}>
      {ok ? <CheckCircle2 size={14} /> : <Circle size={14} />} {texto}
    </span>
  );
}
