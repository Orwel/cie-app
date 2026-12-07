import { NextResponse } from 'next/server';
import { archivo, autenticar, error, fechaValida, guardarFoto, numero, periodoValido, registrar, sesionPublica, texto } from '@/lib/servicios/servidor';
import { fechaBogota, fechaDeLectura, lecturaAnterior, vigentes } from '@/lib/servicios/calculo';
import type { Lectura, OrigenAnterior } from '@/lib/servicios/tipos';

export const dynamic = 'force-dynamic';

/**
 * Registra la lectura de un submedidor para un mes (multipart).
 * La lectura anterior la pone el servidor (último mes registrado o lectura
 * inicial del submedidor). Solo si no hay ninguna se acepta la que se escriba.
 *
 * Sin PIN (cualquiera: la arrendataria con la luz, el propietario con el agua) se
 * puede subir una lectura nueva con su foto; corregir exige PIN.
 * `fecha_lectura` (AAAA-MM-DD): día de la foto; con ella el cálculo cuadra el
 * consumo con el periodo de cada factura.
 */
export async function POST(request: Request) {
  const s = request.headers.get('x-pin') ? autenticar(request, 'captura') : sesionPublica(request);
  if (s instanceof NextResponse) return s;

  try {
    const fd = await request.formData();
    const datos = await s.store.leerTodo();

    const reemplazaId = texto(fd, 'reemplaza_id');
    const motivo = texto(fd, 'motivo_correccion');
    const vieja = reemplazaId ? datos.lecturas.find((l) => l.id === reemplazaId) : null;
    if (reemplazaId && s.rol === 'publico') return error('Para corregir una lectura entra con PIN.', 403);
    if (reemplazaId) {
      if (!vieja) return error('La lectura a corregir no existe.');
      if (!vigentes(datos.lecturas).some((l) => l.id === reemplazaId)) return error('Esa lectura ya fue corregida: corrige la versión vigente.', 409);
      if (!motivo) return error('Escribe el motivo de la corrección.');
    }

    const sub = datos.submedidores.find((m) => m.id === (vieja?.submedidor_id ?? texto(fd, 'submedidor_id')));
    const hoy = fechaBogota(new Date().toISOString());
    const tomada = texto(fd, 'foto_tomada_en');
    const fechaLectura = texto(fd, 'fecha_lectura') ?? vieja?.fecha_lectura ?? (tomada && !Number.isNaN(Date.parse(tomada)) ? fechaBogota(tomada) : hoy);
    if (!fechaValida(fechaLectura) || fechaLectura > hoy) return error('La fecha de la lectura no es válida.');
    if (s.rol === 'publico' && fechaLectura < fechaBogota(new Date(Date.now() - 45 * 86_400_000).toISOString())) {
      return error('La foto es de hace más de 45 días: toma una foto nueva del contador.');
    }
    const periodo = vieja?.periodo ?? texto(fd, 'periodo') ?? `${fechaLectura.slice(0, 7)}-01`;
    if (!sub) return error('Submedidor desconocido.');
    if (!periodoValido(periodo)) return error('Mes inválido.');
    // Varias lecturas en un mes están bien (cada una con su fecha); dos el mismo día, no.
    if (!vieja && vigentes(datos.lecturas).some((l) => l.submedidor_id === sub.id && fechaDeLectura(l) === fechaLectura)) {
      return error(`Ya hay una lectura de «${sub.nombre}» del ${fechaLectura}. Si algo quedó mal, usa «Corregir».`, 409);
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
      fecha_lectura: fechaLectura,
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
