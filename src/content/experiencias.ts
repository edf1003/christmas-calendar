/**
 * Contenido de las experiencias interactivas.
 * Lo marcado con [[ESCRIBIR]] es personal y solo lo puedes poner tú.
 */

// ─── Día 3 · Flor de texto ───
export const florDeTexto = {
  /** Frase cuyas letras forman los pétalos. Corta queda mejor (de 15 a 40 letras). */
  frase: 'Me encanta cómo te ríes',
  pista: 'Toca donde quieras y brotarán más.',
};

// ─── Día 4 · Wordle de vuestra historia ───
export const wordle = {
  /** Exactamente 5 letras, sin tildes. */
  palabra: 'MIMOS',
  /** Lo que aparece al terminar (aciertes o no). */
  recuerdo: 'Todos los que te debo y todos los que vengan. Te los cobras este finde, en el viaje.',
};

// ─── Día 5 · Cuenta atrás para volver a casa ───
export const cuentaAtras = {
  /** Hora de Madrid a la que salís (formato AAAA-MM-DDTHH:MM). */
  objetivo: '2026-12-06T16:00',
  titulo: 'Para volver a casa por Navidad quedan',
  alLlegar: 'Vuelve a casa, vuelve, por Navidad.',
};

// ─── Día 5 · Postal desde Burgos (con la playlist del viaje detrás) ───
export const postal = {
  saludo: 'Saludos desde',
  lugar: 'Burgos',
  /** Texto escrito por detrás. */
  texto:
    'Este finde volvemos a casa. Para el camino te he hecho una lista corta: pocas canciones, pero todas con algo nuestro. Dale al play cuando salgamos, y si alguna no te gusta, me lo dices después de cantarla.',
  firma: 'Kike',
  /** La playlist de Spotify (lo que va después de open.spotify.com/ en el enlace). */
  playlist: 'playlist/2fQYZ7OsTcJgYKReEXDfy6',
};

// ─── Día 6 · Cartas para el viaje ───
// Se barajan cada vez. Una carta, contestáis los dos.
export const cartasViaje = [
  { tipo: '¿Qué prefieres?', texto: '¿Viaje a la playa o a la montaña?' },
  { tipo: '¿Qué prefieres?', texto: '¿Desayuno largo o cena larga?' },
  { tipo: '¿Qué prefieres?', texto: '¿Un año viviendo en Londres o un verano recorriendo España en furgoneta?' },
  { tipo: '¿Qué prefieres?', texto: '¿No volver a ver una peli nueva o no volver a escuchar una canción nueva?' },
  { tipo: '¿Qué prefieres?', texto: '¿Saber siempre la hora exacta sin mirar o no perderte nunca?' },
  { tipo: '¿Qué prefieres?', texto: '¿Navidad con nieve o Navidad en la playa?' },
  { tipo: 'Para contarnos', texto: '¿Qué querías ser de pequeña? ¿Y yo, qué crees que quería ser?' },
  { tipo: 'Para contarnos', texto: 'El mejor viaje que has hecho y por qué.' },
  { tipo: 'Para contarnos', texto: '¿Qué canción pondrías ahora mismo en este viaje?' },
  { tipo: 'Para contarnos', texto: 'Un plato que te comerías todos los días de tu vida.' },
  { tipo: 'Para contarnos', texto: '¿Qué es lo primero que pensaste de mí? Sin filtro.' },
  { tipo: 'Para contarnos', texto: 'Algo que se te da bien y que casi nadie sabe.' },
  { tipo: 'Para contarnos', texto: 'Tu momento favorito de este último mes.' },
  { tipo: 'Planes', texto: 'Tres cosas que tenemos que hacer sí o sí en Andorra.' },
  { tipo: 'Planes', texto: 'Un plan para la última noche del año.' },
  { tipo: 'Planes', texto: 'Una peli para ver juntos cuando acaben tus exámenes.' },
  { tipo: 'Planes', texto: '¿Qué haríamos con un día entero sin móviles?' },
  { tipo: 'Planes', texto: 'Si mañana nos tocara un viaje a cualquier sitio, ¿dónde iríamos?' },
];

