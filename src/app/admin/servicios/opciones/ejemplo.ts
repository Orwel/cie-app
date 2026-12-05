/**
 * Datos DE EJEMPLO para comparar las opciones visuales (no son reales).
 * Usan las cuentas, submedidores y reglas reales de la semilla y el cálculo real.
 */
import { ARR_LOCAL3, SEMILLA } from '@/lib/servicios/semilla';
import type { Datos, Factura, Lectura, Pago } from '@/lib/servicios/tipos';

const C = (n: number) => `5c000000-0000-4000-8000-00000000000${n}`;
const S = (n: number) => `5d000000-0000-4000-8000-00000000000${n}`;
const base = { reemplaza_id: null, motivo_correccion: null, registrado_por: 'captura: Álvaro', foto_sha256: 'ejemplo', notas: null };

function factura(n: number, periodo: string, o: Partial<Factura>): Factura {
  return {
    ...base,
    id: `f-${n}-${periodo}`,
    cuenta_id: C(n),
    periodo,
    periodo_desde: null,
    periodo_hasta: null,
    valor_unitario: null,
    cargos_fijos: 0,
    aseo: 0,
    fecha_vencimiento: null,
    foto_path: `ejemplo/factura-${n}.jpg`,
    foto_tomada_en: `${periodo.slice(0, 8)}06T15:20:00Z`,
    registrado_en: `${periodo.slice(0, 8)}06T15:22:00Z`,
    valor_total: 0,
    consumo_total: 0,
    ...o,
  };
}

function lectura(n: number, periodo: string, anterior: number, actual: number): Lectura {
  return {
    ...base,
    id: `l-${n}-${periodo}`,
    submedidor_id: S(n),
    periodo,
    lectura_anterior: anterior,
    lectura_anterior_origen: 'HISTORIAL',
    lectura_actual: actual,
    foto_path: `ejemplo/submedidor-${n}.jpg`,
    foto_tomada_en: `${periodo.slice(0, 8)}06T15:31:00Z`,
    registrado_en: `${periodo.slice(0, 8)}06T15:33:00Z`,
  };
}

function pago(id: string, o: Partial<Pago>): Pago {
  return {
    ...base,
    id,
    arrendatario_id: ARR_LOCAL3,
    tipo: 'ABONO',
    factura_id: null,
    periodo: null,
    fecha: '',
    valor: 0,
    medio: 'Transferencia Bancolombia',
    referencia: null,
    foto_path: 'ejemplo/comprobante.jpg',
    registrado_en: '',
    ...o,
  };
}

const OCT = '2026-10-01';
const NOV = '2026-11-01';
const DIC = '2026-12-01';

export const EJEMPLO: Datos = {
  ...SEMILLA,
  facturas: [
    factura(1, OCT, { valor_total: 1096400, consumo_total: 1080, valor_unitario: 862.1, aseo: 92000, fecha_vencimiento: '2026-10-20', periodo_desde: '2026-09-04', periodo_hasta: '2026-10-03' }),
    factura(2, OCT, { valor_total: 388200, consumo_total: 30, valor_unitario: 9750, fecha_vencimiento: '2026-10-22' }),
    factura(3, OCT, { valor_total: 171500, consumo_total: 88, fecha_vencimiento: '2026-10-18' }),
    factura(1, NOV, { valor_total: 1180000, consumo_total: 1150, valor_unitario: 870.43, aseo: 96000, fecha_vencimiento: '2026-11-20', periodo_desde: '2026-10-04', periodo_hasta: '2026-11-03' }),
    factura(2, NOV, { valor_total: 410000, consumo_total: 32, valor_unitario: 9800, fecha_vencimiento: '2026-11-22' }),
    factura(3, NOV, { valor_total: 186000, consumo_total: 95, fecha_vencimiento: '2026-11-18' }),
    factura(1, DIC, { valor_total: 1212300, consumo_total: 1175, valor_unitario: 874.9, aseo: 96000, fecha_vencimiento: '2026-12-20', periodo_desde: '2026-11-04', periodo_hasta: '2026-12-03' }),
    factura(2, DIC, { valor_total: 402600, consumo_total: 31, valor_unitario: 9850, fecha_vencimiento: '2026-12-22' }),
  ],
  lecturas: [
    lectura(1, OCT, 7180, 7800),
    lectura(2, OCT, 2.9, 6.934),
    lectura(1, NOV, 7800, 8450),
    lectura(2, NOV, 6.934, 11.134),
    lectura(1, DIC, 8450, 9112),
    lectura(2, DIC, 11.134, 15.03),
  ],
  pagos: [
    pago('p1', { tipo: 'PAGO_FACTURA', factura_id: `f-1-${OCT}`, periodo: OCT, fecha: '2026-10-15', valor: 1096400, medio: 'Pagó Enel directo' }),
    pago('p2', { periodo: OCT, fecha: '2026-10-16', valor: 0 }),
    pago('p3', { periodo: NOV, fecha: '2026-11-12', valor: 900000 }),
  ].filter((p) => p.valor > 0),
};

export const MESES_EJEMPLO = [OCT, NOV, DIC];
export const MES_ACTUAL = DIC;
