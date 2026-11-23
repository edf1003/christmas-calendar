import type { Door } from './types';

/**
 * Orden fijo en el que aparecen las puertas en la rejilla.
 * Los tamaños están elegidos para que la rejilla (4 columnas en móvil, 6 en ordenador) quede sin huecos.
 */
export const gridOrder = [
  13, 4, 20, 9, 24, 2, 17, 11, 6, 22, 15, 1, 19, 8, 23, 5, 12, 18, 3, 16, 10, 21, 7, 14,
];

/** Quita la sangría de los textos largos para poder escribirlos cómodos aquí. */
const md = (s: string) =>
  s
    .split('\n')
    .map((l) => l.trim())
    .join('\n')
    .trim();

/*
 * AGENDA DE DICIEMBRE (para tener a mano al editar)
 *   2: entrenamiento juntos (Audi) a las 18:45.
 *   6: viaje a casa (Burgos) por la tarde · 7 y 8 en Burgos.
 *   Exámenes: 11 (10:00), 14 (10:00), 15 (10:00), 16 (12:30), 17 (13:00), 18 (10:00 y 12:30), 21 (10:00).
 *   18 por la tarde: luces de Torrejón · 20: primer mes.
 *   22: Kike trabaja y por la tarde viaje a Burgos por Navidad · 23: el plan del vale elegido · 24: de día juntos.
 *   Regla: los días de examen la puerta se lee en menos de 30 segundos y no pide nada.
 *
 * FORMATO DE TEXTO: **negrita**, *cursiva*, ==resaltado en dorado==, línea en blanco = párrafo nuevo.
 */

