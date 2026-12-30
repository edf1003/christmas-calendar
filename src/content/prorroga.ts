/**
 * LA PRÓRROGA: del 25 de diciembre al 1 de enero. Aquí están todos los textos.
 * Guion de cada pieza: docs/prorroga.md
 *
 * El 1 de enero es el día 32 por dentro («32 de diciembre»), así todo sigue en orden.
 * Formato de texto: **negrita**, *cursiva*, ==dorado==, línea en blanco = párrafo nuevo.
 */
import type { Door } from './types';

/** Destino del viaje. `lat` y `lon` son el punto donde aterriza el avión del día 26. */
export const destino = { nombre: 'Australia', codigo: 'AUS', lat: -33.9, lon: 151.2 };
/** Parada a medio camino. */
export const escala = { nombre: 'Pekín', lat: 40.1, lon: 116.6 };
export const origen = { nombre: 'Madrid', codigo: 'MAD', lat: 40.4, lon: -3.7 };

// ─── El silbato y el árbitro ───
// Hasta que sale el +8 nada puede adelantar que hay más días: ni aquí ni en las vallas (Estadio.tsx).
export const silbato = { titulo: 'La última puerta', texto: 'Toca para pitar el final' };

export const arbitro = {
  pita: '¡Final!',
  acabo: 'Se acaba el calendario.',
  oreja: 'Un momento. Me llaman del VAR.',
  gesto: 'Hay que revisarlo.',
  ocho: '¡El árbitro añade ocho días!',
  sigue: 'Sigue el calendario.',
};

export const varRevision = {
  titulo: 'Final del calendario',
  // `centro`: qué parte se ve en vertical. `zoom`: cuánto se acerca (1 = entera).
  // Primero la foto; con la segunda pregunta entra la repetición en vídeo, a cámara lenta.
  foto: { src: '/media/var-londres.jpg', centro: '76% 50%', zoom: 1 },
  video: { src: '/media/beso-big-ben.mp4', inicio: '/media/beso-big-ben-inicio.jpg', final: '/media/beso-big-ben.jpg' },
  preguntas: [
    { p: '¿Se lo estaba pasando bien?', r: 'Sí' },
    { p: '¿Dijo «ojalá no se acabara nunca»?', r: 'Sí' },
    { p: '¿Entonces se acaba?', r: 'No' },
  ],
  decision: 'El calendario no se acaba',
};

export const anadido = {
  kicker: 'Tiempo añadido',
  titulo: 'Ocho días más',
  repetir: 'Repetir la animación',
  pie: 'Estas puertas se abren a tu medianoche, estés donde estés.',
};

// ─── 25 · Papá Noel, después del turno ───
export const noel = {
  empieza: { titulo: 'Chist, que duerme', texto: 'Los regalos ya están abiertos y él no ha llegado ni a la puerta. Mira qué se ha dejado, sin despertarlo.' },
  pistas: {
    galletas: { titulo: 'Un plato con migas', texto: 'Las galletas del día 23. Se ha comido la tuya y la mía. No ha dejado ni los botones.' },
    lista: { titulo: 'La lista', texto: '«Emma: buena. Muy buena. Buenísima.» «Kike: lo estamos mirando.»' },
    bota: { titulo: 'Una bota del 52', texto: 'La otra la lleva puesta. Por el olor, viene andando desde Laponia.' },
    papel: { titulo: 'Lo que queda de anoche', texto: 'Papel, cajas y un lazo. Recogerlo no entra en su contrato: lo he leído.' },
  },
  /** Lo que murmura si lo toca a él. */
  suenos: ['«Cinco minutos más…»', '«Rudolph, ahora no…»', '«Por esa chimenea no quepo…»', '«Otra galleta y me voy…»'],
  saco: { titulo: 'Queda el saco', texto: 'Está vacío. O eso parece: algo brilla dentro. Ábrelo, despacito.' },
  despierta: '¡Ho, ho, h…! ¿Qué hora es?',
  cae: { titulo: 'Se le ha caído algo', texto: 'Una carta. Y esa letra te suena.' },
  boton: 'Leer la carta',
  otra: 'Volver a dormirlo',
  carta: `
Querido Papá Noel:

Este año no te pido nada. Lo que quería llegó en noviembre, en Oxford Street, y no cabía en el saco.

Solo un favor. Estos días se va a la otra punta del mundo, y a ti te pilla de paso: échale un ojo. ==Y que vuelva.==

He sido bueno. Pregúntale a ella.

*Kike*

*P. D.: las galletas eran para los dos.*
`,
};

