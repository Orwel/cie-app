/**
 * Lofts publicados en Airbnb. Datos tomados de las publicaciones (dic 2026).
 * Cuando exista el panel de administración, esto pasa a la tabla `airbnbs` de Supabase
 * (ver supabase/migrations/002_limpieza_airbnbs.sql).
 */
export type Cama = 'doble' | 'semidoble' | 'camarote';

export interface Airbnb {
  /** Código corto que usa el equipo: "401", "303"… */
  codigo: string;
  titulo: string;
  piso: number | null;
  airbnbId: string;
  cama: Cama;
  /** Medida de la ropa de cama en cm (dato de la etiqueta). */
  medida: 140 | 120 | null;
  huespedes: number;
  banos: number;
  balcon: boolean;
  calificacion: number | null;
  resenas: number;
  descripcion: string;
  destacados: string[];
  favorito?: boolean;
}

export const AIRBNBS: Airbnb[] = [
  {
    codigo: '401',
    titulo: 'Central, Zona T, con balcón',
    piso: 4,
    airbnbId: '1374832663542030937',
    cama: 'semidoble',
    medida: 120,
    huespedes: 2,
    banos: 1,
    balcon: true,
    calificacion: 4.75,
    resenas: 4,
    descripcion:
      'Loft en un edificio antiguo remodelado, cerca de la Zona T, centros comerciales, restaurantes y universidades. Balcón privado, cocina y zona de trabajo.',
    destacados: ['Balcón privado', 'Limpieza 5,0', 'Ubicación 5,0'],
  },
  {
    codigo: '403',
    titulo: 'Vibrante, céntrico y acogedor',
    piso: 4,
    airbnbId: '1374828475111138717',
    cama: 'doble',
    medida: 140,
    huespedes: 2,
    banos: 1,
    balcon: false,
    calificacion: 5,
    resenas: 8,
    descripcion:
      'Loft insonorizado y tranquilo a 5 minutos de Atlantis Plaza. Cocina con estufa, microondas, licuadora y cafetera. Ideal para estadías largas.',
    destacados: ['Favorito entre huéspedes', 'Insonorizado', 'Estadías largas'],
    favorito: true,
  },
  {
    codigo: '301',
    titulo: 'Central, Zona T, wifi ultrarrápido, balcón',
    piso: 3,
    airbnbId: '1420603919146297317',
    cama: 'camarote',
    medida: null,
    huespedes: 2,
    banos: 2,
    balcon: true,
    calificacion: 4.83,
    resenas: 6,
    descripcion:
      'Loft remodelado con balcón acogedor, camarote y dos baños. Wifi ultrarrápido y zona de trabajo, cerca de restaurantes y tiendas.',
    destacados: ['Balcón', '2 baños', 'Wifi ultrarrápido'],
  },
  {
    codigo: '303',
    titulo: 'Central, básico y económico',
    piso: 3,
    airbnbId: '1385462085011542494',
    cama: 'doble',
    medida: 140,
    huespedes: 2,
    banos: 1,
    balcon: false,
    calificacion: 5,
    resenas: 4,
    descripcion:
      'Loft sencillo con cocina equipada y estufa de 4 puestos. Cambio semanal de sábanas y toallas para estadías largas.',
    destacados: ['Fotos fieles', 'Cocina equipada', 'Cambio semanal de ropa de cama'],
  },
  {
    codigo: 'Céntrico',
    titulo: 'Céntrico, acogedor e iluminado',
    piso: null,
    airbnbId: '1392220537293371648',
    cama: 'doble',
    medida: null,
    huespedes: 2,
    banos: 1,
    balcon: false,
    calificacion: 5,
    resenas: 3,
    descripcion:
      'Loft iluminado y funcional cerca de la Zona T. Cocina pequeña con estufa y cafetera, espacio para comer para dos.',
    destacados: ['Iluminado', 'Cocina', 'Buen precio'],
  },
];

export const ANFITRIONA = {
  nombre: 'María Antonia',
  calificacion: 4.86,
  resenas: 29,
  respuesta: 'Responde en menos de una hora',
};

export function airbnbUrl(id: string) {
  return `https://www.airbnb.com.co/rooms/${id}`;
}

export function nombreCama(a: Pick<Airbnb, 'cama' | 'medida'>) {
  if (a.cama === 'camarote') return 'Camarote';
  const base = a.cama === 'doble' ? 'Doble' : 'Semidoble';
  return a.medida ? `${base} · ${a.medida}` : base;
}

export function buscarAirbnb(texto: string): Airbnb | undefined {
  const t = texto.trim().toLowerCase();
  if (!t) return undefined;
  return AIRBNBS.find(
    (a) => t === a.codigo.toLowerCase() || t.startsWith(a.codigo.toLowerCase() + ' ') || t.includes(a.titulo.toLowerCase())
  );
}

/** Ruta pública de cada loft: «401» → «401», «Céntrico» → «centrico». */
export function slugLoft(a: Pick<Airbnb, 'codigo'>) {
  return a.codigo
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
}

export function buscarLoftPorSlug(slug: string) {
  return AIRBNBS.find((a) => slugLoft(a) === slug);
}
