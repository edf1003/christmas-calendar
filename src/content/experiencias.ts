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
  recuerdo: 'Los que te debo hoy y todos los que vengan. Te los cobras el domingo, en el viaje.',
};

// ─── Día 5 · Cuenta atrás para volver a casa ───
export const cuentaAtras = {
  /** Hora de Madrid a la que salís (formato AAAA-MM-DDTHH:MM). */
  objetivo: '2026-12-06T16:00',
  titulo: 'Para volver a casa por Navidad quedan',
  alLlegar: 'Vuelve a casa, vuelve, por Navidad.',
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
