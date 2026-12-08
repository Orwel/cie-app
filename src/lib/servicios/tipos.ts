/** Tipos del módulo de servicios públicos (tablas sp_* de la migración 003). */

export type Servicio = 'ENERGIA' | 'AGUA' | 'GAS';

export interface Arrendatario {
  id: string;
  nombre: string;
  nit: string | null;
  local: string;
  inmueble: string;
  contrato: string | null;
  creado_en: string;
}

export interface Cuenta {
  id: string;
  servicio: Servicio;
  proveedor: string;
  numero_cuenta: string;
  unidad: string;
  medidor_proveedor: string | null;
  inmueble: string;
  orden: number;
  creado_en: string;
}

export interface Submedidor {
  id: string;
  cuenta_id: string;
  nombre: string;
  /** null = área común o propietario. */
  arrendatario_id: string | null;
  serial: string | null;
  lectura_inicial: number | null;
  lectura_inicial_fecha: string | null;
  /** Lo que Álvaro debe saber al leerlo (p. ej. «los dígitos rojos son litros»). */
  instrucciones: string | null;
  orden: number;
  creado_en: string;
}

/** Cómo se reparte un valor entre arrendatarios; lo que no se asigna queda al propietario. */
export type Reparto = 'PROPIETARIO' | 'PROPORCIONAL' | 'IGUAL' | Record<string, number>;

export interface ReglaReparto {
  /**
   * Dueño del consumo que no mide ningún submedidor (consumo de la factura − submedidores):
   * 'PROPIETARIO' (luz: el submedidor mide al arrendatario, el resto son áreas comunes)
   * o el id de un arrendatario (agua: el submedidor mide al propietario; gas: sin submedidor).
   */
  resto: string;
  /** % del aseo para cada arrendatario (el resto, propietario). */
  aseo: Record<string, number>;
  fijos: Reparto;
  remanente: Reparto;
  /**
   * Partes de la factura que no se cobran por consumo (p. ej. agua:
   * { alcantarillado: { <arrendatario>: 50 } }; gas: { financiacion: 'PROPIETARIO' }).
   * Las que no aparecen aquí entran al precio por unidad.
   */
  componentes?: Record<string, Reparto>;
}

export interface Regla {
  id: string;
  cuenta_id: string;
  vigente_desde: string;
  regla: ReglaReparto;
  nota: string | null;
  registrado_por: string;
  registrado_en: string;
}

interface Corregible {
  id: string;
  reemplaza_id: string | null;
  motivo_correccion: string | null;
  registrado_por: string;
  registrado_en: string;
}

export interface Factura extends Corregible {
  cuenta_id: string;
  periodo: string;
  periodo_desde: string | null;
  periodo_hasta: string | null;
  valor_total: number;
  consumo_total: number;
  valor_unitario: number | null;
  cargos_fijos: number;
  aseo: number;
  fecha_vencimiento: string | null;
  foto_path: string;
  foto_sha256: string | null;
  foto_tomada_en: string | null;
  notas: string | null;
  /** Migración 004 (opcionales: las facturas viejas no los tienen). */
  numero_factura?: string | null;
  /** Valores separados de la factura: acueducto, alcantarillado, intereses, financiacion, ajustes… */
  componentes?: Record<string, number> | null;
  /** Quién asume los intereses de mora: id del arrendatario o 'PROPIETARIO'. null = automático. */
  intereses_a_cargo?: string | null;
  origen?: OrigenFactura | null;
  total_a_pagar?: number | null;
  saldo_anterior?: number | null;
  avisos_lector?: string[] | null;
}

/** MANUAL: digitada; PDF: leída de un PDF subido; CORREO: llegó sola por correo. */
export type OrigenFactura = 'MANUAL' | 'PDF' | 'CORREO';

export type OrigenAnterior = 'HISTORIAL' | 'INICIAL' | 'MANUAL';

export interface Lectura extends Corregible {
  submedidor_id: string;
  periodo: string;
  lectura_anterior: number;
  lectura_anterior_origen: OrigenAnterior;
  lectura_actual: number;
  /** Día en que se tomó la lectura (migración 004). Si falta, la fecha de la foto o del registro. */
  fecha_lectura?: string | null;
  foto_path: string;
  foto_sha256: string | null;
  foto_tomada_en: string | null;
  notas: string | null;
}

export interface Pago extends Corregible {
  arrendatario_id: string;
  tipo: 'ABONO' | 'PAGO_FACTURA';
  factura_id: string | null;
  periodo: string | null;
  fecha: string;
  valor: number;
  medio: string | null;
  referencia: string | null;
  foto_path: string | null;
  foto_sha256: string | null;
  notas: string | null;
}

export interface Auditoria {
  id: number;
  en: string;
  actor: string;
  accion: 'CREAR' | 'CORREGIR' | 'CONFIGURAR' | 'RECIBIR';
  tabla: string;
  registro_id: string | null;
  antes: unknown;
  despues: unknown;
  user_agent: string | null;
}

export interface Datos {
  arrendatarios: Arrendatario[];
  cuentas: Cuenta[];
  submedidores: Submedidor[];
  reglas: Regla[];
  facturas: Factura[];
  lecturas: Lectura[];
  pagos: Pago[];
}

export const NOMBRE_SERVICIO: Record<Servicio, string> = {
  ENERGIA: 'Energía',
  AGUA: 'Agua',
  GAS: 'Gas',
};
