/**
 * Datos reales de la migración 003, para el almacén local de desarrollo.
 * Si cambias algo aquí, cámbialo también en supabase/migrations/003_servicios_captura.sql.
 */
import type { Datos } from './tipos';

const ARR = '3d0c3c1e-0000-4000-8000-000000000003';
const T0 = '2026-12-01T00:00:00.000Z';
const INMUEBLE = 'Edificio Elisa, Cra 15 #76-18';

export const SEMILLA: Datos = {
  arrendatarios: [
    {
      id: ARR,
      nombre: 'Mi Dulce Jesús Mío S.A.S.',
      nit: null,
      local: 'Local 3',
      inmueble: `${INMUEBLE}, Bogotá`,
      contrato: 'Contrato N.75 del 30-ene-2026, cláusula 9',
      creado_en: T0,
    },
  ],
  cuentas: [
    { id: '5c000000-0000-4000-8000-000000000001', servicio: 'ENERGIA', proveedor: 'Enel', numero_cuenta: '0521937-7', unidad: 'kWh', medidor_proveedor: null, inmueble: INMUEBLE, orden: 1, creado_en: T0 },
    { id: '5c000000-0000-4000-8000-000000000002', servicio: 'AGUA', proveedor: 'Acueducto EAAB', numero_cuenta: '11527301', unidad: 'm³', medidor_proveedor: null, inmueble: INMUEBLE, orden: 2, creado_en: T0 },
    { id: '5c000000-0000-4000-8000-000000000003', servicio: 'GAS', proveedor: 'Vanti', numero_cuenta: '64211690', unidad: 'm³', medidor_proveedor: '010620200003686311', inmueble: INMUEBLE, orden: 3, creado_en: T0 },
  ],
  submedidores: [
    { id: '5d000000-0000-4000-8000-000000000001', cuenta_id: '5c000000-0000-4000-8000-000000000001', nombre: 'Submedidor Local 3 (energía)', arrendatario_id: ARR, serial: null, lectura_inicial: null, orden: 1, creado_en: T0 },
    { id: '5d000000-0000-4000-8000-000000000002', cuenta_id: '5c000000-0000-4000-8000-000000000002', nombre: 'Submedidor Local 3 (agua)', arrendatario_id: ARR, serial: null, lectura_inicial: null, orden: 1, creado_en: T0 },
    { id: '5d000000-0000-4000-8000-000000000003', cuenta_id: '5c000000-0000-4000-8000-000000000003', nombre: 'Submedidor Local 3 (gas)', arrendatario_id: ARR, serial: null, lectura_inicial: null, orden: 1, creado_en: T0 },
  ],
  reglas: [1, 2, 3].map((n) => ({
    id: `5e000000-0000-4000-8000-00000000000${n}`,
    cuenta_id: `5c000000-0000-4000-8000-00000000000${n}`,
    vigente_desde: '2026-01-01',
    regla: { aseo: { [ARR]: 50 }, fijos: 'PROPORCIONAL' as const, remanente: 'PROPIETARIO' as const },
    nota: 'Regla inicial según contrato N.75, cláusula 9',
    registrado_por: 'migración 003',
    registrado_en: T0,
  })),
  facturas: [],
  lecturas: [],
  pagos: [],
};
