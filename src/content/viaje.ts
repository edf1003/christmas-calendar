/**
 * Textos de los días 22 (mapa del viaje) y 23 (constelación).
 * Para añadir una foto a una parada o estrella: súbela a public/media y pon  foto: '/media/archivo.jpg'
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

/** Día 23: una estrella por momento, en el orden en que se unen. */
export const estrellas: Momento[] = [
  { titulo: 'Oxford Street', texto: 'Las luces de Londres. Ahí empezó todo.', foto: '/media/20-oxford-street.jpg' },
  { titulo: 'La primera flor', texto: 'El 1 de diciembre abriste una puerta sin saber lo que venía.' },
  { titulo: 'Tu risa', texto: 'Me encanta cómo te ríes. Eso merecía su propia estrella.' },
  { titulo: 'Burgos', texto: 'Tú en mi casa, con mi gente.' },
  { titulo: 'No te rindes', texto: 'Los días de apuntes y café. Lo sabía antes de que empezaran.' },
  { titulo: 'Último examen', texto: 'El 21 cerraste la carpeta. Qué ganas tenía de verte así.' },
  { titulo: 'Un mes', texto: 'Treinta y un días si cuentas el primero y el último. Y yo los cuento.' },
  { titulo: 'Lo que viene', texto: 'Esta todavía no ha pasado. La encendemos juntos.' },
];

export const finalConstelacion = 'Cada una por separado es un momento. Juntas, somos nosotros.';