export const doors: Door[] = [
  // ─── Martes 1 · libre · Inauguración ───
  {
    day: 1,
    size: 'm',
    blocks: [
      {
        type: 'text',
        md: md(`
          Emma:

          Esto es un calendario de Adviento, pero sin chocolate. Cada noche, a las doce, se abre una puerta nueva hasta el 24.

          Unas traen una carta, otras un juego, otras un vale que puedes canjear cuando quieras. Ninguna te pide nada y ninguna caduca: si un día no puedes, la puerta te espera.

          Y cada puerta que abras deja una flor. El 24 verás para qué.

          Empezamos.

          *Kike*
        `),
      },
      { type: 'photo', src: '/media/01-nosotros.jpg' },
    ],
  },

  // ─── Miércoles 2 · entrenamiento juntos (Audi) a las 18:45 ───
  {
    day: 2,
    size: 's',
    blocks: [
      {
        type: 'text',
        md: md(`
          Hoy a las 18:45 entrenamos juntos, y con Audi pagando la cuenta.

          **Pregunta para después del entreno:**
          ¿Qué es algo pequeño que te hace ilusión y que casi nadie sabe?

          Yo también la contesto. Prometido.
        `),
      },
      {
        type: 'voucher',
        id: 'abrazo-1',
        label: 'Vale por el primer abrazo de diciembre (válido aunque salgamos sudando del entreno)',
        whatsappText: 'Canjeo el vale: el primer abrazo de diciembre',
      },
    ],
  },

  // ─── Jueves 3 · libre · Flor de texto ───
  // La frase de los pétalos se cambia en src/content/experiencias.ts (florDeTexto.frase)
  {
    day: 3,
    size: 's',
    blocks: [
      {
        type: 'text',
        md: 'Esta flor está hecha con las letras de una frase. La tienes debajo. Toca la pantalla donde quieras y brotarán más.',
      },
      { type: 'experience', name: 'flor-de-texto' },
    ],
  },

  // ─── Viernes 4 · libre · Wordle (palabra: MIMOS) ───
  {
    day: 4,
    size: 's',
    blocks: [
      {
        type: 'text',
        md: 'Cinco letras, seis intentos. Verde: letra en su sitio. Amarillo: está, pero en otro sitio. Gris: no está.',
      },
      { type: 'experience', name: 'wordle' },
    ],
  },

  // ─── Sábado 5 · víspera del viaje a casa ───
  {
    day: 5,
    size: 's',
    blocks: [
      {
        type: 'text',
        md: md(`
          Mañana volvemos a casa por un rato.

          Haz la mochila sin prisa, que hay tiempo. Lo demás ya lo llevo yo.
        `),
      },
      { type: 'experience', name: 'cuenta-atras' },
    ],
  },

  // ─── Domingo 6 · viaje a Burgos por la tarde · Cartas para el viaje ───
  {
    day: 6,
    size: 'l',
    blocks: [
      {
        type: 'text',
        md: md(`
          Hoy volvemos a casa.

          Para el camino: una baraja de preguntas. Saca una carta, contestamos los dos, y si una no te gusta, pasas a la siguiente.

          Sin trampas: hay que contestar de verdad.
        `),
      },
      { type: 'experience', name: 'cartas-viaje' },
    ],
  },

  // ─── Lunes 7 · en Burgos · Fotos de Londres y el próximo viaje ───
  {
    day: 7,
    size: 's',
    blocks: [
      { type: 'text', md: 'Qué ganas de organizar nuestro próximo viaje.' },
      {
        type: 'gallery',
        // Para añadir más fotos al carrusel: súbelas a public/media y añade una línea por foto
        photos: [{ src: '/media/londres-1.jpg' }],
      },
      { type: 'text', md: '*Andorra, eres la siguiente.*' },
    ],
  },

  // ─── Martes 8 · último día en Burgos, antes de los exámenes ───
  {
    day: 8,
    size: 'l',
    blocks: [
      {
        type: 'text',
        md: md(`
          Emma:

          Hoy se acaba Burgos y mañana empieza otra cosa: dos semanas de apuntes, cafés y exámenes. Antes de que empiecen, quería dejarte esto por escrito.

          Lo primero: lo vas a hacer bien. No te lo digo para animarte, te lo digo porque te conozco: ==no te rindes.==

          Lo segundo: este calendario no es una tarea más. A partir de mañana, las puertas de los días de examen son cortas, de las que se abren en medio minuto con el café. No tienes que contestarme ni acordarte de nada. Están ahí y ya.

          Lo tercero: cuando te agobies, que pasará, acuérdate de que todo esto se acaba el 21. Después hay vales que canjear, luces que ver y un 24 que estoy preparando con muchas ganas.

          Y lo último: gracias por estos días. ==Me haces muy feliz.==

          A por ello.

          *Kike*
        `),
      },
    ],
  },

  // ─── Miércoles 9 · estudio · Modo estudio ───
  {
    day: 9,
    size: 's',
    blocks: [
      {
        type: 'text',
        md: md(`
          Un regalo que dura todo diciembre.

          Cuando te sientes a estudiar, pulsa **Empezar**: son 25 minutos y la flor crece mientras estudias. Al terminar se queda en tu colección y tienes 5 minutos de descanso.

          Puedes pausarla cuando quieras. Vuelve a esta puerta cada día de estudio hasta el 21.
        `),
      },
      { type: 'experience', name: 'modo-estudio' },
    ],
  },

  // ─── Jueves 10 · víspera del primer examen ───
  {
    day: 10,
    size: 'm',
    blocks: [
      {
        type: 'text',
        md: md(`
          Mañana a las 10:00, Investigación Comercial.
          Hoy no hace falta que lo sepas todo.
          Hace falta que repases lo importante y que duermas.
          Lo que no entre esta noche no va a entrar a las tres de la mañana.
          Cena algo de verdad, no solo café.
          Deja el móvil lejos cuando apagues la luz.
          Mañana desayuna aunque tengas el estómago cerrado.
          Lee el examen entero antes de empezar.
          Y si te quedas en blanco, respira y vuelve.
          Te espero al otro lado. *Kike*
        `),
      },
      {
        type: 'voucher',
        id: 'pausa-10',
        label: 'Vale por una pausa de diez minutos (llamada incluida)',
        whatsappText: 'Canjeo el vale: pausa de diez minutos. ¿Me llamas?',
      },
    ],
  },

  // ─── Viernes 11 · EXAMEN 10:00 Investigación Comercial (II) ───
  {
    day: 11,
    size: 's',
    blocks: [
      {
        type: 'ficha',
        title: 'Estudio de mercado de hoy',
        rows: [
          ['Pregunta', '¿Aprueba Emma?'],
          ['Encuestados', '1 (yo)'],
          ['Resultado', 'Sí, 100 %'],
        ],
      },
      { type: 'text', md: 'Investigación Comercial, a las 10:00. **Tú puedes.**' },
    ],
  },

  // ─── Sábado 12 · descanso ───
  {
    day: 12,
    size: 's',
    blocks: [
      { type: 'text', md: 'Hoy toca bajar el ritmo. Y como te lo mereces, un premio: **rasca la tarjeta con el dedo.**' },
      { type: 'experience', name: 'rasca-y-gana' },
    ],
  },

  // ─── Domingo 13 · repaso · Ábrelo cuando… ───
  {
    day: 13,
    size: 's',
    blocks: [
      {
        type: 'text',
        md: 'Cuatro sobres para la semana de exámenes. Cada uno tiene su momento: ábrelo solo cuando toque. Se quedan aquí hasta el 24.',
      },
      { type: 'experience', name: 'abrelo-cuando' },
    ],
  },

  // ─── Lunes 14 · EXAMEN 10:00 Fundamentos de Economía ───
  {
    day: 14,
    size: 's',
    blocks: [
      {
        type: 'ficha',
        title: 'Oferta y demanda',
        rows: [
          ['Ánimos que tengo para ti', 'Infinitos'],
          ['Los que necesitas', 'Los que quieras'],
          ['Precio', 'Gratis'],
        ],
      },
      { type: 'text', md: 'Economía, a las 10:00. **Tú a lo tuyo.**' },
    ],
  },

  // ─── Martes 15 · EXAMEN 10:00 Sector Exterior y Políticas de la UE ───
  {
    day: 15,
    size: 's',
    blocks: [
      {
        type: 'ficha',
        title: 'Votación del jurado europeo',
        rows: [
          ['8 puntos', 'Burgos'],
          ['10 puntos', 'Londres'],
          ['12 puntos', 'Emma'],
        ],
      },
      { type: 'text', md: 'Políticas de la UE, a las 10:00. Los doce puntos ya los tienes. **Ahora, el examen.**' },
    ],
  },

  // ─── Miércoles 16 · EXAMEN 12:30 Dirección Estratégica ───
  {
    day: 16,
    size: 'l',
    blocks: [
      {
        type: 'ficha',
        title: 'Tu DAFO de hoy',
        rows: [
          ['Fortalezas', 'No te rindes'],
          ['Debilidades', 'Las horas de sueño'],
          ['Amenazas', 'El examen de hoy (por poco tiempo)'],
          ['Oportunidades', 'Todo lo que viene después del 21'],
        ],
      },
      { type: 'text', md: 'Dirección Estratégica, a las 12:30. Desayuna, repasa el esquema y entra tranquila.' },
    ],
  },

  // ─── Jueves 17 · EXAMEN 13:00 Fundamentos y Estrategias de Marketing ───
  {
    day: 17,
    size: 's',
    blocks: [
      {
        type: 'ficha',
        title: 'Las cuatro P',
        rows: [
          ['Producto', 'Tú'],
          ['Precio', 'No estás en venta'],
          ['Plaza', 'Donde estés tú'],
          ['Promoción', 'No hace falta: ya me convenciste'],
        ],
      },
      { type: 'text', md: 'Marketing, a las 13:00. **Mañana se acaba la semana.**' },
    ],
  },

  // ─── Viernes 18 · EXÁMENES 10:00 y 12:30 · por la tarde, luces de Torrejón ───
  {
    day: 18,
    size: 'm',
    blocks: [
      {
        type: 'text',
        md: md(`
          Hoy, dos: Habilidades Directivas a las 10:00 y Comportamiento Social a las 12:30.

          Cuando salgas, se acabó la semana. Y esta noche, **las luces de Torrejón**.

          Antes de las de verdad, estas. Tócalas.
        `),
      },
      { type: 'experience', name: 'luces' },
    ],
  },

  // ─── Sábado 19 · recuperación ───
  {
    day: 19,
    size: 's',
    blocks: [
      { type: 'text', md: 'Hoy no hay nada que hacer. Ni carta larga, ni juego, ni nada. De verdad.' },
      { type: 'text', md: 'Solo una cosa, si te apetece: **una canción que me recuerda a ti.**' },
      { type: 'embed', provider: 'spotify', id: 'track/64N5BvavEYBpPoUXglzTQL' },
      { type: 'text', md: '*Pista para mañana:* hace un mes de algo.' },
    ],
  },

  // ─── Domingo 20 · PRIMER MES ───
  {
    day: 20,
    size: 'l',
    blocks: [
      {
        type: 'text',
        md: md(`
          Emma:

          Hoy hace un mes. Treinta y un días si cuentas el primero y el de hoy, y yo los cuento.

          Hace un mes estábamos en Oxford Street, en Londres, viendo las luces. Ahí empezó todo.

          No sé hacer balance de un mes, y tampoco quiero, porque esto no va de balances. Lo que sí sé es que me gusta mucho cómo soy cuando estoy contigo, y que tengo ganas de todos los meses que vengan.

          Feliz primer mes.

          *Kike*
        `),
      },
      { type: 'photo', src: '/media/20-oxford-street.jpg', caption: 'Oxford Street, Londres · 20 de noviembre de 2026' },
    ],
  },

  // ─── Lunes 21 · ÚLTIMO EXAMEN 10:00 Fundamentos de Contabilidad y Finanzas ───
  {
    day: 21,
    size: 's',
    blocks: [
      {
        type: 'ficha',
        title: 'Balance de diciembre',
        rows: [
          ['Exámenes hechos', '8'],
          ['Exámenes pendientes', '0'],
          ['Vacaciones', 'Todas'],
        ],
        note: 'Y cuadra.',
      },
      { type: 'text', md: 'Contabilidad, a las 10:00. **El último.** Cuando salgas, se acabó.' },
    ],
  },

  // ─── Martes 22 · Kike trabaja, por la tarde viaje a Burgos · elige un vale para el 23 ───
  {
    day: 22,
    size: 'm',
    blocks: [
      {
        type: 'text',
        md: md(`
          Se acabaron los exámenes y hoy volvemos a casa por Navidad.

          Mañana lo celebramos. **Elige uno de estos cuatro** y el 23 lo hacemos.
        `),
      },
      {
        type: 'voucher',
        id: 'celebra-cena',
        group: 'celebra',
        label: 'Una cena por ahí (el sitio lo elijo yo)',
        whatsappText: 'Para mañana elijo: una cena por ahí. Tú eliges el sitio',
      },
      {
        type: 'voucher',
        id: 'celebra-sorpresa',
        group: 'celebra',
        label: 'Un plan sorpresa: yo me encargo de todo',
        whatsappText: 'Para mañana elijo: plan sorpresa',
      },
      {
        type: 'voucher',
        id: 'celebra-peli',
        group: 'celebra',
        label: 'Tarde de peli y manta (la peli la eliges tú, sin quejas)',
        whatsappText: 'Para mañana elijo: peli y manta. Elijo yo.',
      },
      {
        type: 'voucher',
        id: 'celebra-desayuno',
        group: 'celebra',
        label: 'Un desayuno largo, sin prisa y sin móviles',
        whatsappText: 'Para mañana elijo: desayuno largo sin móviles',
      },
    ],
  },

  // ─── Miércoles 23 · el plan elegido · juego para dos ───
  {
    day: 23,
    size: 'm',
    blocks: [
      {
        type: 'text',
        md: md(`
          Hoy toca el plan que elegiste. Y para cuando estemos juntos, un juego.

          Saca una carta, contamos hasta tres y señalamos a quién le pega más. Si coincidimos, punto para los dos.
        `),
      },
      { type: 'experience', name: 'quien-es-mas' },
    ],
  },

  // ─── Jueves 24 · GRAN FINAL · de día juntos ───
  {
    day: 24,
    size: 'xl',
    blocks: [
      { type: 'experience', name: 'ramo' },
      {
        type: 'text',
        md: md(`
          Emma:

          Veinticuatro puertas. Si las has abierto todas, gracias. Si te has saltado alguna, también: para eso no caducaban.

          Este ramo tiene una flor por cada día de diciembre. Lo he hecho con letras porque las flores de verdad se acaban marchitando, y esto no.

          Ha sido un diciembre raro: exámenes, viajes, prisas. Y aun así, de los mejores que recuerdo.

          No sé qué traerá el año que viene. Sé que quiero pasarlo cerca de ti.

          Y lo que falta, hoy te lo doy en persona.

          Feliz Navidad.

          *Kike*
        `),
      },
      { type: 'photo', src: '/media/24-nosotros.jpg', caption: 'Diciembre de 2026' },
    ],
  },
];

export const doorByDay = new Map(doors.map((d) => [d.day, d]));