// ─── 26 · Tarjeta de embarque ───
export const embarque = {
  pasajera: 'EMMA',
  filas: [
    ['Asiento', 'Ventanilla'],
    ['Al lado', 'Kike, en espíritu'],
    ['Equipaje', 'Mi sudadera, si cabe'],
    ['Vuelta', 'Obligatoria'],
  ] as [string, string][],
  pista: 'Arrastra para cortar',
  /** Sale mientras el avión está parado en la escala. */
  escala: { titulo: 'Escala en Pekín', texto: 'Se cambia de avión. De novio, no.' },
  final: {
    titulo: 'La otra punta del mundo',
    texto: 'Más lejos no te podías ir: a partir de ahí ya se empieza a volver.',
  },
  foto: { src: '/media/26-avion.jpg', pie: 'Así se vuela mejor.' },
};

// ─── 27 · Allí y aquí ───
export const alliYAqui = {
  /** Qué hace Kike según su hora. */
  kike: [
    { hasta: 7, texto: 'Durmiendo. Con el móvil cerca, por si acaso.' },
    { hasta: 9, texto: 'Primer café. Mirando si has escrito.' },
    { hasta: 14, texto: 'Trabajando. Más o menos.' },
    { hasta: 16, texto: 'Comiendo y calculando qué hora es allí.' },
    { hasta: 20, texto: 'Con abrigo. Tú, en manga corta.' },
    { hasta: 23, texto: 'En el sofá. Sobra medio.' },
    { hasta: 24, texto: 'A punto de dormir. Buenas noches, o lo que sea allí.' },
  ],
  buena: 'Buena hora para llamarnos',
  mala: 'Uno de los dos está durmiendo',
  juntos: 'Misma hora: seguís en el mismo lado del mundo.',
};

// ─── 28 · La moviola ───
// `trazo`: dónde se dibuja el círculo, en % de la foto (x, y, ancho, alto).
// `centro`: punto que queda en medio del marco, si no es el del círculo. `video`: se ve a cámara lenta.
export type JugadaMoviola = {
  /** Con `video`, la foto es su último instante (por si el móvil no deja reproducir). */
  foto: string;
  video?: { src: string; inicio: string };
  min: string;
  titulo: string;
  texto: string;
  trazo: [number, number, number, number];
  centro?: [number, number];
  zoom?: number;
};

export const moviola: JugadaMoviola[] = [
  { foto: '/media/20-oxford-street.jpg', min: 'Oxford Street', titulo: 'El saque inicial', texto: 'Luces de alas y un beso en la mano. Revisado: todo legal.', trazo: [28, 38, 24, 16] },
  { foto: '/media/28-camden.jpg', min: 'Camden', titulo: 'Foto de alineación', texto: 'El cartel sale del revés. Los titulares, perfectos.', trazo: [42, 28, 30, 15], centro: [43, 50], zoom: 1.06 },
  { foto: '/media/londres-1.jpg', min: 'Tower Bridge', titulo: 'Marcaje al hombre', texto: 'Tan pegados que el puente ni sale en la conversación.', trazo: [44, 68, 38, 29] },
  { foto: '/media/28-espejo.jpg', min: 'Cámara espía', titulo: 'Pase sin mirar', texto: 'Ella mira a cámara. Él ha encontrado algo mejor que mirar.', trazo: [38, 33, 16.5, 16], centro: [48, 52], zoom: 1.4 },
  { foto: '/media/beso-big-ben.jpg', video: { src: '/media/beso-big-ben.mp4', inicio: '/media/beso-big-ben-inicio.jpg' }, min: 'Big Ben', titulo: 'Gol', texto: 'La viste en el VAR. Se repite porque se puede.', trazo: [46.5, 38, 21, 15], centro: [52, 50], zoom: 1.12 },
];

// ─── 29 · Comité de disciplina ───
export const tarjetas = [
  { a: 'Emma', color: 'amarilla', falta: 'Reírse así', detalle: 'Provoca que el rival olvide lo que estaba diciendo. Es reincidente.' },
  { a: 'Emma', color: 'amarilla', falta: 'Tacones del día 4', detalle: 'Juego peligroso. El rival tardó varios días en recuperarse.' },
  { a: 'Kike', color: 'amarilla', falta: 'Repetir foto', detalle: 'Ha puesto la misma tres veces en un calendario. Alega que le gusta mucho.' },
  { a: 'Emma', color: 'amarilla', falta: 'Ocho exámenes sin rendirse', detalle: 'Abuso de superioridad. El resto de la clase ha presentado una queja.' },
  { a: 'Kike', color: 'amarilla', falta: 'Intentar entrar en la maleta', detalle: 'Interceptado en facturación. Pesaba más de 23 kilos.' },
  { a: 'Emma', color: 'roja', falta: 'Irse a la otra punta del mundo', detalle: 'Roja directa. Y encima, en verano.' },
] as { a: string; color: 'amarilla' | 'roja'; falta: string; detalle: string }[];

