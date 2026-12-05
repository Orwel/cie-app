/**
 * Cálculo de servicios públicos: aritmética simple y determinista, sin IA.
 *
 * Por cuenta y mes:
 *   base        = valor total − aseo − cargos fijos
 *   precio      = valor unitario de la factura, o base ÷ consumo de la factura
 *   consumo     = lectura actual − lectura anterior (por submedidor)
 *   valor       = consumo × precio (submedidores de arrendatarios)
 *   remanente   = base − Σ valor  (áreas comunes y diferencias) → regla de reparto
 *   cargos fijos → regla de reparto
 *   aseo        → % por arrendatario (contrato: 50/50)
 * Cada arrendatario paga su parte redondeada al peso; el propietario asume el
 * resto, de modo que las partes suman exactamente el valor de la factura.
 */
import type {
  Cuenta,
  Datos,
  Factura,
  Lectura,
  OrigenAnterior,
  Pago,
  Regla,
  ReglaReparto,
  Reparto,
  Submedidor,
} from './tipos';

export const PROPIETARIO = 'PROPIETARIO';

const num = (v: unknown) => (v === null || v === undefined || v === '' ? 0 : Number(v));

// ---------------------------------------------------------------------------
// Versiones: la vigente es la que nadie reemplaza
// ---------------------------------------------------------------------------
export function vigentes<T extends { id: string; reemplaza_id: string | null }>(filas: T[]): T[] {
  const reemplazadas = new Set(filas.map((f) => f.reemplaza_id).filter(Boolean) as string[]);
  return filas.filter((f) => !reemplazadas.has(f.id));
}

/** Cadena de versiones de un registro, de la original a la vigente. */
export function historia<T extends { id: string; reemplaza_id: string | null }>(filas: T[], id: string): T[] {
  const porId = new Map(filas.map((f) => [f.id, f]));
  const porReemplazo = new Map(filas.filter((f) => f.reemplaza_id).map((f) => [f.reemplaza_id as string, f]));
  let primera = porId.get(id);
  while (primera?.reemplaza_id && porId.has(primera.reemplaza_id)) primera = porId.get(primera.reemplaza_id);
  const cadena: T[] = [];
  for (let f = primera; f; f = porReemplazo.get(f.id)) cadena.push(f);
  return cadena;
}

const masReciente = <T extends { registrado_en: string }>(a: T, b: T) => (a.registrado_en >= b.registrado_en ? a : b);

export function facturaVigente(datos: Datos, cuentaId: string, periodo: string): Factura | null {
  const fs = vigentes(datos.facturas).filter((f) => f.cuenta_id === cuentaId && f.periodo === periodo);
  return fs.length ? fs.reduce(masReciente) : null;
}

export function lecturaVigente(datos: Datos, submedidorId: string, periodo: string): Lectura | null {
  const ls = vigentes(datos.lecturas).filter((l) => l.submedidor_id === submedidorId && l.periodo === periodo);
  return ls.length ? ls.reduce(masReciente) : null;
}

/** Lectura anterior para un submedidor: la del último mes con lectura, o la inicial. */
export function lecturaAnterior(
  datos: Datos,
  sub: Submedidor,
  periodo: string
): { valor: number; origen: OrigenAnterior; periodo?: string } | null {
  const previas = vigentes(datos.lecturas)
    .filter((l) => l.submedidor_id === sub.id && l.periodo < periodo)
    .sort((a, b) => (a.periodo === b.periodo ? a.registrado_en.localeCompare(b.registrado_en) : a.periodo.localeCompare(b.periodo)));
  const ultima = previas[previas.length - 1];
  if (ultima) return { valor: num(ultima.lectura_actual), origen: 'HISTORIAL', periodo: ultima.periodo };
  if (sub.lectura_inicial !== null && sub.lectura_inicial !== undefined) {
    return { valor: num(sub.lectura_inicial), origen: 'INICIAL' };
  }
  return null;
}

export function reglaVigente(datos: Datos, cuentaId: string, periodo: string): Regla | null {
  const rs = datos.reglas
    .filter((r) => r.cuenta_id === cuentaId && r.vigente_desde <= periodo)
    .sort((a, b) =>
      a.vigente_desde === b.vigente_desde
        ? a.registrado_en.localeCompare(b.registrado_en)
        : a.vigente_desde.localeCompare(b.vigente_desde)
    );
  return rs[rs.length - 1] ?? null;
}

