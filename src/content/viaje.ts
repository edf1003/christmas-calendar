/**
 * Textos del día 22 (mapa del viaje).
 * Para añadir una foto a una parada: súbela a public/media y pon  foto: '/media/archivo.jpg'
 */

export type Momento = { titulo: string; texto: string; foto?: string };

/** Día 22: de Madrid a Burgos, en orden. `lugar` es el nombre que sale en el mapa. */
export const paradas: (Momento & { lugar: string })[] = [
  { lugar: 'Madrid', titulo: 'Salida', texto: 'Exámenes entregados, maletas listas. Antes de llegar, repasamos diciembre.' },
  { lugar: 'Alcobendas', titulo: 'Los tacones', texto: 'Aquella cena del día 4. Yo pasando a recogerte y tú sin tener que preocuparte de nada.' },
  { lugar: 'Somosierra', titulo: 'La cuesta', texto: 'La semana de exámenes. Se hizo cuesta arriba y la subiste entera.' },
  { lugar: 'Aranda de Duero', titulo: 'Las luces', texto: 'Las luces de Torrejón, justo cuando más falta hacía desconectar.' },
  { lugar: 'Lerma', titulo: 'Las preguntitas', texto: 'Burgos, conociste a mis padres. Y yo seguí conociéndote a ti.' },
  { lugar: 'Burgos', titulo: 'En casa', texto: 'Hemos llegado. Feliz Navidad, copiloto.' },
];
