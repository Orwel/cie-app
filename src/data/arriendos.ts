/**
 * Espacios en arriendo de Cielocanto. Esta lista alimenta cielocanto.com/arriendos,
 * que es a donde lleva el QR del pliego: el pliego no cambia, cambia esta lista.
 *
 * - Para publicar un espacio nuevo, agrégalo aquí (y sus fotos en /public).
 * - Cuando se arriende, pon `disponible: false`: sale de la página sola.
 * - Si no queda ninguno disponible, la página invita a escribir por WhatsApp
 *   para avisarles del próximo, así el pliego nunca lleva a una página vacía.
 */

export type Espacio = {
  slug: string;
  /** «Local comercial», «Apartaestudio», «Bodega»… */
  tipo: string;
  titulo: string;
  ubicacion: string;
  disponible: boolean;
  /** Precio mensual, ya formateado. */
  precio: string;
  notaPrecio?: string;
  /** Fecha de entrega, ya formateada para mostrar. */
  entrega?: string;
  /** Lo que se ve primero: 3 o 4 datos cortos. */
  datos: { valor: string; etiqueta: string }[];
  /** Por qué este espacio: una línea cada punto. */
  claves: string[];
  /** Ideas de uso, en píldoras. */
  usos: string[];
  fotos: string[];
  /** Mensaje con el que se abre WhatsApp. */
  mensaje: string;
};

export const ESPACIOS: Espacio[] = [
  {
    slug: 'local-comercial-cra-15',
    tipo: 'Local comercial',
    titulo: 'Local de 122 m² frente a Unilago',
    ubicacion: 'Cra. 15 #76-22, Chapinero · frente a Unilago',
    disponible: true,
    precio: '$11.000.000',
    notaPrecio: 'al mes · precio final, ambos espacios',
    entrega: '4 de enero de 2027',
    datos: [
      { valor: '122 m²', etiqueta: 'dos espacios, se pueden separar' },
      { valor: '5,7 m', etiqueta: 'de frente sobre la 15' },
      { valor: '2 baños', etiqueta: 'y área externa' },
      { valor: 'Trifásica', etiqueta: 'luz para cocina o equipos' },
    ],
    claves: [
      '10 años fue la casa de BBC (Bogotá Beer Company): un punto probado.',
      'Sobre la carrera 15, con alto flujo de gente frente a Unilago.',
      'Se arriendan los dos espacios juntos, con opción de separarlos.',
    ],
    usos: ['Bar o restaurante', 'Café', 'Showroom', 'Minimercado', 'Estudio fitness', 'Oficina'],
    fotos: [
      '/local/Local1.jpeg',
      '/local/Local2.jpeg',
      '/local/Local3.jpeg',
      '/local/Local4.jpeg',
      '/local/Local5.jpeg',
      '/local/Local6.jpeg',
    ],
    mensaje: 'Hola, vi el aviso de Se Arrienda y me interesa el local de la Cra. 15 #76-22 frente a Unilago.',
  },
];

export const DISPONIBLES = ESPACIOS.filter((e) => e.disponible);