// ---------------------------------------------------------------------------
// Reparto de un valor
// ---------------------------------------------------------------------------
/** Devuelve la parte exacta (sin redondear) de cada arrendatario. El resto es del propietario. */
export function repartir(
  valor: number,
  reparto: Reparto,
  arrendatarios: string[],
  consumoPorArrendatario: Record<string, number>,
  consumoTotal: number
): Record<string, number> {
  const partes: Record<string, number> = {};
  for (const a of arrendatarios) partes[a] = 0;
  if (!valor) return partes;
  if (reparto === 'PROPIETARIO') return partes;
  if (reparto === 'PROPORCIONAL') {
    if (consumoTotal <= 0) return partes;
    for (const a of arrendatarios) partes[a] = (valor * (consumoPorArrendatario[a] ?? 0)) / consumoTotal;
    return partes;
  }
  if (reparto === 'IGUAL') {
    const n = arrendatarios.length + 1; // arrendatarios + propietario
    for (const a of arrendatarios) partes[a] = valor / n;
    return partes;
  }
  for (const a of arrendatarios) partes[a] = (valor * num(reparto[a])) / 100;
  return partes;
}

export function describirReparto(reparto: Reparto, nombres: Record<string, string>): string {
  if (reparto === 'PROPIETARIO') return 'lo asume el propietario';
  if (reparto === 'PROPORCIONAL') return 'en proporción al consumo de cada uno';
  if (reparto === 'IGUAL') return 'por partes iguales';
  const partes = Object.entries(reparto).map(([id, pct]) => `${nombres[id] ?? id} ${pct}%`);
  return partes.length ? `${partes.join(', ')}; el resto, el propietario` : 'lo asume el propietario';
}

// ---------------------------------------------------------------------------
// Cálculo por cuenta y mes
// ---------------------------------------------------------------------------
export interface LineaSubmedidor {
  submedidor: Submedidor;
  lectura: Lectura | null;
  anterior: number | null;
  anteriorOrigen: OrigenAnterior | null;
  actual: number | null;
  consumo: number | null;
  valor: number | null;
}

export interface ParteArrendatario {
  consumo: number;
  valorConsumo: number;
  remanente: number;
  fijos: number;
  aseo: number;
  total: number; // redondeado al peso
}

export interface CalculoCuenta {
  cuenta: Cuenta;
  periodo: string;
  factura: Factura | null;
  regla: ReglaReparto | null;
  lineas: LineaSubmedidor[];
  completo: boolean;
  faltan: string[];
  avisos: string[];
  precioUnitario: number | null;
  precioOrigen: 'FACTURA' | 'CALCULADO' | null;
  base: number;
  consumoSubmedidores: number;
  consumoRemanente: number;
  valorRemanente: number;
  partes: Record<string, ParteArrendatario>;
  propietario: number;
}

const REGLA_POR_DEFECTO: ReglaReparto = { resto: PROPIETARIO, aseo: {}, fijos: 'PROPIETARIO', remanente: 'PROPIETARIO' };

