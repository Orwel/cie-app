/**
 * Artículos del blog. Cada uno apunta a una búsqueda concreta en Google
 * («apartaestudios en Bogotá», «vivir en Chapinero»…) y enlaza a los lofts.
 *
 * Formato del cuerpo: bloques simples. En el texto, [texto](/ruta) es un enlace
 * y **texto** va en negrita.
 */
export type Bloque =
  | { t: 'p'; x: string }
  | { t: 'h2'; x: string }
  | { t: 'ul'; items: string[] }
  | { t: 'tip'; x: string };

export interface Articulo {
  slug: string;
  titulo: string;
  /** Título corto para la miniatura de WhatsApp. */
  tituloCorto: string;
  descripcion: string;
  /** Palabra clave principal (para no repetir intención entre artículos). */
  palabraClave: string;
  etiqueta: string;
  emoji: string;
  fecha: string; // ISO
  actualizado?: string;
  minutos: number;
  cuerpo: Bloque[];
  faq: { p: string; r: string }[];
}

export const ARTICULOS: Articulo[] = [
  {
    slug: 'apartaestudios-en-bogota-guia',
    titulo: 'Apartaestudios en Bogotá: guía para elegir y arrendar uno amoblado',
    tituloCorto: 'Apartaestudios en Bogotá: cómo elegir uno amoblado',
    descripcion:
      'Qué mirar antes de arrendar un apartaestudio amoblado en Bogotá: barrio, cocina, wifi, ruido, servicios incluidos y estadías por semanas o meses.',
    palabraClave: 'apartaestudios en Bogotá',
    etiqueta: 'Guía',
    emoji: '🏙️',
    fecha: '2026-12-03',
    minutos: 6,
    cuerpo: [
      {
        t: 'p',
        x: 'Un apartaestudio es la forma más práctica de vivir en Bogotá por unas semanas o unos meses: tienes tu propio espacio, tu cocina y tu baño, sin el compromiso de un contrato largo ni el costo de un hotel. Pero no todos los apartaestudios son iguales. Esta guía resume lo que vale la pena revisar antes de reservar.',
      },
      { t: 'h2', x: '1. Primero el barrio, después el apartamento' },
      {
        t: 'p',
        x: 'En Bogotá el tráfico manda. Un apartaestudio bonito lejos de donde trabajas o estudias te puede costar dos horas diarias. Por eso conviene elegir primero la zona y después el inmueble. Para quien viene por trabajo, estudio o turismo, **Chapinero** es de las zonas más cómodas: queda cerca de oficinas, universidades, centros comerciales y de la vida nocturna de la Zona T, y tiene buena oferta de transporte.',
      },
      {
        t: 'p',
        x: 'Si quieres conocer el barrio antes de decidir, mira nuestra guía de [vivir en Chapinero cerca de la Zona T](/blog/vivir-en-chapinero-zona-t).',
      },
      { t: 'h2', x: '2. Qué debe traer un apartaestudio amoblado' },
      {
        t: 'p',
        x: '“Amoblado” puede significar desde una cama y una silla hasta un espacio listo para vivir. Para una estadía de más de una semana, revisa que tenga:',
      },
      {
        t: 'ul',
        items: [
          'Cocina equipada de verdad: estufa, ollas, cubiertos, nevera y, ojalá, cafetera.',
          'Un lugar cómodo para trabajar: mesa y silla, no solo la cama.',
          'Wifi estable (pregunta la velocidad si vas a hacer videollamadas).',
          'Ropa de cama y toallas, y si las cambian durante estadías largas.',
          'Acceso a lavadora, porque en un mes vas a necesitarla.',
        ],
      },
      { t: 'h2', x: '3. Ruido, luz y piso' },
      {
        t: 'p',
        x: 'Los apartaestudios sobre avenidas principales suelen ser ruidosos. Pregunta si las ventanas dan a la calle o al interior, y si el espacio está insonorizado. En Bogotá hace fresco casi todo el año, así que la luz natural se agradece: un balcón o una ventana grande cambian mucho la experiencia.',
      },
      { t: 'h2', x: '4. Qué está incluido en el precio' },
      {
        t: 'p',
        x: 'Antes de comparar precios, compara lo que incluyen. Un apartaestudio por noches o por semanas normalmente incluye servicios públicos, internet y aseo inicial. En arriendos por meses vale la pena confirmar si hay limpieza periódica, cambio de sábanas y quién paga los servicios.',
      },
      {
        t: 'tip',
        x: 'Pide fotos actuales y lee las reseñas recientes. Una calificación alta en limpieza y en “fotos fieles” dice más que cualquier descripción.',
      },
      { t: 'h2', x: '5. Estadías cortas vs. estadías largas' },
      {
        t: 'p',
        x: 'Para una o dos semanas, reservar por una plataforma como Airbnb te da protección y facilidad de pago. Para varios meses, muchas veces conviene hablar directamente con el anfitrión: suelen existir tarifas mensuales y condiciones más flexibles. Si dudas entre opciones, lee [apartaestudio, habitación u hotel: qué conviene para una estadía larga](/blog/apartaestudio-vs-habitacion-vs-hotel-bogota).',
      },
      { t: 'h2', x: 'Nuestros apartaestudios en Chapinero' },
      {
        t: 'p',
        x: 'En Cielocanto tenemos lofts para 2 personas en un edificio antiguo remodelado de Chapinero, a 5 minutos a pie de Atlantis Plaza y la Zona T. Todos tienen cocina, zona de trabajo y wifi, y algunos tienen balcón. Puedes [ver los lofts aquí](/airbnbs) o escribirnos por WhatsApp para estadías largas.',
      },
    ],
    faq: [
      {
        p: '¿Cuál es el mejor barrio para un apartaestudio en Bogotá?',
        r: 'Depende de dónde vayas a pasar el día. Chapinero, cerca de la Zona T, es de los más prácticos para trabajo, estudio y turismo por su ubicación central, comercio y transporte.',
      },
      {
        p: '¿Se puede arrendar un apartaestudio amoblado por meses?',
        r: 'Sí. Muchos anfitriones ofrecen tarifas por semanas o meses. Lo mejor es preguntar directamente por la tarifa mensual y qué incluye.',
      },
      {
        p: '¿Qué incluye normalmente un apartaestudio amoblado?',
        r: 'Cama, cocina equipada, baño, wifi y ropa de cama. Conviene confirmar si incluye lavadora, limpieza periódica y servicios públicos.',
      },
    ],
  },
  {
    slug: 'vivir-en-chapinero-zona-t',
    titulo: 'Vivir en Chapinero cerca de la Zona T: lo que tienes a pie',
    tituloCorto: 'Vivir en Chapinero, a pasos de la Zona T',
    descripcion:
      'Cómo es quedarse en Chapinero, Bogotá: restaurantes, centros comerciales, parques, transporte y qué tener en cuenta si vienes por semanas o meses.',
    palabraClave: 'vivir en Chapinero',
    etiqueta: 'Barrio',
    emoji: '🌳',
    fecha: '2026-12-03',
    minutos: 5,
    cuerpo: [
      {
        t: 'p',
        x: 'Chapinero es una de las localidades más vivas de Bogotá. Mezcla oficinas, universidades, restaurantes, bares, parques y edificios residenciales, y desde ahí llegas fácil a casi cualquier parte de la ciudad. La zona alrededor de la Zona T es especialmente cómoda para quien viene por una temporada.',
      },
      { t: 'h2', x: 'Lo que tienes a pocos minutos caminando' },
      {
        t: 'ul',
        items: [
          '**Zona T y Zona Rosa:** restaurantes, cafés y vida nocturna.',
          '**Centros comerciales:** Atlantis Plaza, Andino y El Retiro, para compras, cine y supermercado.',
          '**Parque 93:** a una caminata corta, con más restaurantes y espacio verde.',
          'Droguerías, supermercados, gimnasios y bancos en casi todas las cuadras.',
        ],
      },
      { t: 'h2', x: 'Transporte' },
      {
        t: 'p',
        x: 'Desde Chapinero tienes buses del SITP, TransMilenio por la Avenida Caracas y la Autopista Norte, y taxis o aplicaciones a toda hora. Para distancias cortas lo más rápido suele ser caminar. Los domingos y festivos la ciclovía cierra varias vías principales a los carros por la mañana, y es una buena forma de conocer la ciudad.',
      },
      { t: 'h2', x: 'Lo no tan bueno' },
      {
        t: 'p',
        x: 'Al ser una zona tan central, hay tráfico en horas pico y algunas calles se llenan los fines de semana por la noche. Si tienes el sueño ligero, busca un apartamento que no dé directo a una calle de bares, o que esté insonorizado. Como en cualquier ciudad grande, conviene estar atento con el celular en la calle y moverse en taxi o aplicación de noche.',
      },
      {
        t: 'tip',
        x: 'Camina el barrio el primer día: en 20 minutos ubicas el supermercado, la droguería y tu café favorito, y Bogotá se vuelve mucho más fácil.',
      },
      { t: 'h2', x: 'Quedarte en Chapinero con Cielocanto' },
      {
        t: 'p',
        x: 'Nuestros [lofts en Chapinero](/airbnbs) están en un edificio antiguo remodelado, a 5 minutos a pie de Atlantis Plaza. Son estudios para 2 personas, con cocina, zona de trabajo y wifi, pensados tanto para una semana como para varios meses. Si vas a trabajar remoto, también te puede servir la [guía para nómadas digitales en Bogotá](/blog/nomadas-digitales-bogota).',
      },
    ],
    faq: [
      {
        p: '¿Chapinero es un buen lugar para quedarse en Bogotá?',
        r: 'Sí, es de las zonas más céntricas y con más servicios: restaurantes, centros comerciales, transporte y oficinas a poca distancia.',
      },
      {
        p: '¿Qué hay cerca de la Zona T?',
        r: 'Centros comerciales como Atlantis Plaza, Andino y El Retiro, el Parque 93, y una gran oferta de restaurantes, cafés y bares.',
      },
    ],
  },
  {
    slug: 'apartaestudio-vs-habitacion-vs-hotel-bogota',
    titulo: '¿Apartaestudio, habitación o hotel? Qué conviene para una estadía larga en Bogotá',
    tituloCorto: '¿Apartaestudio, habitación u hotel en Bogotá?',
    descripcion:
      'Comparamos apartaestudio, habitación en arriendo y hotel para quedarte semanas o meses en Bogotá: privacidad, cocina, costos y flexibilidad.',
    palabraClave: 'apartaestudio amoblado Bogotá por meses',
    etiqueta: 'Comparativa',
    emoji: '⚖️',
    fecha: '2026-12-03',
    minutos: 5,
    cuerpo: [
      {
        t: 'p',
        x: 'Si vas a pasar más de una semana en Bogotá, por trabajo, un posgrado, un tratamiento médico o simplemente para conocer la ciudad, la pregunta es dónde quedarte. Estas son las tres opciones más comunes y cuándo conviene cada una.',
      },
      { t: 'h2', x: 'Hotel: cómodo, pero caro a largo plazo' },
      {
        t: 'p',
        x: 'El hotel es ideal para pocas noches: limpieza diaria, recepción y cero preocupaciones. Para semanas o meses se vuelve costoso y, sobre todo, poco práctico: no tienes cocina, y comer siempre fuera suma mucho.',
      },
      { t: 'h2', x: 'Habitación en arriendo: barata, pero compartida' },
      {
        t: 'p',
        x: 'Arrendar una habitación en un apartamento compartido suele ser lo más económico. A cambio compartes cocina, baño y horarios con otras personas. Funciona bien para estudiantes o para quien pasa poco tiempo en casa.',
      },
      { t: 'h2', x: 'Apartaestudio amoblado: el punto medio' },
      {
        t: 'p',
        x: 'Un apartaestudio te da privacidad total, tu propia cocina y tu propio baño, sin pagar por espacio que no usas. Para una o dos personas que se quedan semanas o meses suele ser la mejor relación entre precio y comodidad.',
      },
      {
        t: 'ul',
        items: [
          '**Privacidad:** apartaestudio y hotel ganan; la habitación compartida pierde.',
          '**Cocina propia:** solo el apartaestudio.',
          '**Costo por mes:** habitación < apartaestudio < hotel.',
          '**Flexibilidad:** el apartaestudio por plataforma o con tarifa mensual se adapta a fechas cortas y largas.',
        ],
      },
      {
        t: 'tip',
        x: 'Para estadías de un mes o más, pregunta siempre por la tarifa mensual: casi siempre es menor que sumar noches sueltas.',
      },
      { t: 'h2', x: 'Si eliges apartaestudio' },
      {
        t: 'p',
        x: 'Revisa la [guía para elegir un apartaestudio en Bogotá](/blog/apartaestudios-en-bogota-guia) y, si te sirve Chapinero, mira nuestros [lofts cerca de la Zona T](/airbnbs): estudios para 2 personas con cocina, zona de trabajo, wifi y cambio de ropa de cama en estadías largas.',
      },
    ],
    faq: [
      {
        p: '¿Qué es más barato en Bogotá, un hotel o un apartaestudio?',
        r: 'Para estadías de más de una semana, un apartaestudio suele salir más barato, sobre todo porque puedes cocinar y muchas veces hay tarifas semanales o mensuales.',
      },
      {
        p: '¿Un apartaestudio sirve para dos personas?',
        r: 'Sí. La mayoría de apartaestudios tienen cama doble y están pensados para una o dos personas.',
      },
    ],
  },
  {
    slug: 'nomadas-digitales-bogota',
    titulo: 'Trabajar remoto desde Bogotá: guía para nómadas digitales en Chapinero',
    tituloCorto: 'Trabajar remoto desde Bogotá',
    descripcion:
      'Wifi, zona horaria, cafés para trabajar y dónde quedarse: lo básico para trabajar remoto desde Bogotá una temporada, con base en Chapinero.',
    palabraClave: 'nómadas digitales Bogotá',
    etiqueta: 'Trabajo remoto',
    emoji: '💻',
    fecha: '2026-12-03',
    minutos: 5,
    cuerpo: [
      {
        t: 'p',
        x: 'Bogotá se ha vuelto una base muy buena para trabajar remoto: comparte zona horaria con buena parte de Estados Unidos, tiene buena conexión a internet en las zonas centrales, oferta cultural enorme y un clima fresco que invita a trabajar. Esto es lo que conviene saber.',
      },
      { t: 'h2', x: 'Zona horaria' },
      {
        t: 'p',
        x: 'Colombia está en UTC−5 todo el año, sin cambio de horario. Eso coincide con la hora del este de Estados Unidos durante buena parte del año y facilita las reuniones con equipos en América.',
      },
      { t: 'h2', x: 'Internet y espacio de trabajo' },
      {
        t: 'p',
        x: 'En Chapinero la fibra óptica es común. Antes de reservar, pregunta la velocidad del wifi y si hay una mesa de trabajo de verdad: trabajar un mes desde la cama no es buena idea. Algunos de nuestros lofts, como el [301](/airbnbs/301), tienen wifi ultrarrápido y zona de trabajo.',
      },
      { t: 'h2', x: 'Cafés y coworkings' },
      {
        t: 'p',
        x: 'Alrededor de la Zona T, el Parque 93 y Chapinero Alto hay muchos cafés de especialidad donde se puede trabajar unas horas, y varios coworkings con pases por día o por mes. Colombia es productor de café, así que vas a tomar buen café sin buscar mucho.',
      },
      { t: 'h2', x: 'Ritmo de vida' },
      {
        t: 'ul',
        items: [
          'Bogotá está a unos 2.600 metros de altura: los primeros días toma agua y no exageres con el ejercicio.',
          'Haz mercado en los supermercados del barrio y cocina en casa; ahorras y comes mejor.',
          'Aprovecha la ciclovía de los domingos y los planes de fin de semana fuera de la ciudad.',
        ],
      },
      {
        t: 'tip',
        x: 'Busca un alojamiento con lavadora disponible: en un mes de trabajo remoto es de las cosas que más vas a agradecer. En Cielocanto los huéspedes [reservan turno de lavadora](/reservas) desde el celular.',
      },
      { t: 'h2', x: 'Dónde quedarte' },
      {
        t: 'p',
        x: 'Chapinero, cerca de la Zona T, combina buena conexión, cafés, comercio y transporte. Mira nuestros [apartaestudios en Chapinero](/airbnbs) o lee [cómo es vivir en Chapinero](/blog/vivir-en-chapinero-zona-t).',
      },
    ],
    faq: [
      {
        p: '¿Bogotá es buena ciudad para nómadas digitales?',
        r: 'Sí: comparte zona horaria con buena parte de Estados Unidos, tiene buen internet en zonas centrales, muchos cafés y coworkings, y costos razonables.',
      },
      {
        p: '¿Qué zona horaria tiene Bogotá?',
        r: 'UTC−5 todo el año. Colombia no cambia de horario.',
      },
    ],
  },
  {
    slug: 'aeropuerto-el-dorado-a-chapinero',
    titulo: 'Cómo llegar del aeropuerto El Dorado a Chapinero y la Zona T',
    tituloCorto: 'Del aeropuerto El Dorado a Chapinero',
    descripcion:
      'Taxi, aplicaciones y TransMilenio: las formas de ir del aeropuerto El Dorado a Chapinero y la Zona T en Bogotá, con consejos para la llegada.',
    palabraClave: 'aeropuerto El Dorado a Chapinero',
    etiqueta: 'Llegada',
    emoji: '✈️',
    fecha: '2026-12-03',
    minutos: 4,
    cuerpo: [
      {
        t: 'p',
        x: 'Acabas de aterrizar en El Dorado y vas para Chapinero. Estas son las opciones más usadas para llegar a la zona de la Zona T, con lo que conviene tener en cuenta en cada una.',
      },
      { t: 'h2', x: 'Taxi oficial' },
      {
        t: 'p',
        x: 'A la salida de llegadas nacionales e internacionales hay una fila de taxis autorizados. Es la opción más sencilla si llegas con maletas o de noche. Toma el taxi solo en la fila oficial, no aceptes ofrecimientos dentro de la terminal y confirma el valor aproximado antes de salir.',
      },
      { t: 'h2', x: 'Aplicaciones de transporte' },
      {
        t: 'p',
        x: 'Las aplicaciones de transporte funcionan en Bogotá y te permiten ver el precio antes de salir. Los puntos de recogida en el aeropuerto pueden cambiar, así que revisa en la app dónde encontrar al conductor.',
      },
      { t: 'h2', x: 'TransMilenio' },
      {
        t: 'p',
        x: 'Es la opción más económica. Hay servicio de TransMilenio que conecta el aeropuerto con el sistema. Necesitas una tarjeta TuLlave con saldo. Con maletas grandes y en hora pico puede ser incómodo, así que úsalo si viajas liviano.',
      },
      { t: 'h2', x: 'Cuánto se demora' },
      {
        t: 'p',
        x: 'En carro el trayecto suele tomar entre 30 minutos y una hora, según el tráfico. Las horas pico de la mañana y del final de la tarde son las más lentas.',
      },
      {
        t: 'tip',
        x: 'Escríbele al anfitrión cuando aterrices. Así coordinan la entrada y no esperas en la puerta. Con Cielocanto puedes hacerlo directamente por WhatsApp.',
      },
      { t: 'h2', x: 'Al llegar' },
      {
        t: 'p',
        x: 'Nuestros [lofts en Chapinero](/airbnbs) quedan a 5 minutos a pie de Atlantis Plaza, así que el primer mercado lo resuelves caminando. Si vas a quedarte una temporada, mira también [qué empacar para el clima de Bogotá](/blog/clima-bogota-que-empacar).',
      },
    ],
    faq: [
      {
        p: '¿Cuánto tarda el trayecto del aeropuerto El Dorado a la Zona T?',
        r: 'En carro, normalmente entre 30 minutos y una hora, según el tráfico.',
      },
      {
        p: '¿Es seguro tomar taxi en el aeropuerto de Bogotá?',
        r: 'Sí, si lo tomas en la fila oficial de taxis autorizados a la salida de la terminal o por una aplicación.',
      },
    ],
  },
  {
    slug: 'clima-bogota-que-empacar',
    titulo: 'Clima de Bogotá: qué empacar para quedarte una semana o un mes',
    tituloCorto: 'Clima de Bogotá: qué empacar',
    descripcion:
      'Bogotá es fresca todo el año y el clima cambia en el mismo día. Qué ropa llevar, temporadas de lluvia y consejos para una estadía larga.',
    palabraClave: 'clima de Bogotá qué llevar',
    etiqueta: 'Consejos',
    emoji: '☂️',
    fecha: '2026-12-03',
    minutos: 4,
    cuerpo: [
      {
        t: 'p',
        x: 'Bogotá está a unos 2.600 metros de altura y no tiene estaciones como tal: es fresca todo el año. Lo que sí cambia, y mucho, es el clima dentro del mismo día. Una mañana soleada puede terminar en aguacero.',
      },
      { t: 'h2', x: 'Cómo es el clima' },
      {
        t: 'ul',
        items: [
          'Temperaturas frescas de día y frías de noche, sin grandes cambios durante el año.',
          'Sol fuerte cuando sale: por la altura, la radiación es alta aunque no haga calor.',
          'Temporadas más lluviosas alrededor de abril–mayo y octubre–noviembre, aunque puede llover cualquier mes.',
        ],
      },
      { t: 'h2', x: 'Qué empacar' },
      {
        t: 'ul',
        items: [
          'Ropa por capas: camiseta, buzo o suéter y una chaqueta.',
          'Chaqueta impermeable o sombrilla pequeña, siempre en el bolso.',
          'Zapatos cerrados que aguanten la lluvia.',
          'Protector solar y gafas de sol.',
          'Algo abrigado para dormir si eres friolento.',
        ],
      },
      {
        t: 'tip',
        x: 'Si te quedas un mes, no empaques ropa para 30 días: con acceso a lavadora puedes viajar con la mitad.',
      },
      { t: 'h2', x: 'Dentro de casa' },
      {
        t: 'p',
        x: 'La mayoría de casas en Bogotá no tienen calefacción. Un alojamiento con buena luz natural y cobijas suficientes marca la diferencia. Nuestros [lofts en Chapinero](/airbnbs) tienen ropa de cama completa y, para estadías largas, cambio semanal de sábanas y toallas.',
      },
      {
        t: 'p',
        x: '¿Todavía buscas dónde quedarte? Empieza por la [guía de apartaestudios en Bogotá](/blog/apartaestudios-en-bogota-guia).',
      },
    ],
    faq: [
      {
        p: '¿Hace frío en Bogotá?',
        r: 'Es fresca todo el año, con noches frías. No es un frío extremo, pero conviene llevar ropa por capas y una chaqueta.',
      },
      {
        p: '¿Cuándo llueve más en Bogotá?',
        r: 'Las temporadas más lluviosas suelen ser alrededor de abril–mayo y octubre–noviembre, aunque puede llover cualquier mes.',
      },
    ],
  },
];

export function buscarArticulo(slug: string) {
  return ARTICULOS.find((a) => a.slug === slug);
}

export function fechaLarga(iso: string) {
  return new Date(`${iso}T12:00:00-05:00`).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
