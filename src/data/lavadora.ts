/** Instrucciones de la torre lavadora + secadora blanca (la gris está fuera de servicio). */
export const LAVADORA_PRECIO = 20000;
export const LAVADORA_MIN_HORAS = 3;

export const LAVADORA_PASOS = {
  lavado: [
    'Gira siempre las perillas en el sentido de las manecillas del reloj para "reiniciarlas".',
    'En la perilla de la izquierda (WASH), deja la flecha en 18 y jala el botón hacia afuera: empieza a llenarse de agua.',
    'Agrega el detergente cuando empiece a llenarse.',
    'Deja la ropa en remojo unos 30 minutos.',
    'Empuja el botón hacia adentro para que siga el lavado (20 a 30 minutos).',
  ],
  secado: [
    'Pasa la ropa de la lavadora (abajo) a la secadora (arriba). No la llenes: con mucha ropa no seca.',
    'En la perilla de la derecha (DRY), elige VERY DRY.',
    'Pulsa el botón del centro PUSH TO START.',
  ],
};
