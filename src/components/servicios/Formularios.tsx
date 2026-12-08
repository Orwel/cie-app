'use client';

import { useState, type ReactNode } from 'react';
import { fmtN, lecturaAnterior, nombreMes } from '@/lib/servicios/calculo';
import type { Cuenta, Datos, Factura, Lectura, Submedidor } from '@/lib/servicios/tipos';
import { NOMBRE_SERVICIO } from '@/lib/servicios/tipos';
import { api } from './cliente';
import FotoInput, { type FotoLista } from './FotoInput';

export function Campo({ label, ayuda, children }: { label: string; ayuda?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-crema">{label}</span>
      {children}
      {ayuda && <span className="text-xs text-gris">{ayuda}</span>}
    </label>
  );
}

const s = (v: number | null | undefined) => (v === null || v === undefined ? '' : String(v));

function Motivo({ valor, onChange }: { valor: string; onChange: (v: string) => void }) {
  return (
    <Campo label="¿Por qué corriges?" ayuda="Queda guardado junto con el dato anterior.">
      <textarea className="input min-h-[80px] py-3" value={valor} onChange={(e) => onChange(e.target.value)} required />
    </Campo>
  );
}

function MensajeError({ texto }: { texto: string }) {
  return texto ? (
    <p className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200" role="alert">
      {texto}
    </p>
  ) : null;
}

