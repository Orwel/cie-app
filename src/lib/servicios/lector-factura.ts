/**
 * Lee los datos de una factura a partir del texto de su PDF (sin IA).
 *
 * Probado con los PDF reales de Enel (cuenta 0521937-7, documento equivalente y
 * factura exprés), Acueducto de Bogotá (11527301) y Vanti (64211690). Si el
 * formato cambia, `leerFactura` devuelve `null` o deja avisos: la factura queda
 * pendiente de revisión en /admin/servicios y nunca se cobra a ciegas.
 *
 * Este archivo no importa nada para poder probarlo con Node directamente.
 */

export type Proveedor = 'ENEL' | 'EAAB' | 'VANTI';

export interface FacturaLeida {
  proveedor: Proveedor;
  numero_cuenta: string;
  numero_factura: string | null;
  /** Primer y último día del consumo facturado (AAAA-MM-DD). */
  periodo_desde: string | null;
  periodo_hasta: string | null;
  fecha_vencimiento: string | null;
  /** kWh o m³ facturados. */
  consumo: number | null;
  /** Lo que se cobra por el periodo, sin saldos anteriores ni financiaciones vencidas. */
  valor_mes: number | null;
  /** Total a pagar impreso (puede incluir saldo anterior). */
  total_a_pagar: number | null;
  saldo_anterior: number;
  /** Partes de la factura que se reparten distinto (acueducto, alcantarillado, financiación…). */
  componentes: Record<string, number>;
  intereses: number;
  aseo: number;
  lecturas: { anterior: number; actual: number } | null;
  avisos: string[];
}

const MESES: Record<string, number> = {
  ENE: 1, FEB: 2, MAR: 3, ABR: 4, MAY: 5, JUN: 6, JUL: 7, AGO: 8, SEP: 9, SET: 9, OCT: 10, NOV: 11, DIC: 12,
};