export const comite = {
  boton: 'Sacar tarjeta',
  otra: 'Siguiente falta',
  recurso: 'Recurrir',
  recursos: ['Recurso recibido. Denegado.', 'El comité se ha reído. Denegado.', 'Último intento. Denegado con cariño.'],
  sancion: 'Sentencia',
  texto: 'Un beso por tarjeta. Los tuyos se cumplen al volver, sin fianza y sin prisa. Los míos, también.',
};

// ─── 30 · La máquina de gancho ───
// `forma`: 'koala', 'canguro' o 'capsula'. Puedes añadir o quitar premios: la máquina se ajusta sola.
export const gancho = {
  rotulo: 'PREMIO SEGURO',
  pista: 'Arrastra el gancho hasta una estrella',
  boton: '¡Abajo!',
  /** La primera vez se le escapa a propósito, como en todas las ferias. */
  escapa: 'Se ha escapado. Habrá sido el viento.',
  premios: [
    { forma: 'koala', titulo: 'Un koala', texto: 'Duerme unas veinte horas al día. Las mismas que pienso yo en ti, pero él descansa.' },
    { forma: 'canguro', titulo: 'Un canguro', texto: 'No sabe andar hacia atrás. Nosotros, tampoco.' },
    { forma: 'capsula', titulo: 'El premio gordo', texto: 'Yo. No se admiten cambios ni devoluciones.' },
    { forma: 'capsula', titulo: 'Un beso con retraso', texto: 'Este ya te lo di. Te guardo los siguientes.', foto: '/media/30-beso.jpg' },
    { forma: 'capsula', titulo: 'Línea nocturna', texto: 'Si allí es de noche y no te duermes, aquí es de día. Escríbeme.' },
  ] as { forma: 'koala' | 'canguro' | 'capsula'; titulo: string; texto: string; foto?: string }[],
  /** Lo que sale en las cápsulas de relleno. */
  relleno: [
    'Cápsula vacía. Tenía un beso, pero se ha salido.',
    'Aire de Burgos. Consumir abrigada.',
    'Otra vacía. El feriante se está forrando.',
    'Un cupón de 0 % de descuento en besos. Van a precio completo.',
  ],
  fin: 'Has dejado la máquina sin premios. El feriante está llorando.',
  rellenar: 'Volver a llenarla',
};

// ─── 31 · Las campanadas ───
export const campanadas = {
  tuyo: 'Para tu 2027',
  mio: 'Para el mío',
  intro: 'Por si allí no hay uvas ni Puerta del Sol, te llevo las dos cosas.',
  empezar: 'Que empiecen',
  /** Los cuartos suenan antes de las doce, como en la tele. */
  cuartos: 'Quieta, que son los cuartos…',
  come: 'Una uva por campanada. ¡Tócala!',
  repetir: 'Otra ronda de uvas',
  /** Doce, en este orden. Que quepan en dos líneas del móvil: unos 45 caracteres. */
  uvas: [
    'Un viaje sin planear, decidido la noche antes',
    'Ver un amanecer juntos, aunque haya que madrugar',
    'Un concierto cantando a gritos',
    'Una noche de estrellas, manta y chocolate',
    'Bailar en la cocina escuchando nuestra playlist',
    'Una tarde de lluvia, peli y manta',
    'Reírnos hasta que nos duela la tripa',
    'Más fotos juntos, sobre todo de las que salen mal',
    'Aprender algo nuevo los dos, aunque se nos dé fatal',
    'Celebrar tus logros como si fueran míos',
    'Un abrazo larguísimo en cada reencuentro',
    'Tomarnos las próximas uvas en el mismo sofá',
  ],
  final: 'Feliz 2027, Emma',
  foto: { src: '/media/31-nochevieja.jpg', pie: 'El beso que me gustaría darte ahora mismo para empezar el año.' },
  resumen: 'Doce cosas que hacer contigo',
  /** Según cuántas uvas se haya comido. */
  bien: 'Doce de doce. Suerte asegurada y boca llena.',
  regular: 'Las que te has dejado siguen ahí: tócalas, que aún cuentan.',
};