// ─── Día 9 · Modo estudio ───
export const modoEstudio = {
  minutosEstudio: 25,
  minutosDescanso: 5,
  alTerminar: [
    'Una flor más. Bien hecho.',
    'Veinticinco minutos que ya nadie te quita.',
    'Esa flor es tuya. Descansa cinco minutos.',
    'Otra. El jardín va creciendo.',
  ],
  /**
   * Lo que se desbloquea al terminar cada tema, en este orden (después vuelve a empezar).
   * Puedes repetir fotos: están en public/media. Añade o cambia lo que quieras.
   */
  premios: [
    { texto: 'Primer tema hecho. Estoy orgulloso de ti, y solo llevas veinticinco minutos.' },
    { foto: '/media/01-nosotros.jpg', texto: 'Para que te acuerdes de lo que te espera al salir.' },
    { texto: 'Bebe agua, estira la espalda y mira algo que esté lejos. Cinco minutos, ni uno más.' },
    { foto: '/media/londres-1.jpg', texto: 'Esto otra vez, pronto. Andorra nos espera.' },
    { texto: 'Si hoy cuesta, no pasa nada. Un tema más y lo dejas, que también cuenta.' },
    { foto: '/media/20-oxford-street.jpg', texto: 'Aquí empezó todo. Y mira dónde estamos.' },
    { texto: 'Llevas un buen rato. Te debo un abrazo largo; me lo apunto y te lo cobro yo.' },
    { texto: 'Pregunta seria: ¿has comido algo? Pues ve, que te espero aquí.' },
    { foto: '/media/01-nosotros.jpg', texto: 'Repito foto porque me gusta mucho. Y tú también.' },
    { texto: 'Cada flor de abajo es un rato que te has ganado. Mira cuántas llevas.' },
    { texto: 'Ya queda menos para el 21. Y después, todo lo demás.' },
    { foto: '/media/londres-1.jpg', texto: 'Respira. Lo estás haciendo muy bien.' },
  ] as { texto: string; foto?: string }[],
};

// ─── Días de examen · barra de progreso ───
// Los 8 exámenes en orden. El 18 tiene dos.
export const examenes = [
  { dia: 11, asignatura: 'Investigación Comercial' },
  { dia: 14, asignatura: 'Economía' },
  { dia: 15, asignatura: 'Políticas de la UE' },
  { dia: 16, asignatura: 'Dirección Estratégica' },
  { dia: 17, asignatura: 'Marketing' },
  { dia: 18, asignatura: 'Habilidades Directivas' },
  { dia: 18, asignatura: 'Comportamiento Social' },
  { dia: 21, asignatura: 'Contabilidad' },
];

/** Mensaje de la barra según el día. */
export const progresoMensajes: Record<number, string> = {
  11: 'Empieza la cuenta',
  14: 'Uno menos. A por el segundo',
  15: 'Ya casi en el ecuador',
  16: 'Ecuador superado',
  17: 'Quedan menos de los que llevas',
  18: 'Doble hoy, y se acaba la semana',
  21: 'El último',
};

// ─── Día 11 · Encuesta (Investigación Comercial) ───
export const encuesta = {
  titulo: 'Encuesta de hoy',
  pregunta: '¿Aprueba Emma?',
  opciones: [
    { texto: 'Sí', valor: 100 },
    { texto: 'No', valor: 0 },
    { texto: 'NS/NC', valor: 0 },
  ],
  pie: 'Encuestados: 1 (yo). Margen de error: 0 %.',
};

// ─── Día 14 · Ticket de compra (Economía) ───
export const ticket = {
  tienda: 'SUPERMERCADO DEL ÁNIMO',
  fecha: '14/12/2026 · 08:00',
  lineas: [
    { concepto: 'Café doble', cantidad: '1', precio: '0,00' },
    { concepto: 'Abrazos', cantidad: '3', precio: '0,00' },
    { concepto: 'Ánimos', cantidad: '∞', precio: '0,00' },
    { concepto: 'Paciencia', cantidad: 'a granel', precio: '0,00' },
    { concepto: 'Fe en ti', cantidad: 'toda', precio: '0,00' },
  ],
  total: '0,00 €',
  pie: 'IVA incluido · Oferta y demanda en equilibrio · Gracias por su visita',
};

// ─── Día 15 · Votación en el Parlamento Europeo (Sector Exterior y Políticas de la UE) ───
export const parlamento = {
  titulo: 'Parlamento Europeo · Sesión plenaria',
  propuesta: 'Reglamento (UE) 2026/1215 relativo al aprobado de Emma en Sector Exterior y Políticas de la UE',
  escanos: 720,
  resultado: 'Aprobado por unanimidad',
  sello: 'DOUE · 15.12.2026',
};

