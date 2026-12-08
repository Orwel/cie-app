import { NextResponse } from 'next/server';
import { autenticar } from '@/lib/servicios/servidor';
import { vigentes } from '@/lib/servicios/calculo';

export const dynamic = 'force-dynamic';

/**
 * Todo lo que necesita la pantalla: catálogo, facturas, lecturas (con sus
 * versiones), y URLs firmadas de las fotos. El cálculo lo hace el cliente con
 * src/lib/servicios/calculo.ts (aritmética pura, la misma en todas partes).
 *
 * ?periodo=YYYY-MM-01 limita las fotos firmadas a ese mes (pantalla de captura).
 * Pagos y auditoría solo para el administrador.
 */
export async function GET(request: Request) {
  const s = autenticar(request, 'captura');
  if (s instanceof NextResponse) return s;

  try {
    const datos = await s.store.leerTodo();
    const periodo = new URL(request.url).searchParams.get('periodo');
    const admin = s.rol === 'admin';

    const rutas = new Set<string>();
    for (const f of datos.facturas) if (admin || f.periodo === periodo) rutas.add(f.foto_path);
    for (const l of datos.lecturas) if (admin || l.periodo === periodo) rutas.add(l.foto_path);
    if (admin) for (const p of datos.pagos) if (p.foto_path) rutas.add(p.foto_path);
    const fotos = await s.store.firmar(Array.from(rutas));

    return NextResponse.json({
      rol: s.rol,
      modo: s.store.modo,
      datos: admin ? datos : { ...datos, pagos: [] },
      fotos,
      auditoria: admin ? await s.store.auditoria(300) : [],
      resumen: {
        facturas: vigentes(datos.facturas).length,
        lecturas: vigentes(datos.lecturas).length,
      },
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 });
  }
}