const fecha = (a: number | string, m: number, d: number | string) =>
  `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

function mes(t: string): number | null {
  return MESES[t.slice(0, 3).toUpperCase()] ?? null;
}

/** "$2.939.570" → 2939570; "$336.417,61" → 336417.61; "$-474.200" → -474200. */
export function dinero(t: string): number {
  const limpio = t.replace(/[\s$]/g, '');
  const neg = limpio.startsWith('-');
  const sin = limpio.replace(/^-/, '');
  const v = Number(sin.replace(/\./g, '').replace(',', '.'));
  return neg ? -v : v;
}

/** "57.031" → 57031 (los kWh y lecturas usan punto de miles). */
const entero = (t: string) => Number(t.replace(/\./g, ''));

function normalizar(texto: string) {
  return texto.replace(/\r/g, '').replace(/[ \t]+/g, ' ');
}

// ---------------------------------------------------------------------------
// Enel
// ---------------------------------------------------------------------------
function leerEnel(t: string): FacturaLeida {
  const avisos: string[] = [];
  const numero = t.match(/No\.\s*(\d{6,}-\d)/)?.[1] ?? null;

  // Periodo: "Del 17 OCT/2026\nal 17 NOV/2026" (factura) o "17 OCT/2026 A 17 NOV/2026" (exprés).
  let desde: string | null = null;
  let hasta: string | null = null;
  const p =
    t.match(/Del (\d{1,2}) ([A-Z]{3})\s*\/\s*(\d{4})\s*al (\d{1,2}) ([A-Z]{3})\s*\/\s*(\d{4})/i) ??
    t.match(/(\d{1,2}) ([A-Z]{3})\s*\/\s*(\d{4}) A (\d{1,2}) ([A-Z]{3})\s*\/\s*(\d{4})/);
  if (p && mes(p[2]) && mes(p[5])) {
    desde = fecha(p[3], mes(p[2])!, p[1]);
    hasta = fecha(p[6], mes(p[5])!, p[4]);
  } else avisos.push('No se encontró el periodo facturado.');

  // kWh facturados: último número antes del primer $ en la línea ENERGIA ACTIVA.
  let consumo: number | null = null;
  let lecturas: FacturaLeida['lecturas'] = null;
  const linea = t.match(/ENERG[IÍ]A ACTIVA[^\n$]*\$/i)?.[0];
  if (linea) {
    const nums = linea.match(/\d[\d.]*/g) ?? [];
    const ultimo = nums[nums.length - 1];
    if (ultimo) consumo = entero(ultimo);
    if (nums.length >= 6) lecturas = { actual: entero(nums[0]!), anterior: entero(nums[1]!) };
  }
  if (consumo === null) {
    const c = t.match(/\d{1,2} [A-Z]{3}\s*\/\s*\d{4} A \d{1,2} [A-Z]{3}\s*\/\s*\d{4} \d+ (\d+) kWh/) ?? t.match(/Consumiste (\d+) kWh/);
    if (c) consumo = Number(c[1]);
  }
  if (consumo === null) avisos.push('No se encontraron los kWh facturados.');
  if (/Tipo de Lectura:\s*Estimad/i.test(t) || (linea && !lecturas)) avisos.push('Lectura estimada por Enel: el mes siguiente puede venir una reliquidación.');
  if (/RELIQUIDACION/i.test(t)) avisos.push('La factura trae reliquidación de un mes anterior: revisa el reparto.');

  // Total a pagar: código de barras (3900)… o el primer valor grande de la página 1.
  const barras = t.match(/\(8020\)\d+\(3900\)(\d+)/);
  let total: number | null = barras ? Number(barras[1]) : null;
  if (total === null) {
    const m = t.match(/0521937-7 \d{1,2} [A-Z]{3}\s*\/\s*\d{4} (\$-?[\d.]+)/) ?? t.match(/^(\$-?[\d.]+)$/m);
    if (m) total = dinero(m[1]);
  }
  const saldoAnterior = dinero(t.match(/SALDO ANTERIOR (\$-?[\d.]+)/)?.[1] ?? '0');
  const deudaAnterior = dinero(t.match(/Deuda periodos anteriores: (\$-?[\d.]+)/)?.[1] ?? '0');
  const intereses = dinero(t.match(/INTERESES? (?:DE )?MORA[^\n$]*(\$-?[\d.]+)/i)?.[1] ?? '0');
  const aseo = dinero(t.match(/\bASEO\b[^\n$]*(\$-?[\d.]+)/)?.[1] ?? '0');
  const valorMes = total === null ? null : total - saldoAnterior - deudaAnterior;
  if (total === null) avisos.push('No se encontró el total de la factura.');

  // Vencimiento (pago oportuno): primera fecha "DD MMM /AAAA" después del total en la página 1.
  let vence: string | null = null;
  const v = t.match(/\n(\d{1,2}) ([A-Z]{3}) ?\/(\d{4})\n/);
  if (v && mes(v[2])) vence = fecha(v[3], mes(v[2])!, v[1]);

  return {
    proveedor: 'ENEL',
    numero_cuenta: '0521937-7',
    numero_factura: numero,
    periodo_desde: desde,
    periodo_hasta: hasta,
    fecha_vencimiento: vence,
    consumo,
    valor_mes: valorMes,
    total_a_pagar: total,
    saldo_anterior: saldoAnterior + deudaAnterior,
    componentes: intereses ? { intereses } : {},
    intereses,
    aseo,
    lecturas,
    avisos,
  };
}

// ---------------------------------------------------------------------------
// Acueducto de Bogotá
// ---------------------------------------------------------------------------
function leerEaab(t: string): FacturaLeida {
  const avisos: string[] = [];
  const cab = t.match(/(\d{8})\s+(\d{11})\n/);
  const cuenta = cab?.[1] ?? '11527301';
  let numero = cab?.[2] ?? null;

  let desde: string | null = null;
  let hasta: string | null = null;
  const p = t.match(/([A-Z]{3})\/(\d{2})\/(\d{4}) - ([A-Z]{3})\/(\d{2})\/(\d{4})/);
  if (p && mes(p[1]) && mes(p[4])) {
    desde = fecha(p[3], mes(p[1])!, p[2]);
    hasta = fecha(p[6], mes(p[4])!, p[5]);
  } else avisos.push('No se encontró el periodo facturado.');

  // Fecha de pago oportuno: la línea siguiente al periodo ("DIC/17/2026 DIC/22/2026").
  let vence: string | null = null;
  const v = t.match(/\d{4} - [A-Z]{3}\/\d{2}\/\d{4}\n([A-Z]{3})\/(\d{2})\/(\d{4})/);
  if (v && mes(v[1])) vence = fecha(v[3], mes(v[1])!, v[2]);

  const barras = t.match(/\(8020\)(\d{11})\d?\(3900\)(\d+)/);
  if (!numero && barras) numero = barras[1];
  const total = barras ? Number(barras[2]) : null;

  // Después del código de barras: "59.000 983", días, lectura actual, lectura anterior…
  let consumo: number | null = null;
  let lecturas: FacturaLeida['lecturas'] = null;
  const tras = barras ? t.slice(t.indexOf(barras[0]) + barras[0].length) : t;
  const c = tras.match(/^\s*(\d+)\.000 /m);
  if (c) consumo = Number(c[1]);
  const l = tras.match(/^\s*\d+\.000 [\d.]+\n\d+\n(\d+)\n(\d+)\n/);
  if (l) {
    lecturas = { actual: Number(l[1]), anterior: Number(l[2]) };
    if (consumo === null) consumo = lecturas.actual - lecturas.anterior;
  }
  if (consumo === null) avisos.push('No se encontraron los m³ facturados.');

  // Valores del periodo: "$acueducto $alcantarillado $otros" en una sola línea.
  const comp = tras.match(/\$([\d.]+,\d{2}) \$([\d.]+,\d{2}) \$(-?[\d.,]+)/);
  const componentes: Record<string, number> = {};
  let valorMes: number | null = null;
  const intereses = dinero(t.match(/I-intereses de mora (\$-?[\d.,]+)/i)?.[1] ?? '0');
  const aseo = dinero(t.match(/\n[^\n]*ASEO[^\n$]*(\$[\d.,]+)/i)?.[1] ?? '0');
  if (comp) {
    componentes.acueducto = dinero(comp[1]);
    componentes.alcantarillado = dinero(comp[2]);
    const otros = dinero(comp[3]);
    if (intereses) componentes.intereses = intereses;
    const ajuste = Math.round((otros - intereses) * 100) / 100;
    if (ajuste) componentes.ajustes = ajuste;
    valorMes = Math.round(componentes.acueducto + componentes.alcantarillado + otros);
    if (total !== null && Math.abs(total - valorMes) <= 10) {
      // Diferencia de centavos: manda el total impreso y queda en «ajustes».
      const dif = total - valorMes;
      if (dif) componentes.ajustes = Math.round(((componentes.ajustes ?? 0) + dif) * 100) / 100;
      valorMes = total;
    } else if (total !== null) {
      avisos.push(`El total a pagar (${total}) no coincide con los cargos del periodo (${valorMes}): puede traer saldo anterior.`);
    }
  } else {
    avisos.push('No se encontró el desglose de acueducto y alcantarillado.');
    valorMes = total;
  }
  if (aseo) componentes.aseo = aseo;

  return {
    proveedor: 'EAAB',
    numero_cuenta: cuenta,
    numero_factura: numero,
    periodo_desde: desde,
    periodo_hasta: hasta,
    fecha_vencimiento: vence,
    consumo,
    valor_mes: valorMes,
    total_a_pagar: total,
    saldo_anterior: total !== null && valorMes !== null ? total - valorMes : 0,
    componentes,
    intereses,
    aseo,
    lecturas,
    avisos,
  };
}

// ---------------------------------------------------------------------------
// Vanti
// ---------------------------------------------------------------------------
function leerVanti(t: string): FacturaLeida {
  const avisos: string[] = [];
  const numero = t.match(/Factura No\. (\S+)/)?.[1] ?? null;

  let desde: string | null = null;
  let hasta: string | null = null;
  const lect = Array.from(t.matchAll(/(\d{1,2}) ([A-Za-z]{3})\. (\d{4}) (\d+) (REAL|ESTIMAD\w*)/g));
  let lecturas: FacturaLeida['lecturas'] = null;
  if (lect.length >= 2 && mes(lect[0][2]) && mes(lect[1][2])) {
    // Vanti imprime la fecha de la lectura anterior: el consumo empieza al día siguiente.
    const d0 = new Date(Date.UTC(Number(lect[0][3]), mes(lect[0][2])! - 1, Number(lect[0][1]) + 1));
    desde = d0.toISOString().slice(0, 10);
    hasta = fecha(lect[1][3], mes(lect[1][2])!, lect[1][1]);
    lecturas = { anterior: Number(lect[0][4]), actual: Number(lect[1][4]) };
  } else avisos.push('No se encontró el periodo facturado.');

  const consumo = Number(t.match(/CONSUMO GAS (\d+)\s*M3/i)?.[1] ?? NaN);
  const barras = t.match(/\(8020\)\d+\(3900\)(\d+)/);
  const total = barras ? Number(barras[1]) : null;

  // "$118.940,00\n$0,00\n$6.577.157,71 $6.696.097,71" = mes, ?, deuda o financiación, total.
  const bloque = t.match(/\$([\d.]+,\d{2})\n\$([\d.]+,\d{2})\n\$([\d.]+,\d{2}) \$([\d.]+,\d{2})/);
  // La financiación vencida o deuda anterior no es del periodo: queda como saldo anterior.
  const componentes: Record<string, number> = {};
  let valorMes: number | null = total;
  let saldoAnterior = 0;
  if (bloque) {
    valorMes = dinero(bloque[1]);
    saldoAnterior = dinero(bloque[3]);
  }
  const intereses = dinero(t.match(/Intereses Moratorios[^\n]* (-?[\d.]+,\d{2})\n/)?.[1] ?? '0');
  if (intereses) componentes.intereses = intereses;
  if (!bloque && total !== null) avisos.push('Cupón sin detalle: se toma el total a pagar como valor del mes.');

  return {
    proveedor: 'VANTI',
    numero_cuenta: '64211690',
    numero_factura: numero,
    periodo_desde: desde,
    periodo_hasta: hasta,
    fecha_vencimiento: null,
    consumo: Number.isNaN(consumo) ? (lecturas ? lecturas.actual - lecturas.anterior : null) : consumo,
    valor_mes: valorMes,
    total_a_pagar: total,
    saldo_anterior: saldoAnterior,
    componentes,
    intereses,
    aseo: 0,
    lecturas,
    avisos,
  };
}

/** Reconoce la empresa por el texto y extrae los datos. `null` si no es una factura conocida. */
export function leerFactura(textoPdf: string): FacturaLeida | null {
  const t = normalizar(textoPdf);
  if (/0521937-7/.test(t) && /enel|kWh/i.test(t)) return leerEnel(t);
  if (/11527301/.test(t) && /(BIMESTRAL|acueducto|alcantarillado|\(415\)7707200485271)/i.test(t)) return leerEaab(t);
  if (/64211690/.test(t) && /(vanti|gas|\(415\)7709998026025)/i.test(t)) return leerVanti(t);
  return null;
}
