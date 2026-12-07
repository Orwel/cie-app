/**
 * Datos reales de la migración 003, para el almacén local de desarrollo.
 * Si cambias algo aquí, cámbialo también en supabase/migrations/003_servicios_captura.sql.
 */
import type { Datos, ReglaReparto } from './tipos';

export const ARR_LOCAL3 = '3d0c3c1e-0000-4000-8000-000000000003';
const ARR = ARR_LOCAL3;
const T0 = '2026-12-01T00:00:00.000Z';
const INMUEBLE = 'Edificio Elisa, Cra 15 #76-18';
const C = (n: number) => `5c000000-0000-4000-8000-00000000000${n}`;

// Cláusula novena: la arrendataria paga su consumo al precio por unidad de cada
// factura y el 50 % del aseo.
const REGLAS: Record<number, ReglaReparto> = {
  1: { resto: 'PROPIETARIO', aseo: { [ARR]: 50 }, fijos: 'PROPIETARIO', remanente: 'PROPIETARIO' }, // luz: submedidor = ella
  // agua: submedidor = propietario; acueducto por m³, alcantarillado 50/50 (migración 004)
  2: { resto: ARR, aseo: { [ARR]: 50 }, fijos: 'PROPIETARIO', remanente: 'PROPIETARIO', componentes: { alcantarillado: { [ARR]: 50 } } },
  // gas: todo del local, menos la financiación de la instalación (migración 004)
  3: { resto: ARR, aseo: { [ARR]: 50 }, fijos: 'PROPORCIONAL', remanente: 'PROPORCIONAL', componentes: { financiacion: 'PROPIETARIO' } },
};

export const SEMILLA: Datos = {
  arrendatarios: [
    {
      id: ARR,
      nombre: 'Mi Dulce Jesús Mío S.A.S.',
      nit: null,
      local: 'Local 3',
      inmueble: `${INMUEBLE}, Bogotá`,
      contrato: 'Contrato N.75 del 30-ene-2026, cláusula novena',
      creado_en: T0,
    },
  ],
  cuentas: [
    { id: C(1), servicio: 'ENERGIA', proveedor: 'Enel', numero_cuenta: '0521937-7', unidad: 'kWh', medidor_proveedor: '019-56252009', inmueble: INMUEBLE, orden: 1, creado_en: T0 },
    { id: C(2), servicio: 'AGUA', proveedor: 'Acueducto EAAB', numero_cuenta: '11527301', unidad: 'm³', medidor_proveedor: null, inmueble: INMUEBLE, orden: 2, creado_en: T0 },
    { id: C(3), servicio: 'GAS', proveedor: 'Vanti', numero_cuenta: '64211690', unidad: 'm³', medidor_proveedor: '010620200003686311', inmueble: `${INMUEBLE} (LOC 01)`, orden: 3, creado_en: T0 },
  ],
  submedidores: [
    {
      id: '5d000000-0000-4000-8000-000000000001',
      cuenta_id: C(1),
      nombre: 'Submedidor Local 3 (luz)',
      arrendatario_id: ARR,
      serial: '23016595',
      lectura_inicial: 6992.16,
      lectura_inicial_fecha: '2025-04-26',
      instrucciones: 'Trifásico Xtreme DTS5558. La pantalla va rotando: espera a que salga el total en kWh y toma la foto en ese momento.',
      orden: 1,
      creado_en: T0,
    },
    {
      id: '5d000000-0000-4000-8000-000000000002',
      cuenta_id: C(2),
      nombre: 'Submedidor propietario (agua, AWA)',
      arrendatario_id: null,
      serial: null,
      lectura_inicial: 6.934,
      lectura_inicial_fecha: '2025-03-10',
      instrucciones: 'Mide lo del propietario. Los dígitos negros son m³ y los rojos son litros: si ves 6 en negro y 934 en rojo, escribe 6,934.',
      orden: 1,
      creado_en: T0,
    },
  ],
  reglas: [1, 2, 3].map((n) => ({
    id: `5e000000-0000-4000-8000-00000000000${n}`,
    cuenta_id: C(n),
    vigente_desde: '2026-02-01',
    regla: REGLAS[n],
    nota: 'Contrato N.75, cláusula novena',
    registrado_por: 'migración 003',
    registrado_en: T0,
  })),
  facturas: [],
  lecturas: [],
  pagos: [],
};
