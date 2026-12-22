/**
 * Textos y fotos del día 22 (paseo de Madrid a Burgos).
 * Para añadir fotos a una parada: súbelas a public/media y ponlas en  fotos: ['/media/archivo.jpg']
 * Si hay varias, salen en un montón y se pasan tocándolas.
 */

export type Parada = {
  /** Nombre que sale en el cartel de la carretera. */
  lugar: string;
  titulo: string;
  texto: string;
  fotos?: string[];
  /** Frase que se ve mientras vais andando hacia esta parada. */
  camino?: string;
};

export const paradas: Parada[] = [
  { lugar: 'Madrid', titulo: 'Salida', texto: 'Exámenes entregados, maletas listas. Antes de llegar, repasamos diciembre.' },
  { lugar: 'Alcobendas', titulo: 'Los tacones', fotos: ['/media/22-alcobendas.jpg'], texto: 'Aquella cena del día 4. Yo pasando a recogerte y tú sin tener que preocuparte de nada.', camino: '¿Falta mucho?' },
  { lugar: 'Somosierra', titulo: 'La cuesta', fotos: ['/media/22-somosierra.jpg'], texto: 'La semana de exámenes. Se hizo cuesta arriba y la subiste entera.', camino: 'Ahora viene la cuesta.' },
  { lugar: 'Aranda de Duero', titulo: 'Las luces', fotos: ['/media/22-aranda.jpg'], texto: 'Las luces de Torrejón, justo cuando más falta hacía desconectar.', camino: 'Desde aquí, todo cuesta abajo.' },
  { lugar: 'Lerma', titulo: 'Las familias', fotos: ['/media/22-lerma.jpg'], texto: 'Tú has conocido a mis padres y yo a los tuyos. Ya no hay marcha atrás.', camino: 'La maleta la llevo yo.' },
  { lugar: 'Burgos', titulo: 'En casa', fotos: ['/media/22-burgos.jpg'], texto: 'Hemos llegado. Feliz Navidad, copiloto.', camino: 'Ya se ve la catedral.' },
];