// ─── Día 16 · DAFO en cartas (Dirección Estratégica) ───
export const dafo = [
  { letra: 'F', nombre: 'Fortalezas', texto: 'No te rindes' },
  { letra: 'D', nombre: 'Debilidades', texto: 'Las horas de sueño' },
  { letra: 'A', nombre: 'Amenazas', texto: 'El examen de hoy (por poco tiempo)' },
  { letra: 'O', nombre: 'Oportunidades', texto: 'Todo lo que viene después del 21' },
];

// ─── Día 17 · Valla publicitaria (Marketing) ───
export const anuncio = {
  sello: '¡NUEVO!',
  producto: 'Emma',
  claim: 'Ahora con un 100 % más de aprobados',
  letraPequena: 'Edición limitada. Unidades disponibles: 1.',
  boton: 'La quiero',
  agotado: 'Agotado: ya tiene dueño.',
};

// ─── Día 21 · Factura con sello (Contabilidad) ───
export const factura = {
  numero: 'Factura n.º 8/8',
  cliente: 'Emma',
  concepto: 'Exámenes de diciembre',
  lineas: [
    { concepto: 'Exámenes', importe: '8' },
    { concepto: 'Horas de biblioteca', importe: 'muchas' },
    { concepto: 'Cafés', importe: 'incontables' },
  ],
  total: 'Todo',
  sello: 'PAGADO',
  pista: 'Toca la factura para sellarla',
};

// ─── Día 12 · Rasca y gana ───
export const rascaYGana = {
  rasca: 'Rasca aquí',
  titulo: '¡Te ha tocado!',
  premio: 'Unos bombones',
  /** Vale que aparece al descubrir el premio. */
  vale: {
    id: 'rasca-bombones',
    label: 'Vale por unos bombones',
    whatsappText: 'He rascado y me han tocado unos bombones. ¡Los canjeo!',
  },
  nota: 'Envíamelo para canjearlo. Los recibirás en un plazo máximo de 24 horas.',
};

// ─── Día 13 · Ábrelo cuando… ───
export const abreloCuando = [
  {
    cuando: 'estés nerviosa',
    texto:
      'Respira cuatro segundos, aguanta cuatro, suelta cuatro. Otra vez. Los nervios son la prueba de que te importa, no de que vaya a salir mal. Ya has hecho lo difícil, que es estudiar. Ahora solo tienes que contarlo.',
  },
  {
    cuando: 'termines un examen',
    texto:
      'Hecho. Da igual cómo haya ido: ya no depende de ti. Come algo, sal a la calle diez minutos y no repases las respuestas con nadie. Uno menos.',
  },
  {
    cuando: 'me eches de menos',
    texto:
      'Yo también. Mándame un mensaje aunque sea un emoji, que yo lo entiendo. Y mira el calendario: queda menos para la próxima vez.',
  },
  {
    cuando: 'no puedas dormir',
    texto:
      'Deja el móvil boca abajo después de leer esto. Lo que estudiaste hoy se está colocando solo mientras duermes, así que dormir también es estudiar. Piensa en algo bonito de este mes y cierra los ojos. Buenas noches.',
  },
];

// ─── Día 18 · Luces de Navidad ───
export const luces = {
  /** Mensaje que parpadea en morse. */
  mensaje: 'TE QUIERO',
  instruccion: 'Toca la guirnalda para encenderla.',
};

// ─── Día 23 · ¿Quién es más probable que…? ───
// Se saca una carta, contáis hasta tres y señaláis a quién le pega más.
export const quienEsMas = [
  '…se duerma primero viendo una peli?',
  '…llegue tarde a un plan?',
  '…se coma el último trozo sin preguntar?',
  '…llore con una peli de dibujos?',
  '…se pierda en Andorra?',
  '…cante a todo volumen en el coche?',
  '…haga la maleta la noche antes?',
  '…diga «te lo dije»?',
  '…se ría en el peor momento?',
  '…compre algo que no necesita?',
  '…se levante primero un domingo?',
  '…pida perdón primero?',
  '…se quede sin batería en el peor momento?',
  '…pruebe la comida más rara en un viaje?',
  '…se ponga nervioso antes de un examen?',
  '…planee el próximo viaje?',
];