export function calcularCuenta(datos: Datos, cuenta: Cuenta, periodo: string): CalculoCuenta {
  const subs = datos.submedidores
    .filter((s) => s.cuenta_id === cuenta.id)
    .sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre));
  const factura = facturaVigente(datos, cuenta.id, periodo);
  const reglaFila = reglaVigente(datos, cuenta.id, periodo);
  const regla = reglaFila?.regla ?? REGLA_POR_DEFECTO;
  const faltan: string[] = [];
  const avisos: string[] = [];

  if (!factura) faltan.push(`Factura de ${cuenta.proveedor}`);
  if (!reglaFila) avisos.push('Sin regla de reparto configurada: el remanente, los fijos y el aseo quedan al propietario.');

  const lineas: LineaSubmedidor[] = subs.map((s) => {
    const lectura = lecturaVigente(datos, s.id, periodo);
    if (!lectura) {
      faltan.push(`Lectura de ${s.nombre}`);
      return { submedidor: s, lectura: null, anterior: null, anteriorOrigen: null, actual: null, consumo: null, valor: null };
    }
    // Si el mes anterior se corrigió después, manda la lectura corregida.
    const previa = lecturaAnterior(datos, s, periodo);
    let anterior = num(lectura.lectura_anterior);
    let origen = lectura.lectura_anterior_origen;
    if (previa && previa.origen === 'HISTORIAL' && previa.valor !== anterior) {
      avisos.push(
        `${s.nombre}: la lectura anterior guardada (${anterior}) no coincide con la del mes anterior corregida (${previa.valor}); se usa ${previa.valor}.`
      );
      anterior = previa.valor;
      origen = 'HISTORIAL';
    }
    const actual = num(lectura.lectura_actual);
    const consumo = redondear(actual - anterior, 3);
    if (consumo < 0) avisos.push(`${s.nombre}: la lectura actual (${actual}) es menor que la anterior (${anterior}).`);
    return { submedidor: s, lectura, anterior, anteriorOrigen: origen, actual, consumo, valor: null };
  });

  // A quién le toca el consumo que no mide ningún submedidor (factura − submedidores).
  const resto = regla.resto && regla.resto !== PROPIETARIO ? regla.resto : null;
  const arrendatarios = Array.from(
    new Set([...(subs.map((s) => s.arrendatario_id).filter(Boolean) as string[]), ...(resto ? [resto] : [])])
  );
  const partes: Record<string, ParteArrendatario> = {};
  for (const a of arrendatarios) partes[a] = { consumo: 0, valorConsumo: 0, remanente: 0, fijos: 0, aseo: 0, total: 0 };

  const base: CalculoCuenta = {
    cuenta,
    periodo,
    factura,
    regla: reglaFila?.regla ?? null,
    lineas,
    completo: false,
    faltan,
    avisos,
    precioUnitario: null,
    precioOrigen: null,
    base: 0,
    consumoSubmedidores: 0,
    consumoRemanente: 0,
    valorRemanente: 0,
    partes,
    propietario: 0,
  };
  if (!factura) return base;

  const total = num(factura.valor_total);
  const aseo = num(factura.aseo);
  const fijos = num(factura.cargos_fijos);
  const consumoFactura = num(factura.consumo_total);
  const baseConsumo = total - aseo - fijos;
  if (baseConsumo < 0) avisos.push('El aseo más los cargos fijos superan el valor total de la factura.');

  let precio: number | null = null;
  let precioOrigen: CalculoCuenta['precioOrigen'] = null;
  if (factura.valor_unitario !== null && factura.valor_unitario !== undefined && num(factura.valor_unitario) > 0) {
    precio = num(factura.valor_unitario);
    precioOrigen = 'FACTURA';
  } else if (consumoFactura > 0) {
    precio = baseConsumo / consumoFactura;
    precioOrigen = 'CALCULADO';
  } else {
    avisos.push('La factura no trae consumo ni valor unitario: no se puede sacar el precio por unidad.');
  }

  let consumoSub = 0;
  for (const l of lineas) {
    if (l.consumo === null) continue;
    consumoSub += l.consumo;
    if (precio !== null) l.valor = l.consumo * precio;
    const a = l.submedidor.arrendatario_id;
    if (a && partes[a]) {
      partes[a].consumo += l.consumo;
      partes[a].valorConsumo += l.valor ?? 0;
    }
  }
  consumoSub = redondear(consumoSub, 3);
  const consumoResto = redondear(consumoFactura - consumoSub, 3);
  if (consumoFactura > 0 && consumoResto < 0) {
    avisos.push(
      `Los submedidores suman ${fmtN(consumoSub)} ${cuenta.unidad}, más que la factura (${fmtN(consumoFactura)} ${cuenta.unidad}). Revisa si los periodos coinciden.`
    );
  }
  if (resto && partes[resto]) {
    partes[resto].consumo += consumoResto;
    partes[resto].valorConsumo += precio !== null ? consumoResto * precio : 0;
  }

  // Diferencia de dinero entre la base y consumo × precio (contribuciones, subsidios,
  // redondeos de la empresa). Es 0 cuando el precio se saca de base ÷ consumo.
  const valorRemanente = precio !== null ? baseConsumo - consumoFactura * precio : 0;
  const consumoPorArr = Object.fromEntries(arrendatarios.map((a) => [a, partes[a].consumo]));

  const rem = repartir(valorRemanente, regla.remanente, arrendatarios, consumoPorArr, consumoFactura || consumoSub);
  const fij = repartir(fijos, regla.fijos, arrendatarios, consumoPorArr, consumoFactura || consumoSub);
  const ase = repartir(aseo, regla.aseo ?? {}, arrendatarios, consumoPorArr, consumoFactura || consumoSub);

  for (const a of arrendatarios) {
    partes[a].remanente = rem[a];
    partes[a].fijos = fij[a];
    partes[a].aseo = ase[a];
    partes[a].total = Math.round(partes[a].valorConsumo + rem[a] + fij[a] + ase[a]);
    if (partes[a].total < 0) avisos.push('Una parte quedó negativa: revisa las lecturas y la factura.');
  }

  const completo =
    faltan.length === 0 && precio !== null && !lineas.some((l) => (l.consumo ?? 0) < 0) && !(resto && consumoResto < 0);
  return {
    ...base,
    completo,
    precioUnitario: precio,
    precioOrigen,
    base: baseConsumo,
    consumoSubmedidores: consumoSub,
    consumoRemanente: consumoResto,
    valorRemanente,
    partes,
    propietario: Math.round(total - arrendatarios.reduce((s, a) => s + partes[a].total, 0)),
  };
}

