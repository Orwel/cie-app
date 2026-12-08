import { NextResponse } from 'next/server';
import { archivo, autenticar, error, fechaValida, guardarFoto, numero, periodoValido, registrar, texto } from '@/lib/servicios/servidor';
import { facturaVigente, vigentes } from '@/lib/servicios/calculo';
import type { Factura } from '@/lib/servicios/tipos';

export const dynamic = 'force-dynamic';

/**
 * Registra la factura de una cuenta para un mes (multipart).
 * Corrección: manda `reemplaza_id` y `motivo_correccion`; la foto es opcional
 * (si no llega, se conserva la de la versión anterior). Nunca se modifica la fila vieja.
 */
export async function POST(request: Request) {
  const s = autenticar(request, 'captura');
  if (s instanceof NextResponse) return s;

  try {
    const fd = await request.formData();
    const datos = await s.store.leerTodo();

    const reemplazaId = texto(fd, 'reemplaza_id');
    const motivo = texto(fd, 'motivo_correccion');
    const anterior = reemplazaId ? datos.facturas.find((f) => f.id === reemplazaId) : null;
    if (reemplazaId) {
      if (!anterior) return error('La factura a corregir no existe.');
      if (!vigentes(datos.facturas).some((f) => f.id === reemplazaId)) return error('Esa factura ya fue corregida: corrige la versión vigente.', 409);
      if (!motivo) return error('Escribe el motivo de la corrección.');
    }

    const cuentaId = anterior?.cuenta_id ?? texto(fd, 'cuenta_id');
    const periodo = anterior?.periodo ?? texto(fd, 'periodo');
    const cuenta = datos.cuentas.find((c) => c.id === cuentaId);
    if (!cuenta) return error('Cuenta desconocida.');
    if (!periodoValido(periodo)) return error('Mes inválido.');
    if (!anterior && facturaVigente(datos, cuenta.id, periodo)) {
      return error(`Ya hay una factura de ${cuenta.proveedor} para este mes. Si algo quedó mal, usa «Corregir».`, 409);
    }

    const valorTotal = numero(fd, 'valor_total', 'dinero');
    const consumoTotal = numero(fd, 'consumo_total');
    const valorUnitario = numero(fd, 'valor_unitario', 'dinero');
    const fijos = numero(fd, 'cargos_fijos', 'dinero') ?? 0;
    const aseo = numero(fd, 'aseo', 'dinero') ?? 0;
    const desde = texto(fd, 'periodo_desde');
    const hasta = texto(fd, 'periodo_hasta');
    const vence = texto(fd, 'fecha_vencimiento');

    if (valorTotal === null || Number.isNaN(valorTotal) || valorTotal < 0) return error('Escribe el valor total de la factura.');
    if (consumoTotal === null || Number.isNaN(consumoTotal) || consumoTotal < 0) return error(`Escribe el consumo total en ${cuenta.unidad}.`);
    for (const [n, v] of [['valor unitario', valorUnitario], ['cargos fijos', fijos], ['aseo', aseo]] as const) {
      if (v !== null && (Number.isNaN(v) || v < 0)) return error(`El ${n} no es un número válido.`);
    }
    if (fijos + aseo > valorTotal) return error('El aseo más los cargos fijos no pueden superar el total.');
    if (![desde, hasta, vence].every(fechaValida)) return error('Fecha inválida.');

    const foto = archivo(fd, 'foto');
    if (!foto && !anterior) return error('Falta la foto de la factura.');
    const guardada = foto ? await guardarFoto(s, foto, `facturas/${periodo.slice(0, 7)}/${cuenta.numero_cuenta}`) : null;

    const fila = {
      cuenta_id: cuenta.id,
      periodo,
      periodo_desde: desde,
      periodo_hasta: hasta,
      valor_total: valorTotal,
      consumo_total: consumoTotal,
      valor_unitario: valorUnitario,
      cargos_fijos: fijos,
      aseo,
      fecha_vencimiento: vence,
      foto_path: guardada?.ruta ?? anterior!.foto_path,
      foto_sha256: guardada?.sha ?? anterior!.foto_sha256,
      foto_tomada_en: guardada ? texto(fd, 'foto_tomada_en') : anterior!.foto_tomada_en,
      notas: texto(fd, 'notas'),
      reemplaza_id: anterior?.id ?? null,
      motivo_correccion: anterior ? motivo : null,
    };
    const nueva = await registrar<Factura>(s, 'sp_facturas', fila, anterior ? 'CORREGIR' : 'CREAR', anterior ?? null);
    return NextResponse.json({ factura: nueva }, { status: 201 });
  } catch (e) {
    return error(e instanceof Error ? e.message : 'Error', 500);
  }
}
