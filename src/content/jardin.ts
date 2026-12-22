/**
 * Textos del día 24: el jardín.
 * Cada puerta dejó una flor; al tocarla sale su recuerdo. Para poner una foto:  foto: '/media/archivo.jpg'
 */

export type Recuerdo = { titulo: string; texto: string; foto?: string };

export const recuerdos: Recuerdo[] = [
  { titulo: 'La primera puerta', texto: 'Te dije que cada puerta dejaría una flor y que el 24 verías para qué. Pues era para esto.', foto: '/media/01-nosotros.jpg' },
  { titulo: 'El entreno', texto: 'Entrenar juntos y, sobre todo, la merienda de después.' },
  { titulo: 'El candado', texto: 'La combinación era fácil: nuestro número de la suerte.' },
  { titulo: 'Mimos', texto: 'Cinco letras. Y esa noche, cena y tus mejores tacones.', foto: '/media/22-alcobendas.jpg' },
  { titulo: 'La postal', texto: 'Te llegó correo. Volvíamos a casa por un rato.' },
  { titulo: 'El próximo viaje', texto: 'Mirando fotos de Londres y pensando ya en Andorra.', foto: '/media/londres-1.jpg' },
  { titulo: 'Las preguntitas', texto: 'De noche, con todo en calma y la verdad por delante.' },
  { titulo: 'Antes de empezar', texto: 'Te escribí que no te rindes. Lo sabía antes de que lo demostraras.' },
  { titulo: 'Modo estudio', texto: 'Veinticinco minutos, y una flor que crecía contigo.' },
  { titulo: 'A tu ritmo', texto: 'Apuntes, paciencia y un descanso cuando hiciera falta.' },
  { titulo: 'El primer examen', texto: 'Investigación Comercial. Uno menos.' },
  { titulo: 'Rasca y gana', texto: 'Un sábado para bajar el ritmo. Te lo habías ganado.' },
  { titulo: 'Cuatro sobres', texto: 'Cada uno para su momento. Yo, para todos.' },
  { titulo: 'El ticket', texto: 'Fundamentos de Economía. Todo pagado.' },
  { titulo: 'El Parlamento', texto: 'Aprobado por unanimidad en sesión plenaria.' },
  { titulo: 'El DAFO', texto: 'Fortalezas: no te rindes. Lo demás era relleno.' },
  { titulo: 'El anuncio', texto: 'Edición limitada. Unidades disponibles: una.' },
  { titulo: 'Las luces', texto: 'Dos exámenes por la mañana y Torrejón por la noche.', foto: '/media/22-aranda.jpg' },
  { titulo: 'La tienda de discos', texto: 'Nada que hacer en todo el día. Solo música.' },
  { titulo: 'Un mes', texto: 'Oxford Street, las luces, tú y yo. Ahí empezó todo.', foto: '/media/20-oxford-street.jpg' },
  { titulo: 'El jefe final', texto: 'El último examen. Se acabó.' },
  { titulo: 'El camino a casa', texto: 'De Madrid a Burgos andando, y de la mano.', foto: '/media/22-burgos.jpg' },
  { titulo: 'Las galletas', texto: 'Una al lado de la otra. El año que viene, las de verdad.' },
  { titulo: 'Hoy', texto: 'La última.' },
];

/** Los cuatro tramos del paseo: qué flores hay en cada uno (días, los dos incluidos). */
export const tramos = [
  { titulo: 'Así empezó diciembre', de: 1, a: 6 },
  { titulo: 'Burgos, café y apuntes', de: 7, a: 12 },
  { titulo: 'La semana de exámenes', de: 13, a: 18 },
  { titulo: 'Y por fin, nosotros', de: 19, a: 23 },
];

export const final = {
  antes: 'Queda una por abrir.',
  /** Salen de una en una mientras se forma el ramo. */
  frases: ['Veinticuatro puertas.', 'Veinticuatro flores.', 'Y un solo ramo. El tuyo.'],
  titulo: 'Feliz Navidad, Emma',
};

/** La carta. Se lee al final del jardín y se queda en la puerta. */
export const carta = `
Emma:

Veinticuatro puertas. Si las has abierto todas, gracias. Si te has saltado alguna, también: para eso no caducaban.

Este ramo tiene una flor por cada día de diciembre. Lo he hecho con letras porque las flores de verdad se acaban marchitando, y esto no.

Ha sido un diciembre raro: exámenes, viajes, prisas. Y aun así, de los mejores que recuerdo.

No sé qué traerá el año que viene. Sé que quiero pasarlo cerca de ti.

Y lo que falta, hoy te lo doy en persona.

Feliz Navidad.

*Kike*
`;
export const fotoFinal = { src: '/media/24-nosotros.jpg', caption: 'Diciembre de 2026' };
