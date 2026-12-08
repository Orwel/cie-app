import { NextResponse } from 'next/server';
import { autenticar, error, registrar } from '@/lib/servicios/servidor';
import type { Reparto, ReglaReparto } from '@/lib/servicios/tipos';

export const dynamic = 'force-dynamic';

/**
 * Configuración (solo admin). Todo es inserción: una regla nueva rige desde su
 * mes sin borrar la anterior; un submedidor nuevo se suma a la cuenta.
 *   { tipo: 'regla', cuenta_id, vigente_desde, regla: { resto, aseo, fijos, remanente }, nota }
 *   { tipo: 'submedidor', cuenta_id, nombre, arrendatario_id, serial, lectura_inicial }
 */
export async function POST(request: Request) {
  const s = autenticar(request, 'admin');
  if (s instanceof NextResponse) return s;

  try {
    const body = await request.json();
    const datos = await s.store.leerTodo();
    const cuenta = datos.cuentas.find((c) => c.id === body.cuenta_id);
    if (!cuenta) return error('Cuenta desconocida.');
    const ids = new Set(datos.arrendatarios.map((a) => a.id));

    if (body.tipo === 'regla') {
      if (!/^\d{4}-\d{2}-01$/.test(body.vigente_desde ?? '')) return error('Mes de vigencia inválido.');
      const r = body.regla as ReglaReparto;
      const repartoOk = (x: Reparto) =>
        x === 'PROPIETARIO' || x === 'PROPORCIONAL' || x === 'IGUAL' ||
        (typeof x === 'object' && x !== null && Object.entries(x).every(([k, v]) => ids.has(k) && Number(v) >= 0 && Number(v) <= 100) &&
          Object.values(x).reduce((a, b) => a + Number(b), 0) <= 100);
      if (!r || !(r.resto === 'PROPIETARIO' || ids.has(r.resto))) return error('Elige de quién es el consumo que no mide ningún submedidor.');
      if (!repartoOk(r.fijos) || !repartoOk(r.remanente) || !repartoOk(r.aseo ?? {}) || typeof r.aseo !== 'object') {
        return error('Regla inválida: los porcentajes van de 0 a 100 y no pueden sumar más de 100.');
      }
      const componentes = r.componentes ?? {};
      if (typeof componentes !== 'object' || !Object.entries(componentes).every(([k, v]) => /^[a-z_]{1,30}$/.test(k) && repartoOk(v))) {
        return error('Regla inválida en los componentes de la factura.');
      }
      const nueva = await registrar(s, 'sp_reglas', {
        cuenta_id: cuenta.id,
        vigente_desde: body.vigente_desde,
        regla: { resto: r.resto, aseo: r.aseo, fijos: r.fijos, remanente: r.remanente, ...(Object.keys(componentes).length ? { componentes } : {}) },
        nota: typeof body.nota === 'string' ? body.nota.slice(0, 300) : null,
      }, 'CONFIGURAR');
      return NextResponse.json({ regla: nueva }, { status: 201 });
    }

    if (body.tipo === 'submedidor') {
      const nombre = String(body.nombre ?? '').trim();
      if (!nombre) return error('Escribe el nombre del submedidor.');
      if (body.arrendatario_id && !ids.has(body.arrendatario_id)) return error('Arrendatario desconocido.');
      const inicial = body.lectura_inicial === '' || body.lectura_inicial == null ? null : Number(body.lectura_inicial);
      if (inicial !== null && (!Number.isFinite(inicial) || inicial < 0)) return error('Lectura inicial inválida.');
      const nuevo = await s.store.insertar<{ id: string }>('sp_submedidores', {
        cuenta_id: cuenta.id,
        nombre: nombre.slice(0, 100),
        arrendatario_id: body.arrendatario_id || null,
        serial: body.serial ? String(body.serial).slice(0, 60) : null,
        lectura_inicial: inicial,
        lectura_inicial_fecha: /^\d{4}-\d{2}-\d{2}$/.test(body.lectura_inicial_fecha ?? '') ? body.lectura_inicial_fecha : null,
        instrucciones: body.instrucciones ? String(body.instrucciones).slice(0, 300) : null,
        orden: datos.submedidores.filter((m) => m.cuenta_id === cuenta.id).length + 1,
      });
      await s.store.insertar('sp_auditoria', {
        actor: s.actor, accion: 'CONFIGURAR', tabla: 'sp_submedidores', registro_id: nuevo.id, antes: null, despues: nuevo, user_agent: s.userAgent,
      });
      return NextResponse.json({ submedidor: nuevo }, { status: 201 });
    }

    return error('Tipo de configuración desconocido.');
  } catch (e) {
    return error(e instanceof Error ? e.message : 'Error', 500);
  }
}
