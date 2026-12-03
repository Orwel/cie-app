import { LAVADORA_PASOS } from './lavadora';

export interface ItemChecklist {
  id: string;
  texto: string;
  /** Solo aparece si el Airbnb tiene balcón. */
  soloBalcon?: boolean;
  /** Abre el cronómetro de la lavadora (30 min). */
  cronometro?: boolean;
}

export interface Tutorial {
  titulo: string;
  /** Video tutorial vertical (public/tutoriales/<bloque>.mp4) y su miniatura. */
  videoUrl?: string;
  poster?: string;
  /** Video adicional (p. ej. cómo usar la lavadora-secadora). */
  extra?: { titulo: string; videoUrl: string; poster?: string };
  puntos: string[];
}

export type Momento = 'Al llegar' | 'Lo primero' | 'Mientras lava' | 'Al final';
export type Prioridad = 'critica' | 'alta' | 'normal';

export interface BloqueLimpieza {
  id: string;
  titulo: string;
  corto: string;
  descripcion: string;
  momento: Momento;
  prioridad: Prioridad;
  items: ItemChecklist[];
  aviso?: string;
  tutorial?: Tutorial;
  /** Debe quedar completo para poder enviar: el arreglo de la habitación se termina sí o sí. */
  obligatorio?: boolean;
  /** Si no alcanza el tiempo, se puede dejar así (texto del botón). */
  aplazable?: string;
}

/**
 * Las tareas se pueden marcar en cualquier orden. El orden de esta lista es el
 * flujo recomendado: lavandería primero (es lo que más se demora), limpieza
 * mientras la máquina trabaja y la cama tendida al final.
 */