export function calcularMes(datos: Datos, periodo: string): CalculoCuenta[] {
  return [...datos.cuentas].sort((a, b) => a.orden - b.orden).map((c) => calcularCuenta(datos, c, periodo));
}

// ---------------------------------------------------------------------------
// Saldo por arrendatario
// ---------------------------------------------------------------------------
export interface MovimientoSaldo {
  periodo: string;
  fecha: string;
  concepto: string;
  cargo: number;
  abono: number;
  completo: boolean;
  pago?: Pago;
  cuentaId?: string;
}

export interface Saldo {
  arrendatarioId: string;
  cargos: number;
  abonos: number;
  saldo: number;
  pendientes: number; // meses con cálculo incompleto (no suman)
  movimientos: MovimientoSaldo[];
}

/** Meses con algún dato (factura o lectura), del más antiguo al más reciente. */
export function periodosConDatos(datos: Datos): string[] {
  const ps = new Set<string>();
  vigentes(datos.facturas).forEach((f) => ps.add(f.periodo));
  vigentes(datos.lecturas).forEach((l) => ps.add(l.periodo));
  return Array.from(ps).sort();
}

export function saldoArrendatario(datos: Datos, arrendatarioId: string, hasta?: string): Saldo {
  const movimientos: MovimientoSaldo[] = [];
  let pendientes = 0;
  for (const periodo of periodosConDatos(datos)) {
    if (hasta && periodo > hasta) continue;
    for (const c of calcularMes(datos, periodo)) {
      const parte = c.partes[arrendatarioId];
      if (!parte) continue;
      if (!c.completo) {
        pendientes++;
        movimientos.push({
          periodo,
          fecha: periodo,
          concepto: `${c.cuenta.proveedor} ${c.cuenta.numero_cuenta}: incompleto (${c.faltan.join(', ') || 'revisar avisos'})`,
          cargo: 0,
          abono: 0,
          completo: false,
          cuentaId: c.cuenta.id,
        });
        continue;
      }
      movimientos.push({
        periodo,
        fecha: c.factura?.fecha_vencimiento ?? periodo,
        concepto: `${c.cuenta.proveedor} ${c.cuenta.numero_cuenta}`,
        cargo: parte.total,
        abono: 0,
        completo: true,
        cuentaId: c.cuenta.id,
      });
    }
  }
  for (const p of vigentes(datos.pagos)) {
    if (p.arrendatario_id !== arrendatarioId || num(p.valor) === 0) continue;
    if (hasta && (p.periodo ?? p.fecha.slice(0, 7) + '-01') > hasta) continue;
    movimientos.push({
      periodo: p.periodo ?? p.fecha.slice(0, 7) + '-01',
      fecha: p.fecha,
      concepto: p.tipo === 'PAGO_FACTURA' ? 'Pagó la factura directo a la empresa' : `Abono${p.medio ? ` (${p.medio})` : ''}`,
      cargo: 0,
      abono: num(p.valor),
      completo: true,
      pago: p,
    });
  }
  // En cada mes, primero los cobros y luego los pagos.
  movimientos.sort((a, b) => a.periodo.localeCompare(b.periodo) || Number(!!a.pago) - Number(!!b.pago) || a.fecha.localeCompare(b.fecha));
  const cargos = movimientos.reduce((s, m) => s + m.cargo, 0);
  const abonos = movimientos.reduce((s, m) => s + m.abono, 0);
  return { arrendatarioId, cargos, abonos, saldo: cargos - abonos, pendientes, movimientos };
}

// ---------------------------------------------------------------------------
// Formato
// ---------------------------------------------------------------------------
export function redondear(v: number, decimales = 0) {
  const f = 10 ** decimales;
  return Math.round(v * f) / f;
}

export const fmtCOP = (v: number) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Math.round(v));

export const fmtN = (v: number, dec = 3) =>
  new Intl.NumberFormat('es-CO', { maximumFractionDigits: dec }).format(v);

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function nombreMes(periodo: string) {
  const [a, m] = periodo.split('-').map(Number);
  return `${MESES[m - 1]} ${a}`;
}

export function periodoDe(fecha: Date) {
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-01`;
}

export function moverPeriodo(periodo: string, meses: number) {
  const [a, m] = periodo.split('-').map(Number);
  return periodoDe(new Date(a, m - 1 + meses, 1));
}
