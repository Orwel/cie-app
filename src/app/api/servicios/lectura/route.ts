import { NextResponse } from 'next/server';
import { archivo, autenticar, error, guardarFoto, numero, periodoValido, registrar, texto } from '@/lib/servicios/servidor';
import { lecturaAnterior, lecturaVigente, vigentes } from '@/lib/servicios/calculo';
import type { Lectura, OrigenAnterior } from '@/lib/servicios/tipos';

export const dynamic = 'force-dynamic';

/**
 * Registra la lectura de un submedidor para un mes (multipart).
 * La lectura anterior la pone el servidor (último mes registrado o lectura
 * inicial del submedidor). Solo si no hay ninguna se acepta la que se escriba.
 */
export async function POST(request: Request) {
  const s = autenticar(request, 'captura');
  if (s instanceof NextResponse) return s;

  try {
    const fd = await request.formData();
    const datos = await s.store.leerTodo();

    const reemplazaId = texto(fd, 'reemplaza_id');
    const motivo = texto(fd, 'motivo_correccion');
    const vieja = reemplazaId ? datos.lecturas.find((l) => l.id === reemplazaId) : null;
    if (reemplazaId) {
      if (!vieja) return error('La lectura a corregir no existe.');
      if (!vigentes(datos.lecturas).some((l) => l.id === reemplazaId)) return error('Esa lectura ya fue corregida: corrige la versión vigente.', 409);
      if (!motivo) return error('Escribe el motivo de la corrección.');
    }

    const sub = datos.submedidores.find((m) => m.id === (vieja?.submedidor_id ?? texto(fd, 'submedidor_id')));
    const periodo = vieja?.periodo ?? texto(fd, 'periodo');
    if (!sub) return error('Submedidor desconocido.');
    if (!periodoValido(periodo)) return error('Mes inválido.');
    if (!vieja && lecturaVigente(datos, sub.id, periodo)) {
      return error(`Ya hay una lectura de «${sub.nombre}» para este mes. Si algo quedó mal, usa «Corregir».`, 409);
    }

    const actual = numero(fd, 'lectura_actual');
    if (actual === null || Number.isNaN(actual) || actual < 0) return error('Escribe la lectura actual.');

    // Lectura anterior: la decide el servidor.
    const previa = lecturaAnterior(datos, sub, periodo);
    let anterior: number;
    let origen: OrigenAnterior;
    const manual = numero(fd, 'lectura_anterior');
    if (previa) {
      anterior = previa.valor;
      origen = previa.origen;
    } else if (vieja && vieja.lectura_anterior_origen === 'MANUAL' && manual === null) {
      anterior = vieja.lectura_anterior;
      origen = 'MANUAL';
    } else {
      if (manual === null || Number.isNaN(manual) || manual < 0) {
        return error('Es la primera lectura de este submedidor: escribe también la lectura del mes anterior.');
      }
      anterior = manual;
      origen = 'MANUAL';
    }
    if (actual < anterior) {
      return error(`La lectura actual (${actual}) es menor que la anterior (${anterior}). Revisa el número; si cambiaron el medidor, avisa al administrador.`);
    }

    const foto = archivo(fd, 'foto');
    if (!foto && !vieja) return error('Falta la foto del submedidor.');
    const guardada = foto ? await guardarFoto(s, foto, `lecturas/${periodo.slice(0, 7)}/${sub.id.slice(0, 8)}`) : null;

    const fila = {
      submedidor_id: sub.id,
      periodo,
      lectura_anterior: anterior,
      lectura_anterior_origen: origen,
      lectura_actual: actual,
      foto_path: guardada?.ruta ?? vieja!.foto_path,
      foto_sha256: guardada?.sha ?? vieja!.foto_sha256,
      foto_tomada_en: guardada ? texto(fd, 'foto_tomada_en') : vieja!.foto_tomada_en,
      notas: texto(fd, 'notas'),
      reemplaza_id: vieja?.id ?? null,
      motivo_correccion: vieja ? motivo : null,
    };
    const nueva = await registrar<Lectura>(s, 'sp_lecturas', fila, vieja ? 'CORREGIR' : 'CREAR', vieja ?? null);
    return NextResponse.json({ lectura: nueva }, { status: 201 });
  } catch (e) {
    return error(e instanceof Error ? e.message : 'Error', 500);
  }
}
