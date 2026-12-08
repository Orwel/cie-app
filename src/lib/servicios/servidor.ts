/**
 * Utilidades de las rutas /api/servicios: acceso por PIN, auditoría y fotos.
 *
 * Roles (variables de entorno del servidor):
 *   SERVICIOS_PIN_CAPTURA  → Álvaro: registra facturas y lecturas, corrige con motivo.
 *   SERVICIOS_PIN_ADMIN    → propietario: todo lo anterior, pagos, configuración, historial.
 * En desarrollo sin esas variables: captura 1234, admin 0000.
 */
import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { obtenerStore, sha256, type Store, type Tabla } from './store';

export type Rol = 'captura' | 'admin';

export interface Sesion {
  /** 'publico': sin PIN, solo puede subir lecturas nuevas (arrendataria, propietario, quien sea). */
  rol: Rol | 'publico' | 'sistema';
  actor: string;
  store: Store;
  userAgent: string | null;
}

const enDesarrollo = process.env.NODE_ENV !== 'production';

function pines() {
  return {
    captura: process.env.SERVICIOS_PIN_CAPTURA || (enDesarrollo ? '1234' : ''),
    admin: process.env.SERVICIOS_PIN_ADMIN || (enDesarrollo ? '0000' : ''),
  };
}

export const error = (mensaje: string, status = 400) => NextResponse.json({ error: mensaje }, { status });

/** Devuelve la sesión o una respuesta de error. `requiere` = rol mínimo. */
export function autenticar(request: Request, requiere: Rol): Sesion | NextResponse {
  const store = obtenerStore();
  if (!store) {
    return error('Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor.', 503);
  }
  const { captura, admin } = pines();
  if (!captura || !admin) {
    return error('Falta configurar SERVICIOS_PIN_CAPTURA y SERVICIOS_PIN_ADMIN en el servidor.', 503);
  }
  const pin = request.headers.get('x-pin') ?? '';
  const rol: Rol | null = pin && pin === admin ? 'admin' : pin && pin === captura ? 'captura' : null;
  if (!rol) return error('PIN incorrecto', 401);
  if (requiere === 'admin' && rol !== 'admin') return error('Esto solo lo puede hacer el administrador.', 403);
  const nombre = decodeURIComponent(request.headers.get('x-nombre') ?? '').trim().slice(0, 60);
  return {
    rol,
    actor: `${rol === 'admin' ? 'admin' : 'captura'}${nombre ? `: ${nombre}` : ''}`,
    store,
    userAgent: request.headers.get('user-agent'),
  };
}

/** Sesión sin PIN: solo para subir lecturas de contadores (cualquiera puede hacerlo, con foto). */
export function sesionPublica(request: Request): Sesion | NextResponse {
  const store = obtenerStore();
  if (!store) return error('Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor.', 503);
  const nombre = decodeURIComponent(request.headers.get('x-nombre') ?? '').trim().slice(0, 60);
  return { rol: 'publico', actor: `público${nombre ? `: ${nombre}` : ''}`, store, userAgent: request.headers.get('user-agent') };
}

/** Sesión de procesos automáticos (correo entrante). */
export function sesionSistema(actor: string): Sesion | null {
  const store = obtenerStore();
  return store ? { rol: 'sistema', actor, store, userAgent: null } : null;
}

/** Inserta la fila y deja constancia en la auditoría. */
export async function registrar<T extends { id: string }>(
  s: Sesion,
  tabla: Tabla,
  fila: Record<string, unknown>,
  accion: 'CREAR' | 'CORREGIR' | 'CONFIGURAR' | 'RECIBIR',
  antes: unknown = null
): Promise<T> {
  const nueva = await s.store.insertar<T>(tabla, { ...fila, registrado_por: s.actor });
  await s.store.insertar('sp_auditoria', {
    actor: s.actor,
    accion,
    tabla,
    registro_id: nueva.id,
    antes,
    despues: nueva,
    user_agent: s.userAgent,
  });
  return nueva;
}

const TIPOS = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
const MAX = 8 * 1024 * 1024;

/** Guarda la foto en el bucket privado. Devuelve ruta y huella SHA-256 del archivo guardado. */
export async function guardarFoto(s: Sesion, archivo: File, carpeta: string): Promise<{ ruta: string; sha: string }> {
  if (!TIPOS.has(archivo.type)) throw new Error('La foto debe ser JPG, PNG, WebP o PDF.');
  if (archivo.size > MAX) throw new Error('La foto pesa más de 8 MB.');
  return guardarBytes(s, Buffer.from(await archivo.arrayBuffer()), archivo.type, carpeta);
}

export async function guardarBytes(s: Sesion, bytes: Buffer, tipo: string, carpeta: string): Promise<{ ruta: string; sha: string }> {
  const ext = tipo === 'application/pdf' ? 'pdf' : (tipo.split('/')[1] ?? 'bin').replace('jpeg', 'jpg');
  const sello = new Date().toISOString().replace(/[:.]/g, '-');
  const ruta = `${carpeta}/${sello}-${randomUUID().slice(0, 8)}.${ext}`;
  await s.store.subir(ruta, bytes, tipo);
  return { ruta, sha: sha256(bytes) };
}

// ---------------------------------------------------------------------------
// Lectura de formularios
// ---------------------------------------------------------------------------
export function texto(fd: FormData, campo: string): string | null {
  const v = fd.get(campo);
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t ? t.slice(0, 500) : null;
}

/**
 * Lee un número escrito a mano.
 * - 'dinero': "245380", "245.380" y "$ 245.380,50" (punto de miles, coma decimal).
 * - 'cantidad' (lecturas, consumos): "1234.5" o "1234,5"; un solo separador, siempre decimal.
 */
export function numero(fd: FormData, campo: string, tipo: 'dinero' | 'cantidad' = 'cantidad'): number | null {
  const t = texto(fd, campo);
  if (t === null) return null;
  let limpio = t.replace(/[\s$]/g, '');
  if (tipo === 'dinero') {
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(limpio)) limpio = limpio.replace(/\./g, '').replace(',', '.');
    else limpio = limpio.replace(',', '.');
  } else {
    limpio = limpio.replace(',', '.');
  }
  if (!/^\d+(\.\d+)?$/.test(limpio)) return NaN;
  return Number(limpio);
}

export function periodoValido(p: string | null): p is string {
  return !!p && /^\d{4}-\d{2}-01$/.test(p);
}

export function fechaValida(p: string | null): boolean {
  return p === null || /^\d{4}-\d{2}-\d{2}$/.test(p);
}

export function archivo(fd: FormData, campo: string): File | null {
  const v = fd.get(campo);
  return v && typeof v === 'object' && 'arrayBuffer' in v && (v as File).size > 0 ? (v as File) : null;
}
