import { NextResponse } from 'next/server';
import { archivo, autenticar, error, fechaValida, guardarFoto, numero, periodoValido, registrar, texto } from '@/lib/servicios/servidor';
import { vigentes } from '@/lib/servicios/calculo';
import type { Pago } from '@/lib/servicios/tipos';

export const dynamic = 'force-dynamic';

/**
 * Registra un pago del arrendatario (multipart, solo admin), con foto del comprobante.
 * Anular = corrección con valor 0 y motivo.
 */
export async function POST(request: Request) {
  const s = autenticar(request, 'admin');
  if (s instanceof NextResponse) return s;

  try {
    const fd = await request.formData();
    const datos = await s.store.leerTodo();

    const reemplazaId = texto(fd, 'reemplaza_id');
    const motivo = texto(fd, 'motivo_correccion');
    const viejo = reemplazaId ? datos.pagos.find((p) => p.id === reemplazaId) : null;
    if (reemplazaId) {
      if (!viejo) return error('El pago a corregir no existe.');
      if (!vigentes(datos.pagos).some((p) => p.id === reemplazaId)) return error('Ese pago ya fue corregido.', 409);
      if (!motivo) return error('Escribe el motivo de la corrección.');
    }

    const arrendatarioId = viejo?.arrendatario_id ?? texto(fd, 'arrendatario_id');
    if (!datos.arrendatarios.some((a) => a.id === arrendatarioId)) return error('Arrendatario desconocido.');
    const tipo = (texto(fd, 'tipo') ?? viejo?.tipo ?? 'ABONO') as Pago['tipo'];
    if (tipo !== 'ABONO' && tipo !== 'PAGO_FACTURA') return error('Tipo de pago inválido.');
    const facturaId = texto(fd, 'factura_id');
    if (tipo === 'PAGO_FACTURA' && !datos.facturas.some((f) => f.id === facturaId)) return error('Elige la factura que pagó.');
    const periodo = texto(fd, 'periodo');
    if (periodo !== null && !periodoValido(periodo)) return error('Mes inválido.');
    const fecha = texto(fd, 'fecha');
    if (!fecha || !fechaValida(fecha)) return error('Escribe la fecha del pago.');
    const valor = numero(fd, 'valor', 'dinero');
    if (valor === null || Number.isNaN(valor) || valor < 0) return error('Escribe el valor pagado.');
    if (valor === 0 && !viejo) return error('El valor debe ser mayor que cero.');

    const foto = archivo(fd, 'foto');
    const guardada = foto ? await guardarFoto(s, foto, `pagos/${fecha.slice(0, 7)}`) : null;

    const fila = {
      arrendatario_id: arrendatarioId,
      tipo,
      factura_id: tipo === 'PAGO_FACTURA' ? facturaId : null,
      periodo,
      fecha,
      valor,
      medio: texto(fd, 'medio'),
      referencia: texto(fd, 'referencia'),
      foto_path: guardada?.ruta ?? viejo?.foto_path ?? null,
      foto_sha256: guardada?.sha ?? viejo?.foto_sha256 ?? null,
      notas: texto(fd, 'notas'),
      reemplaza_id: viejo?.id ?? null,
      motivo_correccion: viejo ? motivo : null,
    };
    const nuevo = await registrar<Pago>(s, 'sp_pagos', fila, viejo ? 'CORREGIR' : 'CREAR', viejo ?? null);
    return NextResponse.json({ pago: nuevo }, { status: 201 });
  } catch (e) {
    return error(e instanceof Error ? e.message : 'Error', 500);
  }
}
