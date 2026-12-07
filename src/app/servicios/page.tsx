'use client';

import { Camera, CheckCircle2, ChevronLeft, ChevronRight, Circle, LogOut, PartyPopper } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api, useSesion, type Respuesta } from '@/components/servicios/cliente';
import Evidencia from '@/components/servicios/Evidencia';
import { FormFactura, FormLectura } from '@/components/servicios/Formularios';
import PinGate from '@/components/servicios/PinGate';
import CapturaContador from '@/components/servicios/CapturaContador';
import {
  calcularMes,
  facturaVigente,
  fmtCOP,
  fmtN,
  lecturaVigente,
  moverPeriodo,
  nombreMes,
  periodoDe,
} from '@/lib/servicios/calculo';
import type { Cuenta, Datos, Factura, Lectura, Servicio, Submedidor } from '@/lib/servicios/tipos';

const CORTO: Record<Servicio, string> = { ENERGIA: 'luz', AGUA: 'agua', GAS: 'gas' };

/** Un soporte del mes: el recibo de una cuenta o la lectura de un submedidor. */
type Paso =
  | { tipo: 'factura'; clave: string; cuenta: Cuenta; titulo: string; hecho: Factura | null }
  | { tipo: 'lectura'; clave: string; cuenta: Cuenta; sub: Submedidor; titulo: string; hecho: Lectura | null };

function pasosDelMes(datos: Datos, periodo: string): Paso[] {
  const pasos: Paso[] = [];
  for (const c of [...datos.cuentas].sort((a, b) => a.orden - b.orden)) {
    pasos.push({ tipo: 'factura', clave: `f-${c.id}`, cuenta: c, titulo: `Recibo de ${CORTO[c.servicio]}`, hecho: facturaVigente(datos, c.id, periodo) });
    for (const s of datos.submedidores.filter((m) => m.cuenta_id === c.id).sort((a, b) => a.orden - b.orden)) {
      pasos.push({
        tipo: 'lectura',
        clave: `l-${s.id}`,
        cuenta: c,
        sub: s,
        titulo: `Contador de ${CORTO[c.servicio]}${s.serial ? ` ${s.serial}` : s.arrendatario_id ? '' : ' (propietario)'}`,
        hecho: lecturaVigente(datos, s.id, periodo),
      });
    }
  }
  return pasos;
}

type Pantalla = { tipo: 'tablero' } | { tipo: 'paso'; clave: string; corregir: boolean } | { tipo: 'fin' };

/**
 * Captura mensual de servicios desde el celular. El mes se ve como un tablero de
 * soportes (recibos y contadores) y se llena paso a paso: foto, número, siguiente.
 */
