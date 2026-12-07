/**
 * Facturas que entran solas: un PDF (o un ZIP con PDF y XML, como mandan las
 * empresas la factura electrónica) se lee, se reconoce la cuenta y se registra
 * la factura del mes con su PDF como soporte. Sirve igual para el PDF que sube
 * el administrador y para el correo reenviado (/api/servicios/correo).
 *
 * Nunca sobrescribe: si la factura ya está (mismo número) no hace nada; si en ese
 * mes hay una digitada a mano sin número, la reemplaza con una corrección que
 * queda en el historial; si hay otra con número distinto, avisa y no la toca.
 */
import { unzipSync } from 'fflate';
import { facturaVigente, vigentes } from './calculo';
import { leerFactura, type FacturaLeida } from './lector-factura';
import { guardarBytes, registrar, type Sesion } from './servidor';
import type { Factura, OrigenFactura } from './tipos';

export interface ResultadoIngesta {
  archivo: string;
  estado: 'registrada' | 'corregida' | 'duplicada' | 'conflicto' | 'desconocida' | 'incompleta' | 'error';
  mensaje: string;
  factura?: Factura;
  leida?: FacturaLeida;
}

const MAX = 10 * 1024 * 1024;

const esPdf = (b: Uint8Array) => b.length > 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46; // %PDF
const esZip = (b: Uint8Array) => b.length > 4 && b[0] === 0x50 && b[1] === 0x4b; // PK

/** Saca los PDF de un adjunto (PDF suelto o ZIP). */
export function pdfsDe(nombre: string, bytes: Uint8Array): { nombre: string; bytes: Uint8Array }[] {
  if (esPdf(bytes)) return [{ nombre, bytes }];
  if (esZip(bytes)) {
    try {
      const archivos = unzipSync(bytes, { filter: (f) => /\.pdf$/i.test(f.name) && f.originalSize < MAX });
      return Object.entries(archivos)
        .filter(([, b]) => esPdf(b))
        .map(([n, b]) => ({ nombre: `${nombre}/${n}`, bytes: b }));
    } catch {
      return [];
    }
  }
  return [];
}

export async function textoDePdf(bytes: Uint8Array): Promise<string> {
  const { extractText, getDocumentProxy } = await import('unpdf');
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const { text } = await extractText(pdf, { mergePages: true });
  return Array.isArray(text) ? text.join('\n') : text;
}

const periodoDeFecha = (f: string) => `${f.slice(0, 7)}-01`;
const pesos = (v: number) => `$${Math.round(v).toLocaleString('es-CO')}`;

export async function ingerirPdf(s: Sesion, nombre: string, bytes: Uint8Array, origen: OrigenFactura): Promise<ResultadoIngesta> {
  const base = { archivo: nombre };
  try {
    if (bytes.length > MAX) return { ...base, estado: 'error', mensaje: 'El PDF pesa más de 10 MB.' };
    const leida = leerFactura(await textoDePdf(bytes));
    if (!leida) return { ...base, estado: 'desconocida', mensaje: 'No es una factura de Enel, Acueducto o Vanti de estas cuentas.' };

    const datos = await s.store.leerTodo();
    const cuenta = datos.cuentas.find((c) => c.numero_cuenta === leida.numero_cuenta);
    if (!cuenta) return { ...base, estado: 'desconocida', mensaje: `La cuenta ${leida.numero_cuenta} no está registrada.`, leida };

    if (leida.numero_factura) {
      const igual = vigentes(datos.facturas).find((f) => f.cuenta_id === cuenta.id && f.numero_factura === leida.numero_factura);
      if (igual) return { ...base, estado: 'duplicada', mensaje: `La factura ${leida.numero_factura} ya estaba registrada.`, factura: igual, leida };
    }
    if (leida.valor_mes === null || leida.valor_mes < 0 || leida.consumo === null) {
      const falta = leida.valor_mes === null || leida.valor_mes < 0 ? 'el valor del mes' : 'el consumo';
      return { ...base, estado: 'incompleta', mensaje: `No se pudo leer ${falta} de la factura: regístrala a mano.`, leida };
    }

    const periodo = periodoDeFecha(leida.periodo_hasta ?? leida.fecha_vencimiento ?? new Date().toISOString().slice(0, 10));
    const existente = facturaVigente(datos, cuenta.id, periodo);
    if (existente && existente.numero_factura && existente.numero_factura !== leida.numero_factura) {
      return {
        ...base,
        estado: 'conflicto',
        mensaje: `${cuenta.proveedor} ya tiene la factura ${existente.numero_factura} en ${periodo.slice(0, 7)}; la ${leida.numero_factura ?? 'nueva'} no se registró. Revísala en /admin/servicios.`,
        leida,
      };
    }

    const guardada = await guardarBytes(s, Buffer.from(bytes), 'application/pdf', `facturas/${periodo.slice(0, 7)}/${cuenta.numero_cuenta}`);
    const componentes = Object.fromEntries(Object.entries(leida.componentes).filter(([k]) => k !== 'aseo'));
    const fuente = origen === 'CORREO' ? 'correo' : 'PDF';
    const fila = {
      cuenta_id: cuenta.id,
      periodo,
      periodo_desde: leida.periodo_desde,
      periodo_hasta: leida.periodo_hasta,
      valor_total: leida.valor_mes,
      consumo_total: leida.consumo,
      valor_unitario: null,
      cargos_fijos: 0,
      aseo: leida.aseo,
      fecha_vencimiento: leida.fecha_vencimiento,
      foto_path: guardada.ruta,
      foto_sha256: guardada.sha,
      foto_tomada_en: null,
      notas: null,
      numero_factura: leida.numero_factura,
      componentes,
      intereses_a_cargo: null,
      origen,
      total_a_pagar: leida.total_a_pagar,
      saldo_anterior: leida.saldo_anterior,
      avisos_lector: leida.avisos.length ? leida.avisos : null,
      reemplaza_id: existente?.id ?? null,
      motivo_correccion: existente ? `Reemplazada por la factura ${leida.numero_factura ?? 'sin número'} leída del ${fuente}` : null,
    };
    const factura = await registrar<Factura>(s, 'sp_facturas', fila, existente ? 'CORREGIR' : 'CREAR', existente ?? null);
    return {
      ...base,
      estado: existente ? 'corregida' : 'registrada',
      mensaje: `${cuenta.proveedor} ${leida.numero_factura ?? ''}: ${leida.consumo} ${cuenta.unidad}, ${pesos(leida.valor_mes)} (${periodo.slice(0, 7)}).`,
      factura,
      leida,
    };
  } catch (e) {
    return { ...base, estado: 'error', mensaje: e instanceof Error ? e.message : 'Error leyendo el PDF' };
  }
}
