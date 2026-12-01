import { LAVADORA_PASOS } from './lavadora';

export interface ItemChecklist {
  id: string;
  texto: string;
  /** Solo aparece si el Airbnb tiene balcón. */
  soloBalcon?: boolean;
}

export interface Tutorial {
  titulo: string;
  /** URL del video cuando esté listo (Remotion + ElevenLabs, en preparación). */
  videoUrl?: string;
  puntos: string[];
}

export interface PasoLimpieza {
  id: string;
  titulo: string;
  corto: string;
  descripcion: string;
  /** Pasos que no pueden saltarse: se resaltan en la línea de tiempo. */
  clave?: boolean;
  items: ItemChecklist[];
  aviso?: string;
  tutorial?: Tutorial;
}

export const PASOS_LIMPIEZA: PasoLimpieza[] = [
  {
    id: 'llegada',
    titulo: 'Llegaste: graba cómo encuentras el apartamento',
    corto: 'Llegada',
    descripcion: 'Un video corto (15 a 30 segundos) recorriendo el apartamento tal como lo dejó el huésped.',
    items: [
      { id: 'video-inicial', texto: 'Grabé el estado inicial (puede ser con la cámara del celular)' },
      { id: 'ventanas', texto: 'Abrí ventanas para ventilar' },
    ],
    tutorial: {
      titulo: 'Bienvenida a Cielocanto',
      puntos: [
        'Primero la cama y la lavadora: es lo que más se demora.',
        'Mientras la máquina trabaja, limpias todo lo demás.',
        'La cama nueva siempre debe quedar tendida.',
        'Al final: ambientador, desinfectante y el video final.',
      ],
    },
  },
  {
    id: 'cama-lavar',
    titulo: 'Empieza por la cama y deja la lavadora andando',
    corto: 'Primero la cama: a lavar',
    descripcion:
      'Lavar y secar es lo que más se demora. Si arrancas con eso, la máquina trabaja mientras tú limpias lo demás.',
    clave: true,
    items: [
      { id: 'quitar', texto: 'Quité toda la ropa de cama usada' },
      { id: 'plumon', texto: 'Plumón y cobija a la lavadora' },
      {
        id: 'resto',
        texto: 'Lo demás (sábanas, fundas, protectores): segunda carga, o en remojo con agua y blanqueador si no alcanza el tiempo',
      },
      { id: 'arranco', texto: 'La lavadora quedó andando (WASH en 18, detergente, remojo)' },
    ],
    aviso: 'Nunca llenes la secadora: con mucha ropa no seca y toca repetir. Mejor dos cargas pequeñas que una grande.',
    tutorial: { titulo: 'La lavadora-secadora blanca', puntos: LAVADORA_PASOS.lavado },
  },
  {
    id: 'cama-tender',
    titulo: 'Tiende la cama nueva con lo del casillero',
    corto: 'Tender la cama nueva',
    descripcion:
      'En el armario cada apartamento tiene su casillero con la ropa de cama limpia. Revisa la etiqueta: la cama doble es 140 y la semidoble es 120.',
    clave: true,
    items: [
      { id: 'medida', texto: 'Revisé que la etiqueta coincida con la medida de esta cama' },
      { id: 'protector', texto: 'Protector de colchón' },
      { id: 'sabana', texto: 'Sábana' },
      { id: 'sobresabana', texto: 'Sobresábana' },
      { id: 'duvet', texto: 'Plumón metido dentro del duvet' },
      { id: 'almohadas', texto: '2 almohadas, cada una con su protector y su funda' },
    ],
    aviso: 'La cama nueva SIEMPRE debe quedar tendida, aunque la ropa lavada quede en remojo para la próxima persona.',
    tutorial: {
      titulo: 'Cómo armar la cama',
      puntos: [
        'Protector de colchón',
        'Sábana',
        'Sobresábana',
        'Plumón dentro del duvet',
        'Almohada + protector + funda (x2)',
        'Todo menos el plumón ya está limpio en el casillero.',
      ],
    },
  },
  {
    id: 'general',
    titulo: 'Limpia de arriba a abajo',
    corto: 'De arriba a abajo',
    descripcion: 'Empieza por lo alto (repisas, lámparas) y termina en el piso. Mueve muebles para limpiar debajo.',
    items: [
      { id: 'alto', texto: 'Repisas, lámparas y superficies altas' },
      { id: 'mover-cama', texto: 'Moví la cama y limpié debajo' },
      { id: 'mover-armario', texto: 'Moví el armario y limpié detrás y debajo' },
      { id: 'piso', texto: 'Barrí y trapeé todo el piso' },
    ],
  },
  {
    id: 'cocina',
    titulo: 'Cocina y nevera',
    corto: 'Cocina y nevera',
    descripcion: 'Usa desengrasante en la estufa y desinfectante en las superficies.',
    items: [
      { id: 'debajo-cocina', texto: 'Debajo de la cocina' },
      { id: 'dentro-cocina', texto: 'Dentro de la cocina y gabinetes, con desengrasante' },
      { id: 'superficies', texto: 'Mesones y superficies con desinfectante' },
      { id: 'dentro-nevera', texto: 'Dentro de la nevera (sacar todo y limpiar)' },
      { id: 'debajo-nevera', texto: 'Debajo de la nevera (correrla)' },
    ],
  },
  {
    id: 'bano',
    titulo: 'Baño',
    corto: 'Baño',
    descripcion: 'Desinfección completa.',
    items: [
      { id: 'inodoro', texto: 'Inodoro desinfectado por dentro y por fuera' },
      { id: 'lavamanos', texto: 'Lavamanos y grifería' },
      { id: 'ducha', texto: 'Ducha y piso del baño' },
      { id: 'espejo', texto: 'Espejo' },
    ],
  },
  {
    id: 'armario',
    titulo: 'Armario, cajón y balcón',
    corto: 'Armario y balcón',
    descripcion: 'El cajón y el balcón solo aplican si el apartamento los tiene.',
    items: [
      { id: 'dentro-armario', texto: 'Dentro del armario' },
      { id: 'cajon-balcon', texto: 'Dentro del cajón del balcón', soloBalcon: true },
      { id: 'balcon', texto: 'Balcón barrido y limpio', soloBalcon: true },
    ],
  },
  {
    id: 'secado',
    titulo: 'Secadora y casillero',
    corto: 'Secadora y casillero',
    descripcion: 'Pasa lo lavado a la secadora y deja el casillero listo para la próxima limpieza.',
    clave: true,
    items: [
      { id: 'a-secadora', texto: 'Pasé la ropa a la secadora sin llenarla (DRY en VERY DRY, PUSH TO START)' },
      { id: 'casillero', texto: 'Dejé el casillero ordenado' },
    ],
    aviso: 'Si la ropa queda lista (seca y planchada) va al casillero. Si no alcanza, déjala en remojo con agua y blanqueador.',
    tutorial: { titulo: 'Secado', puntos: LAVADORA_PASOS.secado },
  },
  {
    id: 'dotacion',
    titulo: 'Dotación para el huésped',
    corto: 'Dotación',
    descripcion: 'Lo que el huésped encuentra al llegar.',
    items: [
      { id: 'toallas', texto: '2 toallas' },
      { id: 'papel', texto: 'Papel higiénico' },
      { id: 'bolsa', texto: 'Bolsa de basura' },
      { id: 'kit-cocina', texto: 'Material de limpieza para la cocina' },
      { id: 'kit-bano', texto: 'Aseo personal en el baño' },
    ],
  },
  {
    id: 'ambientador',
    titulo: 'Ambientador y desinfectante, al final',
    corto: 'Ambientador y desinfectante',
    descripcion: 'Es lo último antes del video: así el apartamento queda oliendo a limpio.',
    clave: true,
    items: [
      { id: 'des-cama', texto: 'Desinfectante sobre las superficies de la cama' },
      { id: 'des-cortina', texto: 'Cortina del baño' },
      { id: 'des-superficies', texto: 'Paredes, puertas, mesas y superficies' },
      { id: 'ambientador', texto: 'Ambientador en todo el apartamento' },
    ],
  },
];

export const PASO_FINAL = {
  id: 'video-final',
  titulo: 'Graba el video final y envía',
  corto: 'Video final y envío',
};

export type EstadoRopa = 'lista' | 'remojo';

export function itemsVisibles(paso: PasoLimpieza, tieneBalcon: boolean | null) {
  // Si no sabemos si tiene balcón (Airbnb escrito a mano), mostramos todo.
  return paso.items.filter((i) => !i.soloBalcon || tieneBalcon !== false);
}

/** Límite práctico de Supabase Storage en el plan gratis. */
export const VIDEO_MAX_MB = 50;
