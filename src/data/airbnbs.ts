/**
 * Lofts publicados en Airbnb por María Antonia (perfil 485943252).
 * Aquí van los datos que no cambian (código, camas, balcón). Fotos, título,
 * calificación y reseñas se leen en vivo de Airbnb (ver src/lib/airbnb-live.ts)
 * y, si Airbnb no responde, de la copia en airbnbs-snapshot.json.
 */
export type Cama = 'doble' | 'semidoble' | 'camarote' | 'dos-camas' | null;

export interface Airbnb {
  /** Código corto que usa el equipo: "401", "303"… */
  codigo: string;
  airbnbId: string;
  piso: number | null;
  zona: string;
  cama: Cama;
  /** Medida de la ropa de cama en cm (dato de la etiqueta), si se conoce. */
  medida: 140 | 120 | null;
  banos: number;
  balcon: boolean;
  wifiRapido: boolean;
  destacados: string[];
}

export const HOST_ID = '485943252';

export const AIRBNBS: Airbnb[] = [
  { codigo: '401', airbnbId: '1374832663542030937', piso: 4, zona: 'Chapinero · Zona T', cama: 'semidoble', medida: 120, banos: 1, balcon: true, wifiRapido: false, destacados: ['Balcón privado', 'Limpieza 5,0'] },
  { codigo: '402', airbnbId: '1548794166896700818', piso: 4, zona: 'Chapinero · Zona T', cama: 'semidoble', medida: 120, banos: 1, balcon: true, wifiRapido: true, destacados: ['Balcón', 'Iluminado', 'Wifi ultrarrápido'] },
  { codigo: '403', airbnbId: '1374828475111138717', piso: 4, zona: 'Chapinero · Zona T', cama: 'doble', medida: 140, banos: 1, balcon: false, wifiRapido: false, destacados: ['Favorito entre huéspedes', 'Insonorizado'] },
  { codigo: '405', airbnbId: '1808785652492010215', piso: 4, zona: 'Zona T', cama: 'semidoble', medida: 120, banos: 1, balcon: false, wifiRapido: true, destacados: ['Nuevo', 'Tranquilo', 'Con ascensor'] },
  { codigo: '301', airbnbId: '1420603919146297317', piso: 3, zona: 'Chapinero · Zona T', cama: 'semidoble', medida: 120, banos: 2, balcon: true, wifiRapido: true, destacados: ['Balcón', '2 baños', 'Wifi ultrarrápido'] },
  { codigo: '302', airbnbId: '1548783893237171982', piso: 3, zona: 'Chapinero · Zona T', cama: 'semidoble', medida: 120, banos: 1, balcon: true, wifiRapido: false, destacados: ['Balcón', 'Iluminado'] },
  { codigo: '303', airbnbId: '1385462085011542494', piso: 3, zona: 'Chapinero · Zona T', cama: 'doble', medida: 140, banos: 1, balcon: false, wifiRapido: false, destacados: ['Fotos fieles', 'Estadías largas'] },
  { codigo: '304', airbnbId: '1516193940516400397', piso: 3, zona: 'Unilago · Zona T', cama: 'semidoble', medida: 120, banos: 1, balcon: false, wifiRapido: true, destacados: ['Wifi ultrarrápido', 'Iluminado'] },
  { codigo: 'Céntrico', airbnbId: '1392220537293371648', piso: null, zona: 'Chapinero · Zona T', cama: 'doble', medida: null, banos: 1, balcon: false, wifiRapido: false, destacados: ['Iluminado', 'Buen precio'] },
];

/**
 * Apartamentos que el equipo limpia pero que no están (o no sabemos cuál es) en la
 * vitrina de Airbnb. Solo se usan en el checklist.
 */
export const UNIDADES_SOLO_LIMPIEZA: Pick<Airbnb, 'codigo' | 'cama' | 'medida' | 'balcon'>[] = [
  { codigo: '404', cama: 'doble', medida: 140, balcon: false },
];

export type UnidadLimpieza = Pick<Airbnb, 'codigo' | 'cama' | 'medida' | 'balcon'>;

export const UNIDADES_LIMPIEZA: UnidadLimpieza[] = [...AIRBNBS, ...UNIDADES_SOLO_LIMPIEZA].sort((a, b) =>
  a.codigo.localeCompare(b.codigo)
);

export const ANFITRIONA = {
  nombre: 'María Antonia',
  calificacion: 4.86,
  resenas: 29,
  respuesta: 'Responde en menos de una hora',
};

export function airbnbUrl(id: string) {
  return `https://www.airbnb.com.co/rooms/${id}`;
}

export function nombreCama(a: Pick<Airbnb, 'cama' | 'medida'>, lang: 'es' | 'en' = 'es') {
  const en = lang === 'en';
  switch (a.cama) {
    case 'camarote':
      return en ? 'Bunk bed' : 'Camarote';
    case 'dos-camas':
      return en ? '2 beds' : '2 camas';
    case 'semidoble': {
      const n = en ? 'Small double' : 'Semidoble';
      return a.medida ? `${n} · ${a.medida}` : n;
    }
    case 'doble': {
      const n = en ? 'Double' : 'Doble';
      return a.medida ? `${n} · ${a.medida}` : n;
    }
    default:
      return en ? 'Bed' : 'Cama';
  }
}

export function buscarAirbnb(texto: string): UnidadLimpieza | undefined {
  const t = texto.trim().toLowerCase();
  if (!t) return undefined;
  return UNIDADES_LIMPIEZA.find((a) => t === a.codigo.toLowerCase() || t.startsWith(a.codigo.toLowerCase() + ' '));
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

/** Quita el código que Airbnb pone al inicio del título («403: vibrante…», «402 Balcón…» → «Vibrante…», «Balcón…»). */
export function tituloSinCodigo(a: { codigo: string; titulo: string }) {
  const t = a.titulo.replace(new RegExp(`^${a.codigo}\s*[:·.-]?\s*`, 'i'), '').trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : a.titulo;
}