// ---------------------------------------------------------------------------
export function FormFactura({
  pin,
  nombre,
  cuenta,
  periodo,
  corrige,
  onListo,
  onCancelar,
}: {
  pin: string;
  nombre: string;
  cuenta: Cuenta;
  periodo: string;
  corrige?: Factura | null;
  onListo: () => void;
  onCancelar?: () => void;
}) {
  const [f, setF] = useState({
    periodo_desde: corrige?.periodo_desde ?? '',
    periodo_hasta: corrige?.periodo_hasta ?? '',
    valor_total: s(corrige?.valor_total),
    consumo_total: s(corrige?.consumo_total),
    fecha_vencimiento: corrige?.fecha_vencimiento ?? '',
    valor_unitario: s(corrige?.valor_unitario),
    cargos_fijos: corrige?.cargos_fijos ? s(corrige.cargos_fijos) : '',
    aseo: corrige?.aseo ? s(corrige.aseo) : '',
    notas: corrige?.notas ?? '',
  });
  const [foto, setFoto] = useState<FotoLista | null>(null);
  const [motivo, setMotivo] = useState('');
  const [mas, setMas] = useState(!!(corrige && (corrige.valor_unitario || corrige.cargos_fijos || corrige.aseo)) || cuenta.servicio === 'ENERGIA');
  const [enviando, setEnviando] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!foto && !corrige) return setErr('Falta la foto de la factura.');
    setEnviando(true);
    try {
      const fd = new FormData();
      fd.set('cuenta_id', cuenta.id);
      fd.set('periodo', periodo);
      Object.entries(f).forEach(([k, v]) => fd.set(k, v));
      if (foto) {
        fd.set('foto', foto.archivo);
        fd.set('foto_tomada_en', foto.tomadaEn);
      }
      if (corrige) {
        fd.set('reemplaza_id', corrige.id);
        fd.set('motivo_correccion', motivo);
      }
      await api(pin, nombre, '/api/servicios/factura', { method: 'POST', body: fd });
      onListo();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Error');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4">
      <p className="rounded-xl bg-white/[0.04] p-3 text-sm text-gris">
        Revisa que la factura diga <b className="text-crema">cuenta {cuenta.numero_cuenta}</b> ({cuenta.proveedor}).
      </p>
      <FotoInput
        etiqueta={`Factura ${cuenta.proveedor} ${cuenta.numero_cuenta} · ${nombreMes(periodo)}`}
        texto="Foto de la factura"
        permitirPdf
        valor={foto}
        onChange={setFoto}
        existente={corrige?.foto_path}
      />
      <Campo label="Valor total a pagar ($)">
        <input className="input text-lg" inputMode="decimal" value={f.valor_total} onChange={set('valor_total')} placeholder="Ej: 245380" required />
      </Campo>
      <Campo label={`Consumo total (${cuenta.unidad})`} ayuda="El consumo del mes que dice la factura.">
        <input className="input text-lg" inputMode="decimal" value={f.consumo_total} onChange={set('consumo_total')} required />
      </Campo>
      <Campo label={`Precio por ${cuenta.unidad} que dice la factura ($)`} ayuda="Con este precio se cobra el consumo. Si la factura no lo trae, déjalo vacío y se calcula: total ÷ consumo.">
        <input className="input text-lg" inputMode="decimal" value={f.valor_unitario} onChange={set('valor_unitario')} placeholder="Ej: 1016,52" />
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo label="Periodo desde">
          <input className="input" type="date" value={f.periodo_desde} onChange={set('periodo_desde')} />
        </Campo>
        <Campo label="Periodo hasta">
          <input className="input" type="date" value={f.periodo_hasta} onChange={set('periodo_hasta')} />
        </Campo>
      </div>
      <Campo label="Fecha límite de pago">
        <input className="input" type="date" value={f.fecha_vencimiento} onChange={set('fecha_vencimiento')} />
      </Campo>

      <button type="button" className="text-left text-sm text-ambar" onClick={() => setMas(!mas)}>
        {mas ? '− Ocultar detalles' : '+ Más detalles (aseo, cargos fijos)'}
      </button>
      {mas && (
        <div className="flex flex-col gap-4 rounded-2xl border border-white/10 p-4">
          <Campo label="Cargos fijos ($)" ayuda="Cargo fijo, alumbrado u otros cobros que no dependen del consumo.">
            <input className="input" inputMode="decimal" value={f.cargos_fijos} onChange={set('cargos_fijos')} />
          </Campo>
          <Campo label="Aseo ($)" ayuda="El aseo que viene en el recibo (en el Local 3 llega en el de la luz). Se divide 50/50.">
            <input className="input" inputMode="decimal" value={f.aseo} onChange={set('aseo')} />
          </Campo>
        </div>
      )}
      <Campo label="Notas (opcional)">
        <textarea className="input min-h-[60px] py-3" value={f.notas} onChange={set('notas')} />
      </Campo>
      {corrige && <Motivo valor={motivo} onChange={setMotivo} />}
      <MensajeError texto={err} />
      <button className="btn-ambar text-lg" disabled={enviando}>
        {enviando ? 'Guardando…' : corrige ? 'Guardar corrección' : 'Guardar factura'}
      </button>
      {onCancelar && (
        <button type="button" className="btn-glass" onClick={onCancelar}>
          Cancelar
        </button>
      )}
    </form>
  );
}

