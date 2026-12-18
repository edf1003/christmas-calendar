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

// ─── Día 7 · Las preguntitas de la noche ───
// Se barajan cada vez. Una carta, contestáis los dos.
export const cartasViaje = [
  { tipo: 'De ti', texto: '¿Qué recuerdo de cuando eras pequeña te sigue sacando una sonrisa?' },
  { tipo: 'De ti', texto: '¿Qué es algo de ti que casi nadie entiende?' },
  { tipo: 'De ti', texto: '¿Cuándo fue la última vez que lloraste de alegría?' },
  { tipo: 'De ti', texto: '¿Qué necesitas cuando tienes un mal día y no sabes pedirlo?' },
  { tipo: 'De ti', texto: '¿De qué estás más orgullosa, aunque no lo digas?' },
  { tipo: 'De ti', texto: '¿Qué sueño te da vergüenza decir en voz alta?' },
  { tipo: 'De nosotros', texto: 'Tu momento favorito de este último mes.' },
  { tipo: 'De nosotros', texto: '¿Cuándo te has sentido más cuidada conmigo?' },
  { tipo: 'De nosotros', texto: '¿Qué quieres que no cambie nunca entre nosotros?' },
  { tipo: 'De nosotros', texto: '¿Cómo nos imaginas dentro de un año?' },
  { tipo: 'De nosotros', texto: 'Pregúntame lo que quieras. Hoy contesto a todo.' },
  { tipo: 'De nosotros', texto: 'Dime algo que todavía no te hayas atrevido a decirme.' },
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

// ─── Día 21 · El balance de diciembre (Contabilidad) ───
// La balanza empieza vencida hacia el Debe; cada moneda del Haber la va enderezando.
// Los pesos de cada lado suman lo mismo, así que con la última cuadra exacta.
export const balance = {
  titulo: 'El balance de diciembre',
  intro: 'Antes de Contabilidad, cuadremos las cuentas del mes. Toca las monedas del Haber.',
  debe: [
    { label: '8 exámenes', peso: 30 },
    { label: 'Biblioteca', peso: 25 },
    { label: 'Cafés', peso: 15 },
    { label: 'Madrugones', peso: 15 },
    { label: 'Nervios', peso: 15 },
  ],
  haber: [
    { label: 'Vacaciones', corto: 'Vacaciones', peso: 25, cinta: '20 días' },
    { label: 'Dormir sin alarma', corto: 'Dormir', peso: 15, cinta: 'ilimitado' },
    { label: 'Navidad en casa', corto: 'Navidad', peso: 20, cinta: '1' },
    { label: 'Celebrarlo conmigo', corto: 'Contigo', peso: 15, cinta: 'mañana lo eliges' },
    { label: 'Lo orgulloso que estoy', corto: 'Orgullo', peso: 25, cinta: 'incalculable' },
  ],
  sello: 'CUADRA',
  asiento: {
    fecha: '21 / 12 / 2026',
    titulo: 'Asiento de cierre',
    debe: 'Un mes de esfuerzo',
    haber: 'Todo lo que viene ahora',
    texto: 'Saldo a cero: ya no le debes nada a nadie. Haz el último como has hecho los otros siete, y cuando salgas, el ejercicio queda cerrado.',
  },
};

// ─── Día 21 · Jefe final (Contabilidad), combate por turnos en pixel art ───
export const jefeFinal = {
  jefe: 'CONTABILIDAD',
  nivelJefe: 99,
  jugadora: 'EMMA',
  nivel: 8,
  psJefe: 120,
  psJugadora: 100,
  intro: ['¡Un CONTABILIDAD salvaje apareció!', 'Es el jefe final. Los otros siete ya cayeron.', '¿Qué hará EMMA?'],
  movimientos: [
    { id: 'asiento', nombre: 'Asiento doble', dano: 22, texto: '¡El Debe y el Haber cuadran! Es muy eficaz.' },
    { id: 'amortizar', nombre: 'Amortizar', dano: 26, texto: '¡CONTABILIDAD pierde valor a ojos vista!' },
    { id: 'formula', nombre: 'Fórmula', dano: 18, critico: 0.5, texto: 'Patrimonio neto = Activo − Pasivo.', textoCritico: '¡Golpe crítico!' },
    { id: 'cafe', nombre: 'Café doble', cura: 35, texto: 'EMMA recupera fuerzas. ¡Su concentración sube mucho!' },
  ],
  ataquesJefe: [
    { nombre: 'Pregunta trampa', dano: 10, texto: '¡Pero EMMA ya la había visto en clase!' },
    { nombre: 'Nervios', dano: 0, texto: 'EMMA respira: cuatro, cuatro, cuatro. No le afecta.' },
    { nombre: 'Ejercicio de tres páginas', dano: 18, texto: 'Es largo… pero EMMA sigue en pie.' },
    { nombre: 'Mirada del profesor', dano: 8, texto: 'EMMA ni se inmuta.' },
  ],
  aguanta: '¡CONTABILIDAD aguanta con 1 PS! Necesita algo más…',
  especial: {
    nombre: '★ Ánimo de Kike',
    aviso: 'Algo brilla en el menú…',
    texto: ['KIKE te manda fuerza desde el trabajo.', '¡ATAQUE DEFINITIVO!'],
  },
  victoria: ['¡CONTABILIDAD se ha debilitado!', 'EMMA ha ganado 8.000 PX.', '¡EMMA ha subido a nivel VACACIONES!'],
  final: {
    titulo: 'NIVEL COMPLETADO',
    subtitulo: 'Diciembre · 8 de 8 exámenes',
    premios: ['Vacaciones (20 días)', 'Dormir sin alarma', 'Navidad en casa', 'Mañana eliges cómo lo celebramos'],
    texto: 'Esto era el ensayo. A las 10:00 va el de verdad, y lo vas a ganar igual. Cuando salgas, se acabó.',
  },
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

// ─── Día 19 · La tienda de discos (public/vinilos/tienda.html) ───
// Una caja de vinilos por canción. Al pasar por caja le cobran 0 € y abre la playlist.
// `spotify`: 'track/ID' (lo que va tras open.spotify.com/). `portada`: imagen del disco en Spotify. `nota`: una línea tuya.
export const vinilos = {
  titulo: 'La tienda de discos',
  intro: 'Hoy no hay que hacer nada. Solo pasear entre cajas, sacar los discos que te gusten y llevarlos a la caja.',
  tienda: 'Discos Kike · abierto',
  pago: 'Se han añadido temas nuevos a nuestra playlist. Todos me recuerdan a nosotros. Y a ver si vas recordando un poco a Martin Garrix.',
  /** La misma playlist que la postal del día 5. */
  playlist: 'playlist/2fQYZ7OsTcJgYKReEXDfy6',
  /** Las canciones nuevas de la playlist del día 5, desde «angelical». */
  canciones: [
    { titulo: 'angelical', artista: 'Alleh', nota: '', spotify: 'track/3Ufr36qtNUSRLSqoVoWrYU', portada: 'https://i.scdn.co/image/ab67616d0000b273e1c98326c2f17d336abc69da' },
    { titulo: '2step (feat. Quevedo)', artista: 'Ed Sheeran, Quevedo', nota: '', spotify: 'track/2lBC947shOYlBn1UtMoJlg', portada: 'https://i.scdn.co/image/ab67616d0000b2734239a053b96a566af875a150' },
    { titulo: 'Fuera del mercado', artista: 'Danny Ocean', nota: '', spotify: 'track/1UdzJEpgJxtuXAlCOvD4S0', portada: 'https://i.scdn.co/image/ab67616d0000b27383a5cf876497c823696748be' },
    { titulo: 'La Placita', artista: 'Delaossa, EAZYBOI, J.Moods', nota: '', spotify: 'track/5ZmmNBKHKLDureKMGrRHCJ', portada: 'https://i.scdn.co/image/ab67616d0000b27350c4cf9540dd2e87cb508826' },
    { titulo: 'Hola Como Vas', artista: 'Eladio Carrion', nota: '', spotify: 'track/0MEZYGMSPxNwUO4nAdQRBW', portada: 'https://i.scdn.co/image/ab67616d0000b27302b1465a8e6b21d3308c18f4' },
    { titulo: 'In the Name of Love', artista: 'Martin Garrix, Bebe Rexha', nota: '', spotify: 'track/23L5CiUhw2jV1OIMwthR3S', portada: 'https://i.scdn.co/image/ab67616d0000b273b3d48927d5a423bdbdb20166' },
    { titulo: 'Scared to Be Lonely', artista: 'Martin Garrix, Dua Lipa', nota: '', spotify: 'track/3ebXMykcMXOcLeJ9xZ17XH', portada: 'https://i.scdn.co/image/ab67616d0000b2736a1cba0e39d52540add955c6' },
  ],
};

// ─── Día 20 · Paseo en 3D por Londres (src/experiences/londres/) ───
// Los textos de cada parada se pueden cambiar aquí; si una parada no aparece, usa su texto por defecto.
// Paradas: fortnum, burlington, oxford, regent, piccadilly, trafalgar, bigben, stpauls, tower.
export const paseoLondres = {
  titulo: 'Londres, otra vez',
  intro: 'Un mes después, volvemos a aquel paseo. Arrastra para girar a tu alrededor y usa los botones para ir de un sitio a otro.',
  final: {
    titulo: 'Un mes',
    texto: 'Todo empezó ahí, entre luces. Feliz primer mes.',
    foto: '/media/londres-1.jpg',
    pie: 'Londres · noviembre de 2026',
  },
  paradas: {} as Record<string, { nombre?: string; cuando?: string; texto?: string }>,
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
