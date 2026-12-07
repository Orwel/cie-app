import { NextResponse } from 'next/server';
import { error, sesionPublica } from '@/lib/servicios/servidor';
import { fechaDeLectura, vigentes } from '@/lib/servicios/calculo';

export const dynamic = 'force-dynamic';

/**
 * Lo mínimo para subir la foto de un contador sin PIN: qué contadores hay, cómo
 * leerlos y la última lectura (fecha y número). Sin valores en pesos ni facturas.
 */
export async function GET(request: Request) {
  const s = sesionPublica(request);
  if (s instanceof NextResponse) return s;
  try {
    const datos = await s.store.leerTodo();
    const lecturas = vigentes(datos.lecturas);
    const contadores = [...datos.submedidores]
      .sort((a, b) => a.orden - b.orden)
      .map((m) => {
        const cuenta = datos.cuentas.find((c) => c.id === m.cuenta_id);
        const ultima = lecturas
          .filter((l) => l.submedidor_id === m.id)
          .map((l) => ({ fecha: fechaDeLectura(l), valor: l.lectura_actual }))
          .sort((a, b) => a.fecha.localeCompare(b.fecha))
          .pop();
        return {
          id: m.id,
          nombre: m.nombre,
          serial: m.serial,
          servicio: cuenta?.servicio ?? null,
          unidad: cuenta?.unidad ?? '',
          instrucciones: m.instrucciones,
          // Cuándo tomar la foto: el día en que la empresa lee su medidor.
          cuando: cuenta?.servicio === 'AGUA' ? 'Cada dos meses, hacia el día 10 (lectura del Acueducto).' : 'Cada mes, hacia el día 17 (lectura de Enel).',
          quien: m.arrendatario_id ? datos.arrendatarios.find((a) => a.id === m.arrendatario_id)?.local ?? 'Local' : 'Propietario',
          ultima: ultima ?? (m.lectura_inicial !== null && m.lectura_inicial_fecha ? { fecha: m.lectura_inicial_fecha, valor: m.lectura_inicial } : null),
        };
      });
    return NextResponse.json({ modo: s.store.modo, contadores });
  } catch (e) {
    return error(e instanceof Error ? e.message : 'Error', 500);
  }
}
