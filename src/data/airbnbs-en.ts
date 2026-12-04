/**
 * Títulos y resúmenes en inglés de cada loft (por airbnbId). Airbnb publica los
 * anuncios en español; esto es lo que ve un huésped con el sitio en inglés.
 * Si se agrega un loft nuevo y no está aquí, se muestra en español.
 */
const BASE =
  'Studio loft in a renovated classic building near the Zona T, shopping malls, restaurants and universities.';

export const AIRBNBS_EN: Record<string, { titulo: string; resumen: string }> = {
  '1374832663542030937': {
    titulo: '401: Central, Zona T, with balcony',
    resumen: `${BASE} No elevator, but comfortable, safe and with a private balcony.`,
  },
  '1548794166896700818': {
    titulo: '402 Balcony, bright, central, ultra-fast wifi',
    resumen: `${BASE} Cozy and bright, with a balcony and ultra-fast wifi. No elevator, but safe and comfortable.`,
  },
  '1374828475111138717': {
    titulo: '403: Vibrant, central and cozy',
    resumen: `${BASE} No elevator, but safe and comfortable. A guest favorite.`,
  },
  '1808785652492010215': {
    titulo: '405: Cozy, quiet studio, Zona T, fast wifi',
    resumen:
      'Compact, private and bright studio in a renovated classic building. On the fourth floor with an elevator, quiet, and a short walk from the Zona T.',
  },
  '1420603919146297317': {
    titulo: '301 Central, Zona T, ultra-fast wifi, balcony',
    resumen: `${BASE} With a cozy balcony, two bathrooms and ultra-fast wifi. No elevator.`,
  },
  '1548783893237171982': {
    titulo: '302: Central, bright, with balcony',
    resumen: `${BASE} With a cozy balcony and lots of natural light. No elevator.`,
  },
  '1385462085011542494': {
    titulo: '303: Central, simple and affordable',
    resumen: `${BASE} No elevator, but comfortable and safe. Great for long stays.`,
  },
  '1516193940516400397': {
    titulo: '304: Cozy, central, ultra-fast wifi, bright',
    resumen:
      'Easy access to everything from this well-located place in the Unilago area, close to the Zona T, the financial district and main avenues. Bright, with ultra-fast wifi.',
  },
  '1392220537293371648': {
    titulo: 'Central, cozy and bright',
    resumen: `Cozy ${BASE.charAt(0).toLowerCase()}${BASE.slice(1)} No elevator, but safe and comfortable.`,
  },
};