// ─── 1 de enero · 2027 ───
export const temporada = {
  /** Lo que sale con cada toque: '2027', 'corazones' o 'traca'. */
  cielo: ['2027', 'corazones', 'traca'] as ('2027' | 'corazones' | 'traca')[],
  pista: 'Toca el cielo',
  titulo: 'Temporada 2027',
  jornadas: [
    { cuando: 'Jornada 1', que: 'Tu vuelta', donde: 'Yo ya estoy en la puerta' },
    { cuando: 'Muy pronto', que: 'Andorra', donde: 'Fuera de casa, los dos' },
    { cuando: '20 de enero', que: 'Dos meses', donde: 'Sin prórroga: de seguido' },
    { cuando: '20 de noviembre', que: 'Un año', donde: 'Se admiten propuestas. Un viaje suena genial' },
  ],
  plantilla: { src: '/media/01-plantilla.jpg', titulo: 'La plantilla', pie: 'Dos jugadores. No se admiten fichajes.' },
  carta: `
Emma:

Dijiste que ojalá no se acabara nunca. No sé hacer que un diciembre dure para siempre, pero alargarlo ocho días sí me salía.

Este calendario empezó siendo veinticuatro puertas para que tuvieras algo bonito cada mañana de exámenes. Y ha acabado siendo mi excusa para pensar en ti todos los días. ==Así que no te creas que el regalo era solo tuyo.==

Tú empiezas el año antes que yo, desde el otro lado del mundo. Ve probándolo y me cuentas qué tal.

Aquí no quedan más puertas. Pero es que ya no hacen falta.

Feliz año.

*Kike*
`,
  boton: '¿Y ahora sí se acaba?',
  infinito: 'Revisado por el VAR: no.',
};

// La versión a pantalla completa. Los fuegos, la carta, las jornadas y el final salen de `temporada`.
export const amanecer = {
  titulo: 'El primer amanecer de 2027',
  aviso: 'Busca un rato tranquilo y sube el sonido.',
  empezar: 'Empezar el año',
  repetir: 'Volver a verlo',
  fecha: '1 de enero de 2027',
  otra: 'Otra vez',
  ultima: 'La última, y agárrate',
  /** El ramo de lirios, formado por drones. Ella no ha visto el original de letras. */
  ramo: 'Flores no te podía mandar. Drones, sí.',
  gira: 'Gíralo con el dedo',
  puertas: 'Una luz por cada puerta que has abierto',
  toca: 'Toca un farolillo',
  soltar: 'Dejar que suban',
  /** Seis fotos: una por farolillo. `centro` es lo que se ve en pequeño. */
  faroles: [
    { foto: '/media/20-oxford-street.jpg', centro: '50% 45%', pie: 'Aquí empezó todo.' },
    { foto: '/media/01-nosotros.jpg', centro: '45% 40%', pie: 'Con el sol de cara y sin soltarte.' },
    { foto: '/media/var-londres.jpg', centro: '62% 70%', pie: 'Nuestra foto más seria.' },
    { foto: '/media/26-avion.jpg', centro: '50% 40%', pie: 'Mi asiento favorito: el de al lado.' },
    { foto: '/media/22-burgos.jpg', centro: '60% 60%', pie: 'Había un árbol enorme. Yo miraba a otro lado.' },
    { foto: '/media/24-nosotros.jpg', centro: '50% 40%', pie: 'De estas, en 2027, muchas más.' },
  ],
  seguir: 'Seguir',
  sol: 'Que salga el sol',
  solTexto: 'Tú estrenas el sol. A mí me llega luego, un poco usado.',
  cierre: 'Feliz año, Emma. Nos vemos en el siguiente amanecer.',
  volver: 'Volver al calendario',
};

/** Orden en la rejilla: con estos tamaños llena 4 × 4 en móvil y 8 × 2 en ordenador. */
export const ordenAnadido = [25, 26, 27, 28, 29, 32, 30, 31];

export const puertasAnadidas: Door[] = [
  { day: 25, size: 'm', blocks: [{ type: 'experience', name: 'noel' }] },
  { day: 26, size: 's', blocks: [{ type: 'text', md: 'Para el viaje, o para cuando ya estés allí. **Corta por la línea de puntos.**' }, { type: 'experience', name: 'embarque' }] },
  { day: 27, size: 'l', blocks: [{ type: 'text', md: 'El mundo es bastante más pequeño **si lo dibujo yo.**' }, { type: 'experience', name: 'alli-y-aqui' }] },
  { day: 28, size: 's', blocks: [{ type: 'text', md: 'Las mejores jugadas del mes, a cámara lenta. **No es una inocentada.**' }, { type: 'experience', name: 'moviola' }] },
  { day: 29, size: 'm', blocks: [{ type: 'text', md: 'El árbitro ha repasado diciembre entero. **Hay sanciones.**' }, { type: 'experience', name: 'comite' }] },
  { day: 30, size: 'l', blocks: [{ type: 'text', md: 'Una máquina de gancho, como las de la feria. **Esta no está trucada.** Bueno, un poco.' }, { type: 'experience', name: 'gancho' }] },
  { day: 31, size: 'l', blocks: [{ type: 'experience', name: 'campanadas' }] },
  { day: 32, size: 'xl', blocks: [{ type: 'experience', name: 'temporada' }] },
];
