'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Auditoria, Datos } from '@/lib/servicios/tipos';

/** El PIN queda guardado en el teléfono para no pedirlo cada mes. */
const CLAVE_PIN = 'servicios.pin';
const CLAVE_NOMBRE = 'servicios.nombre';

export interface Respuesta {
  rol: 'captura' | 'admin';
  modo: 'supabase' | 'local';
  datos: Datos;
  fotos: Record<string, string>;
  auditoria: Auditoria[];
}

export function useSesion() {
  const [pin, setPinState] = useState<string | null>(null);
  const [nombre, setNombreState] = useState('');
  const [listo, setListo] = useState(false);
  useEffect(() => {
    setPinState(localStorage.getItem(CLAVE_PIN));
    setNombreState(localStorage.getItem(CLAVE_NOMBRE) ?? '');
    setListo(true);
  }, []);
  const setPin = useCallback((p: string | null) => {
    if (p) localStorage.setItem(CLAVE_PIN, p);
    else localStorage.removeItem(CLAVE_PIN);
    setPinState(p);
  }, []);
  const setNombre = useCallback((n: string) => {
    localStorage.setItem(CLAVE_NOMBRE, n);
    setNombreState(n);
  }, []);
  return { pin, setPin, nombre, setNombre, listo };
}

export async function api<T>(pin: string, nombre: string, url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { ...(init.headers ?? {}), 'x-pin': pin, 'x-nombre': encodeURIComponent(nombre) },
    cache: 'no-store',
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(json.error ?? `Error ${res.status}`) as Error & { status?: number };
    e.status = res.status;
    throw e;
  }
  return json as T;
}

/**
 * Reduce la foto (máx. 2200 px) y le agrega abajo una franja con la fecha y hora
 * de la toma y lo que es, sin tapar nada de la imagen. Los PDF pasan tal cual.
 */
export async function prepararFoto(archivo: File, etiqueta: string): Promise<{ archivo: File; tomadaEn: string }> {
  const tomadaEn = new Date(archivo.lastModified || Date.now()).toISOString();
  if (archivo.type === 'application/pdf') return { archivo, tomadaEn };

  const bitmap = await createImageBitmap(archivo).catch(() => null);
  if (!bitmap) return { archivo, tomadaEn };
  const MAX = 2200;
  const escala = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * escala);
  const h = Math.round(bitmap.height * escala);
  const franja = Math.max(56, Math.round(w * 0.06));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h + franja;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0, w, h);
  ctx.fillStyle = '#0e0f13';
  ctx.fillRect(0, h, w, franja);
  ctx.fillStyle = '#f2a541';
  ctx.font = `600 ${Math.round(franja * 0.42)}px system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  const cuando = new Date(tomadaEn).toLocaleString('es-CO', {
    timeZone: 'America/Bogota', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
  ctx.fillText(`${cuando} · ${etiqueta}`.slice(0, 120), Math.round(franja * 0.3), h + franja / 2, w - franja * 0.6);

  const blob: Blob = await new Promise((ok, mal) => canvas.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo procesar la foto'))), 'image/jpeg', 0.85));
  return { archivo: new File([blob], 'foto.jpg', { type: 'image/jpeg', lastModified: archivo.lastModified }), tomadaEn };
}