export default function CapturaServicios() {
  const { pin, setPin, nombre, setNombre, listo } = useSesion();
  const [res, setRes] = useState<Respuesta | null>(null);
  const [periodo, setPeriodo] = useState(() => periodoDe(new Date()));
  const [pantalla, setPantalla] = useState<Pantalla>({ tipo: 'tablero' });
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [conPin, setConPin] = useState(false);

  const cargar = useCallback(
    async (p = pin, n = nombre): Promise<Respuesta | null> => {
      if (!p) return null;
      setCargando(true);
      setError('');
      try {
        const r = await api<Respuesta>(p, n, `/api/servicios/datos?periodo=${periodo}`);
        setRes(r);
        return r;
      } catch (e) {
        const err = e as Error & { status?: number };
        if (err.status === 401) setPin(null);
        setError(err.message);
        return null;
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

  // Sin PIN: cualquiera sube la foto de un contador (arrendataria, propietario).
  if (!pin && !conPin) return <CapturaContador onEntrarConPin={() => setConPin(true)} />;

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

  const { datos, fotos } = res;
  const pasos = pasosDelMes(datos, periodo);
  const hechos = pasos.filter((p) => p.hecho).length;
  const siguiente = pasos.find((p) => !p.hecho);

  // Al guardar, pasa solo al siguiente soporte pendiente.
  const guardado = async (msg: string) => {
    const r = await cargar();
    setAviso(msg);
    setTimeout(() => setAviso(''), 3000);
    const prox = r ? pasosDelMes(r.datos, periodo).find((p) => !p.hecho) : null;
    setPantalla(prox ? { tipo: 'paso', clave: prox.clave, corregir: false } : { tipo: 'fin' });
  };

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

  const calc = calcularMes(datos, periodo);
  const totalLocal = calc.reduce((s, c) => s + Object.values(c.partes).reduce((a, p) => a + (c.completo ? p.total : 0), 0), 0);
  const pendientes = calc.filter((c) => !c.completo && Object.keys(c.partes).length);

  // ------------------------------------------------------------------ paso
  const i = pantalla.tipo === 'paso' ? pasos.findIndex((p) => p.clave === pantalla.clave) : -1;
  if (pantalla.tipo === 'paso' && i >= 0) {
    const paso = pasos[i];
    const corrige = pantalla.corregir ? paso.hecho : null;
    return contenedor(
      <>
        <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-noche/90 px-4 pb-3 pt-3 backdrop-blur">
          <div className="flex items-center gap-2">
            <button className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.06]" onClick={() => setPantalla({ tipo: 'tablero' })} aria-label="Volver al tablero">
              <ChevronLeft />
            </button>
            <p className="flex-1 text-xs uppercase tracking-[0.18em] text-gris">
              <span className="capitalize">{nombreMes(periodo)}</span> · paso {i + 1} de {pasos.length}
            </p>
          </div>
          <div className="mt-3 flex gap-1" aria-hidden>
            {pasos.map((p, j) => (
              <span key={p.clave} className={`h-1.5 flex-1 rounded-full ${j === i ? 'bg-ambar' : p.hecho ? 'bg-verde' : 'bg-white/10'}`} />
            ))}
          </div>
        </header>
        <div className="mx-auto flex max-w-lg flex-col gap-4 px-4 py-5">
          <div>
            <h1 className="font-display text-3xl font-semibold leading-tight">
              {corrige ? 'Corregir ' : ''}
              {paso.titulo}
            </h1>
            <p className="mt-1 text-sm text-gris">
              {paso.cuenta.proveedor} · cuenta {paso.cuenta.numero_cuenta}
              {paso.tipo === 'factura' && paso.cuenta.medidor_proveedor ? ` · medidor ${paso.cuenta.medidor_proveedor}` : ''}
            </p>
          </div>
          {paso.hecho && !corrige ? (
            <div className="flex flex-col gap-3">
              <p className="rounded-xl bg-verde/15 p-3 text-sm">Este soporte ya está registrado.</p>
              <button className="btn-glass" onClick={() => setPantalla({ tipo: 'paso', clave: paso.clave, corregir: true })}>
                Corregir
              </button>
            </div>
          ) : paso.tipo === 'factura' ? (
            <FormFactura
              key={`${paso.clave}-${pantalla.corregir}`}
              pin={pin}
              nombre={nombre}
              cuenta={paso.cuenta}
              periodo={periodo}
              corrige={corrige as Factura | null}
              onListo={() => guardado(corrige ? 'Corrección guardada ✓' : 'Recibo guardado ✓')}
              onCancelar={() => setPantalla({ tipo: 'tablero' })}
            />
          ) : (
            <FormLectura
              key={`${paso.clave}-${pantalla.corregir}`}
              pin={pin}
              nombre={nombre}
              datos={datos}
              cuenta={paso.cuenta}
              sub={paso.sub}
              periodo={periodo}
              corrige={corrige as Lectura | null}
              onListo={() => guardado(corrige ? 'Corrección guardada ✓' : 'Lectura guardada ✓')}
              onCancelar={() => setPantalla({ tipo: 'tablero' })}
            />
          )}
          <ol className="mt-2 flex flex-col gap-1.5 text-sm">
            {pasos.map((p, j) => (
              <li key={p.clave}>
                <button
                  className={`flex items-center gap-2 ${j === i ? 'text-crema' : p.hecho ? 'text-[#7fd1ae]' : 'text-gris'}`}
                  onClick={() => setPantalla({ tipo: 'paso', clave: p.clave, corregir: false })}
                >
                  {p.hecho ? <CheckCircle2 size={16} /> : <Circle size={16} />} {p.titulo}
                </button>
              </li>
            ))}
          </ol>
        </div>
      </>
    );
  }

  // ------------------------------------------------------------------ fin
  if (pantalla.tipo === 'fin') {
    return contenedor(
      <div className="mx-auto flex max-w-sm flex-col items-center gap-4 px-6 py-16 text-center">
        <PartyPopper size={56} className="text-ambar" aria-hidden />
        <h1 className="font-display text-3xl font-semibold">¡Mes completo!</h1>
        <p className="text-gris">
          Quedaron guardados los {pasos.length} soportes de <span className="capitalize">{nombreMes(periodo)}</span> con sus fotos.
        </p>
        <div className="glass w-full p-4">
          <p className="text-sm text-gris">Le corresponde al Local 3</p>
          <p className="font-display text-3xl font-semibold">{fmtCOP(totalLocal)}</p>
        </div>
        <button className="btn-ambar w-full" onClick={() => setPantalla({ tipo: 'tablero' })}>
          Ver el tablero
        </button>
      </div>
    );
  }

  // ------------------------------------------------------------------ tablero
  return contenedor(
    <>
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-white/[0.06] bg-noche/90 px-4 py-3 backdrop-blur">
        <h1 className="flex-1 font-display text-lg font-semibold">Servicios · Local 3</h1>
        <button className="flex h-11 items-center gap-1 rounded-xl px-3 text-xs text-gris" onClick={() => { setPin(null); setRes(null); setConPin(false); }}>
          <LogOut size={16} /> Salir
        </button>
      </header>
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

        <div>
          <div className="flex items-baseline justify-between">
            <p className="text-sm text-gris">Soportes del mes</p>
            <p className="text-sm font-semibold">{hechos} de {pasos.length}</p>
          </div>
          <div className="mt-2 flex gap-1" aria-hidden>
            {pasos.map((p) => <span key={p.clave} className={`h-1.5 flex-1 rounded-full ${p.hecho ? 'bg-verde' : 'bg-white/10'}`} />)}
          </div>
        </div>

        {siguiente ? (
          <button className="btn-ambar text-lg" onClick={() => setPantalla({ tipo: 'paso', clave: siguiente.clave, corregir: false })}>
            {hechos ? 'Seguir' : 'Empezar'}: {siguiente.titulo} →
          </button>
        ) : (
          <p className="rounded-xl bg-verde/15 p-3 text-center text-sm">Mes completo ✓ Toca un cuadro para revisar o corregir.</p>
        )}
        {cargando && <p className="text-sm text-gris">Cargando…</p>}

        <div className="grid grid-cols-2 gap-3">
          {pasos.map((p) => {
            const abrir = () => setPantalla({ tipo: 'paso', clave: p.clave, corregir: false });
            if (!p.hecho) {
              return (
                <button
                  key={p.clave}
                  onClick={abrir}
                  className="flex min-h-[170px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ambar/50 bg-ambar/5 p-3 text-center text-ambar active:scale-[0.99]"
                >
                  <Camera size={28} />
                  <span className="font-semibold leading-tight">{p.titulo}</span>
                </button>
              );
            }
            const valor =
              p.tipo === 'factura'
                ? fmtCOP(p.hecho.valor_total)
                : `${fmtN((p.hecho as Lectura).lectura_actual)} ${p.cuenta.unidad}`;
            return (
              <div key={p.clave} className="flex flex-col overflow-hidden rounded-2xl border border-verde/40 bg-white/[0.03]">
                <Evidencia url={fotos[p.hecho.foto_path]} ruta={p.hecho.foto_path} titulo={p.titulo} tamano="h-24 w-full rounded-none" />
                <button onClick={abrir} className="flex flex-1 flex-col items-start p-2.5 text-left">
                  <span className="flex items-center gap-1 text-xs text-[#7fd1ae]">
                    <CheckCircle2 size={13} /> {p.titulo}
                  </span>
                  <span className="font-display text-lg font-semibold tabular-nums">{valor}</span>
                </button>
              </div>
            );
          })}
        </div>

        <div className="glass flex flex-col gap-1 p-4">
          <p className="text-sm text-gris">Le corresponde al Local 3 este mes</p>
          <p className="font-display text-3xl font-semibold tabular-nums">{fmtCOP(totalLocal)}</p>
          {pendientes.length > 0 && (
            <p className="text-xs text-ambar-claro">Sin contar: {pendientes.map((c) => CORTO[c.cuenta.servicio]).join(', ')} (faltan soportes)</p>
          )}
        </div>
      </div>
    </>
  );
}
