/** Anchos que acepta el CDN de fotos de Airbnb (otros devuelven error). */
const ANCHOS = [240, 320, 480, 720, 960, 1200, 1440, 1920];

/** URL de una foto de Airbnb redimensionada por su CDN al ancho permitido más cercano. */
export function foto(url: string, ancho = 960) {
  const w = ANCHOS.find((a) => a >= ancho) ?? 1920;
  return `${url}?im_w=${w}`;
}