export const PASOS_LIMPIEZA: BloqueLimpieza[] = [
  {
    id: 'llegada',
    titulo: 'Al llegar',
    corto: 'Llegada',
    descripcion: 'Un video corto (15 a 30 segundos) de cómo dejó el huésped el apartamento.',
    momento: 'Al llegar',
    prioridad: 'alta',
    items: [
      { id: 'video-inicial', texto: 'Grabé cómo encontré el apartamento' },
      { id: 'ventanas', texto: 'Abrí las ventanas para ventilar' },
    ],
    tutorial: {
      titulo: 'Bienvenida a Cielocanto',
      videoUrl: '/tutoriales/llegada.mp4',
      poster: '/tutoriales/llegada.jpg',
      puntos: [
        'Lo primero es la ropa de cama: la lavadora y la secadora son lo que más se demora.',
        'Mientras la máquina trabaja, limpias todo el apartaestudio.',
        'Al final: desinfectante, ambientador y la cama tendida para el nuevo huésped.',
        'Puedes marcar las tareas en el orden que te funcione; esta es la ruta recomendada.',
      ],
    },
  },
  {
    id: 'lavanderia',
    titulo: 'Lavandería de la ropa de cama: arráncala de primera',
    corto: 'Lavandería',
    descripcion:
      'Es lo más importante y lo más difícil. Hazlo en este orden porque así es más rápido: mientras una carga lava, la otra seca.',
    momento: 'Lo primero',
    prioridad: 'critica',
    items: [
      { id: 'carga1-remojo', texto: 'Plumón y cobija dentro de la lavadora, en remojo 10 a 15 minutos' },
      { id: 'balde', texto: 'En un balde aparte: sábana, sobresábana, fundas y protectores en remojo' },
      { id: 'carga1-prender', texto: 'Prendí la lavadora (dura unos 30 minutos)', cronometro: true },
      { id: 'carga1-secadora', texto: 'A los 30 minutos: plumón y cobija a la secadora' },
      { id: 'carga2-lavadora', texto: 'Enseguida: sábana, sobresábana, fundas y protectores a la lavadora' },
      { id: 'carga1-fuera', texto: 'Cuando seca el plumón y la cobija, los saco y los dejo arriba' },
      { id: 'carga2-secadora', texto: 'Subí la segunda carga a la secadora' },
      { id: 'planchar', texto: 'Planché el duvet, la sábana, la sobresábana y las fundas' },
    ],
    aviso:
      'NO se planchan los protectores de almohada ni el cubrecolchón. Y nunca llenes la secadora: con mucha ropa no seca.',
    aplazable: 'No alcancé: dejé la ropa de cama que faltaba en remojo con agua y blanqueador para la próxima',
    tutorial: {
      titulo: 'Lavadora-secadora: las dos cargas',
      videoUrl: '/tutoriales/lavanderia.mp4',
      poster: '/tutoriales/lavanderia.jpg',
      extra: {
        titulo: 'Cómo usar la lavadora-secadora (perillas y botones)',
        videoUrl: '/videos/como-usar-lavadora-secadora.mp4',
        poster: '/videos/como-usar-lavadora-secadora.jpg',
      },
      puntos: [
        'Carga 1: plumón y cobija. Remojo de 10 a 15 min y luego a lavar (unos 30 min).',
        'Mientras tanto, en un balde: sábana, sobresábana, fundas y protectores.',
        'A los 30 min: la carga 1 sube a la secadora y la carga 2 entra a la lavadora.',
        'Cuando seque la carga 1, sácala y sube la carga 2 a la secadora.',
        ...LAVADORA_PASOS.lavado.slice(1, 2),
        ...LAVADORA_PASOS.secado.slice(1),
        'Plancha duvet, sábana, sobresábana y fundas. No planches protectores ni cubrecolchón.',
      ],
    },
  },
  {
    id: 'general',
    obligatorio: true,
    titulo: 'Limpieza del apartaestudio, de arriba a abajo',
    corto: 'De arriba a abajo',
    descripcion: 'Mientras la lavadora trabaja. Empieza por lo alto y termina en el piso, moviendo los muebles.',
    momento: 'Mientras lava',
    prioridad: 'alta',
    items: [
      { id: 'alto', texto: 'Repisas, lámparas y superficies altas' },
      { id: 'mover-armario', texto: 'Debajo y detrás de los armarios (moverlos)' },
      { id: 'mover-cama', texto: 'Debajo del colchón y de la cama' },
      { id: 'piso', texto: 'Barrí y trapeé todo el piso' },
    ],
  },
  {
    id: 'cocina',
    obligatorio: true,
    titulo: 'Cocina y nevera',
    corto: 'Cocina y nevera',
    descripcion: 'Desengrasante en la estufa y desinfectante en las superficies.',
    momento: 'Mientras lava',
    prioridad: 'normal',
    items: [
      { id: 'debajo-cocina', texto: 'Debajo de la cocina' },
      { id: 'dentro-cocina', texto: 'Dentro de la cocina y gabinetes, con desengrasante' },
      { id: 'superficies', texto: 'Mesones y superficies con desinfectante' },
      { id: 'dentro-nevera', texto: 'Dentro de la nevera' },
      { id: 'debajo-nevera', texto: 'Debajo de la nevera (correrla)' },
    ],
  },
  {
    id: 'bano',
    obligatorio: true,
    titulo: 'Baño',
    corto: 'Baño',
    descripcion: 'Desinfección completa.',
    momento: 'Mientras lava',
    prioridad: 'normal',
    items: [
      { id: 'inodoro', texto: 'Inodoro desinfectado' },
      { id: 'lavamanos', texto: 'Lavamanos y grifería' },
      { id: 'ducha', texto: 'Ducha y piso del baño' },
      { id: 'espejo', texto: 'Espejo' },
    ],
  },
  {
    id: 'armario',
    obligatorio: true,
    titulo: 'Armario y balcón',
    corto: 'Armario y balcón',
    descripcion: 'El cajón y el balcón solo si el apartamento los tiene.',
    momento: 'Mientras lava',
    prioridad: 'normal',
    items: [
      { id: 'dentro-armario', texto: 'Dentro del armario' },
      { id: 'cajon-balcon', texto: 'Dentro del cajón del balcón', soloBalcon: true },
      { id: 'balcon', texto: 'Limpié afuera, el balcón', soloBalcon: true },
    ],
  },
  {
    id: 'dotacion',
    obligatorio: true,
    titulo: 'Basura y dotación',
    corto: 'Basura y dotación',
    descripcion: 'Lo que el huésped encuentra al llegar.',
    momento: 'Mientras lava',
    prioridad: 'alta',
    items: [
      { id: 'basura', texto: 'Boté la basura' },
      { id: 'bolsa', texto: 'Bolsa nueva en la caneca' },
      { id: 'papel', texto: 'Papel higiénico' },
      { id: 'toallas', texto: '2 toallas' },
      { id: 'kit-cocina', texto: 'Material de limpieza para la cocina' },
      { id: 'kit-bano', texto: 'Aseo personal en el baño' },
    ],
    tutorial: {
      titulo: 'Dotación para el huésped',
      videoUrl: '/tutoriales/dotacion.mp4',
      poster: '/tutoriales/dotacion.jpg',
      puntos: ['Botar la basura y poner bolsa nueva en la caneca', 'Papel higiénico', '2 toallas', 'Material de limpieza para la cocina', 'Aseo personal en el baño'],
    },
  },
  {
    id: 'cierre',
    obligatorio: true,
    titulo: 'Al final: desinfectar y dejar la cama tendida',
    corto: 'Cama tendida',
    descripcion:
      'Es el gran objetivo: la cama tiene que quedar lista y tendida para el nuevo huésped. Revisa que la etiqueta coincida con la medida de la cama (doble 140, semidoble 120).',
    momento: 'Al final',
    prioridad: 'critica',
    items: [
      { id: 'ambientador', texto: 'Desinfectante y ambientador en paredes, puertas, mesas y cortina del baño' },
      { id: 'des-cama', texto: 'Desinfectante sobre el colchón y la cama' },
      { id: 'protector', texto: 'Protector de colchón (cubrecolchón)' },
      { id: 'sabana', texto: 'Sábana' },
      { id: 'sobresabana', texto: 'Sobresábana' },
      { id: 'duvet', texto: 'Plumón metido dentro del duvet' },
      { id: 'almohadas-protector', texto: '2 almohadas con su protector' },
      { id: 'almohadas-funda', texto: '2 almohadas con su funda (encima del protector)' },
      { id: 'casillero', texto: 'La ropa de cama que sobró, limpia en el casillero (o en remojo con blanqueador)' },
    ],
    aviso: 'La cama SIEMPRE debe quedar tendida antes de irte.',
    tutorial: {
      titulo: 'Cómo armar la cama',
      videoUrl: '/tutoriales/cierre.mp4',
      poster: '/tutoriales/cierre.jpg',
      puntos: [
        'Protector de colchón',
        'Sábana',
        'Sobresábana',
        'Plumón dentro del duvet',
        '2 almohadas con su protector',
        '2 almohadas con su funda, encima del protector',
        'La medida está en la etiqueta: doble 140, semidoble 120.',
      ],
    },
  },
];

export const PASO_FINAL = {
  id: 'video-final',
  titulo: 'Graba el video final y envía',
  corto: 'Video final y envío',
};

export const MINUTOS_LAVADORA = 30;

export type EstadoRopa = 'lista' | 'remojo';

export function itemsVisibles(paso: BloqueLimpieza, tieneBalcon: boolean | null) {
  // Si no sabemos si tiene balcón (Airbnb escrito a mano), mostramos todo.
  return paso.items.filter((i) => !i.soloBalcon || tieneBalcon !== false);
}

/** Límite práctico de Supabase Storage en el plan gratis. */
export const VIDEO_MAX_MB = 50;