// ---------------------------------------------------------------------------
export function FormLectura({
  pin,
  nombre,
  datos,
  cuenta,
  sub,
  periodo,
  corrige,
  onListo,
  onCancelar,
}: {
  pin: string;
  nombre: string;
  datos: Datos;
  cuenta: Cuenta;
  sub: Submedidor;
  periodo: string;
  corrige?: Lectura | null;
  onListo: () => void;
  onCancelar?: () => void;
}) {
  const previa = lecturaAnterior(datos, sub, periodo);
  const pideAnterior = !previa;
  const [actual, setActual] = useState(s(corrige?.lectura_actual));
  const [anterior, setAnterior] = useState(corrige?.lectura_anterior_origen === 'MANUAL' ? s(corrige.lectura_anterior) : '');
  const [notas, setNotas] = useState(corrige?.notas ?? '');
  const [foto, setFoto] = useState<FotoLista | null>(null);
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [err, setErr] = useState('');

  const ant = previa ? previa.valor : Number(anterior.replace(',', '.'));
  const act = Number(actual.replace(',', '.'));
  const consumo = actual && (previa || anterior) && Number.isFinite(act) && Number.isFinite(ant) ? act - ant : null;

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!foto && !corrige) return setErr('Falta la foto del submedidor.');
    setEnviando(true);
    try {
      const fd = new FormData();
      fd.set('submedidor_id', sub.id);
      fd.set('periodo', periodo);
      fd.set('lectura_actual', actual);
      if (pideAnterior) fd.set('lectura_anterior', anterior);
      fd.set('notas', notas);
      if (foto) {
        fd.set('foto', foto.archivo);
        fd.set('foto_tomada_en', foto.tomadaEn);
      }
      if (corrige) {
        fd.set('reemplaza_id', corrige.id);
        fd.set('motivo_correccion', motivo);
      }
      await api(pin, nombre, '/api/servicios/lectura', { method: 'POST', body: fd });
      onListo();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Error');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4">
      <div className="rounded-xl bg-white/[0.04] p-3 text-sm">
        <p className="text-gris">Lectura anterior</p>
        {previa ? (
          <p className="text-2xl font-semibold tabular-nums">
            {fmtN(previa.valor)} <span className="text-base text-gris">{cuenta.unidad}</span>
          </p>
        ) : null}
        <p className="text-xs text-gris">
          {previa?.origen === 'HISTORIAL'
            ? `De ${nombreMes(previa.periodo!)}. La pone el sistema.`
            : previa?.origen === 'INICIAL'
              ? `Lectura inicial${sub.lectura_inicial_fecha ? ` del ${sub.lectura_inicial_fecha}` : ''}, registrada por el administrador.`
              : 'No hay lectura anterior: es la primera vez. Escríbela abajo.'}
        </p>
      </div>
      {sub.instrucciones && (
        <p className="rounded-xl border border-ambar/40 bg-ambar/10 p-3 text-sm text-ambar-claro">{sub.instrucciones}</p>
      )}
      <FotoInput
        etiqueta={`${sub.nombre} · ${NOMBRE_SERVICIO[cuenta.servicio]} ${cuenta.numero_cuenta} · ${nombreMes(periodo)}`}
        texto="Foto del submedidor"
        valor={foto}
        onChange={setFoto}
        existente={corrige?.foto_path}
      />
      {pideAnterior && (
        <Campo label={`Lectura del mes anterior (${cuenta.unidad})`} ayuda="De dónde arranca el consumo. Si no la sabes, pregúntale al administrador.">
          <input className="input text-lg" inputMode="decimal" value={anterior} onChange={(e) => setAnterior(e.target.value)} required />
        </Campo>
      )}
      <Campo label={`Lectura de hoy (${cuenta.unidad})`} ayuda="Copia todos los números que marca el submedidor.">
        <input className="input text-2xl tabular-nums" inputMode="decimal" value={actual} onChange={(e) => setActual(e.target.value)} required />
      </Campo>
      {consumo !== null && (
        <p className={`rounded-xl p-3 text-sm ${consumo < 0 ? 'bg-red-500/10 text-red-200' : 'bg-verde/15 text-crema'}`}>
          {consumo < 0
            ? 'La lectura de hoy es menor que la anterior. Revisa el número.'
            : `Consumo del mes: ${fmtN(consumo)} ${cuenta.unidad}`}
        </p>
      )}
      <Campo label="Notas (opcional)">
        <textarea className="input min-h-[60px] py-3" value={notas} onChange={(e) => setNotas(e.target.value)} />
      </Campo>
      {corrige && <Motivo valor={motivo} onChange={setMotivo} />}
      <MensajeError texto={err} />
      <button className="btn-ambar text-lg" disabled={enviando}>
        {enviando ? 'Guardando…' : corrige ? 'Guardar corrección' : 'Guardar lectura'}
      </button>
      {onCancelar && (
        <button type="button" className="btn-glass" onClick={onCancelar}>
          Cancelar
        </button>
      )}
    </form>
  );
}
