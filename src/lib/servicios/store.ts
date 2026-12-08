/**
 * Almacén del módulo de servicios. Solo sabe insertar y leer: no hay update ni
 * delete, igual que en la base (los triggers de la migración 003 los rechazan).
 *
 * - Producción: Supabase con la service role key (SUPABASE_SERVICE_ROLE_KEY),
 *   bucket privado `servicios-evidencia`.
 * - Desarrollo sin esa llave: un archivo JSON en .servicios-local/ (no se sube a git).
 */
import { createHash, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SEMILLA } from './semilla';
import type { Datos } from './tipos';

export const BUCKET = 'servicios-evidencia';

export type Tabla =
  | 'sp_arrendatarios'
  | 'sp_cuentas'
  | 'sp_submedidores'
  | 'sp_reglas'
  | 'sp_facturas'
  | 'sp_lecturas'
  | 'sp_pagos'
  | 'sp_auditoria';

export interface Store {
  modo: 'supabase' | 'local';
  insertar<T>(tabla: Tabla, fila: Record<string, unknown>): Promise<T>;
  leerTodo(): Promise<Datos>;
  auditoria(limite: number): Promise<unknown[]>;
  subir(ruta: string, bytes: Buffer, tipo: string): Promise<void>;
  firmar(rutas: string[]): Promise<Record<string, string>>;
}

const TABLAS_DATOS: Record<keyof Datos, Tabla> = {
  arrendatarios: 'sp_arrendatarios',
  cuentas: 'sp_cuentas',
  submedidores: 'sp_submedidores',
  reglas: 'sp_reglas',
  facturas: 'sp_facturas',
  lecturas: 'sp_lecturas',
  pagos: 'sp_pagos',
};

// Postgres devuelve numeric como texto: se pasan a número para el cálculo.
const NUMERICOS = new Set([
  'valor_total', 'consumo_total', 'valor_unitario', 'cargos_fijos', 'aseo',
  'lectura_anterior', 'lectura_actual', 'lectura_inicial', 'valor', 'total_a_pagar', 'saldo_anterior',
]);
function normalizar<T>(fila: Record<string, unknown>): T {
  const out: Record<string, unknown> = { ...fila };
  for (const k of Object.keys(out)) if (NUMERICOS.has(k) && out[k] !== null && out[k] !== undefined) out[k] = Number(out[k]);
  return out as T;
}

// ---------------------------------------------------------------------------
function storeSupabase(url: string, llave: string): Store {
  const db: SupabaseClient = createClient(url, llave, { auth: { persistSession: false } });
  return {
    modo: 'supabase',
    async insertar<T>(tabla: Tabla, fila: Record<string, unknown>) {
      const { data, error } = await db.from(tabla).insert(fila).select().single();
      if (error) throw new Error(error.message);
      return normalizar<T>(data);
    },
    async leerTodo() {
      const entradas = await Promise.all(
        (Object.entries(TABLAS_DATOS) as [keyof Datos, Tabla][]).map(async ([clave, tabla]) => {
          const { data, error } = await db.from(tabla).select('*').limit(10000);
          if (error) throw new Error(`${tabla}: ${error.message}`);
          return [clave, (data ?? []).map((f) => normalizar(f))] as const;
        })
      );
      return Object.fromEntries(entradas) as unknown as Datos;
    },
    async auditoria(limite) {
      const { data, error } = await db.from('sp_auditoria').select('*').order('en', { ascending: false }).limit(limite);
      if (error) throw new Error(error.message);
      return data ?? [];
    },
    async subir(ruta, bytes, tipo) {
      const { error } = await db.storage.from(BUCKET).upload(ruta, bytes, { contentType: tipo, upsert: false });
      if (error) throw new Error(`No se pudo guardar la foto: ${error.message}`);
    },
    async firmar(rutas) {
      if (!rutas.length) return {};
      const { data, error } = await db.storage.from(BUCKET).createSignedUrls(rutas, 60 * 60);
      if (error) throw new Error(error.message);
      return Object.fromEntries((data ?? []).filter((d) => d.path && d.signedUrl).map((d) => [d.path as string, d.signedUrl]));
    },
  };
}

// ---------------------------------------------------------------------------
export const DIR_LOCAL = path.join(process.cwd(), '.servicios-local');
const ARCHIVO_DB = path.join(DIR_LOCAL, 'db.json');

type DbLocal = Datos & { auditoria: Record<string, unknown>[] };

async function leerLocal(): Promise<DbLocal> {
  try {
    return JSON.parse(await fs.readFile(ARCHIVO_DB, 'utf8'));
  } catch {
    return { ...structuredClone(SEMILLA), auditoria: [] };
  }
}

let cola: Promise<unknown> = Promise.resolve();
function storeLocal(): Store {
  return {
    modo: 'local',
    insertar<T>(tabla: Tabla, fila: Record<string, unknown>) {
      const op = cola.then(async () => {
        const db = await leerLocal();
        const clave = tabla === 'sp_auditoria' ? 'auditoria' : (Object.entries(TABLAS_DATOS).find(([, t]) => t === tabla)![0] as keyof Datos);
        const lista = db[clave] as unknown as Record<string, unknown>[];
        const ahora = new Date().toISOString();
        const nueva: Record<string, unknown> =
          tabla === 'sp_auditoria'
            ? { id: lista.length + 1, en: ahora, ...fila }
            : { id: randomUUID(), registrado_en: ahora, creado_en: ahora, ...fila };
        if (tabla !== 'sp_auditoria' && nueva.reemplaza_id && lista.some((f) => f.reemplaza_id === nueva.reemplaza_id)) {
          throw new Error('duplicate key value violates unique constraint (ya fue corregido)');
        }
        lista.push(nueva);
        await fs.mkdir(DIR_LOCAL, { recursive: true });
        await fs.writeFile(ARCHIVO_DB, JSON.stringify(db, null, 2));
        return normalizar<T>(nueva);
      });
      cola = op.catch(() => undefined);
      return op;
    },
    async leerTodo() {
      const { auditoria: _a, ...datos } = await leerLocal();
      return datos;
    },
    async auditoria(limite) {
      const db = await leerLocal();
      return [...db.auditoria].reverse().slice(0, limite);
    },
    async subir(ruta, bytes) {
      const destino = path.join(DIR_LOCAL, 'archivos', ruta);
      await fs.mkdir(path.dirname(destino), { recursive: true });
      await fs.writeFile(destino, bytes, { flag: 'wx' });
    },
    async firmar(rutas) {
      return Object.fromEntries(rutas.map((r) => [r, `/api/servicios/archivo-local?ruta=${encodeURIComponent(r)}`]));
    },
  };
}

// ---------------------------------------------------------------------------
export function obtenerStore(): Store | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && llave && process.env.SERVICIOS_STORE !== 'local') return storeSupabase(url, llave);
  if (process.env.NODE_ENV !== 'production') return storeLocal();
  return null;
}

export const sha256 = (b: Buffer) => createHash('sha256').update(b).digest('hex');
