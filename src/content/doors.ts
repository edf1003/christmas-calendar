import { sorpresasNoche } from './sorpresas';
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
 *   5-6: finde, viaje a casa (Burgos), aún sin saber si sábado o domingo · 7 y 8 en Burgos.
 *   Exámenes: 11 (10:00), 14 (10:00), 15 (10:00), 16 (12:30), 17 (13:00), 18 (10:00 y 12:30), 21 (10:00).
 *   4 (viernes): cena, la recojo yo (vale del día 3) · 18 por la tarde: luces de Torrejón (entradas compradas) · 20: primer mes.
 *   22: Kike trabaja y por la tarde viaje a Burgos por Navidad · 23: el plan del vale elegido · 24: de día juntos.
 *   Regla: los días de examen la puerta se lee en menos de 30 segundos y no pide nada.
 *
 * FORMATO DE TEXTO: **negrita**, *cursiva*, ==resaltado en dorado==, !!resaltado en rojo!!, línea en blanco = párrafo nuevo.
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

          *P. D.: esta noche te llevo una cosita.*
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
          ¿Qué te apetece merendar?

          Yo invito.
        `),
      },
    ],
  },

  // ─── Jueves 3 · libre · Candado: el código es nuestro número de la suerte (4) ───
  {
    day: 3,
    size: 's',
    blocks: [
      {
        type: 'text',
        md: 'Hoy la puerta viene con candado. La combinación ya la sabes: **nuestro número de la suerte.**',
      },
      {
        type: 'candado',
        id: 'dia-3',
        code: '4',
        prompt: 'Nuestro número de la suerte',
        hint: 'Pista: es de una sola cifra, y es el de los dos.',
        blocks: [
          {
            type: 'text',
            md: md(`
              **Mañana, viernes, te invito a cenar.**

              Está todo preparado: la reserva hecha y yo pasando a recogerte. Tú no tienes que preocuparte de nada.

              Solo de una cosa: ponte !!tus mejores tacones!!.
            `),
          },
        ],
      },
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

  // ─── Sábado 5 · finde de viaje a casa (aún sin día fijo) · Postal con playlist ───
  {
    day: 5,
    size: 's',
    blocks: [
      {
        type: 'text',
        md: md(`
          Este finde volvemos a casa por un rato. Te ha llegado correo.
        `),
      },
      // El texto y la playlist de la postal se cambian en src/content/experiencias.ts (postal)
      { type: 'experience', name: 'postal' },
    ],
  },

  // ─── Domingo 6 · finde de viaje a casa · Fotos de Londres y el próximo viaje ───
  {
    day: 6,
    size: 'l',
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

  // ─── Lunes 7 · en Burgos · Las preguntitas de la noche ───
  {
    day: 7,
    size: 's',
    blocks: [
      {
        type: 'text',
        md: md(`
          Esta puerta se abre mejor de noche.

          Ya has conocido a mis padres. ==Y yo quiero seguir conociéndote a ti.==

          Así que, cuando todo esté en calma, vamos a jugar a las preguntitas. Saca una carta y contestamos los dos.

          Una sola regla: lo que se cuente esta noche, con la verdad por delante.

          *¿Te atreves?*
        `),
      },
      { type: 'experience', name: 'cartas-viaje' },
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

          Cuando te sientes a estudiar, pulsa **Empezar**: son 25 minutos y la flor crece mientras estudias.

          Y cada vez que acabes uno, ==te espera algo mío== para el descanso: una foto, un mensaje… Cuantos más hagas, más abres.

          Vuelve a esta puerta cada día de estudio hasta el 21.
        `),
      },
      { type: 'experience', name: 'modo-estudio' },
    ],
  },

  // ─── Jueves 10 · víspera del primer examen · ánimo para estudiar + vale de descanso ───
  {
    day: 10,
    size: 'm',
    blocks: [
      {
        type: 'text',
        md: md(`
          Hoy toca estudiar, y lo vas a hacer **a tu ritmo.**

          No hace falta que lo sepas todo. Hace falta que repases lo importante, que vayas paso a paso y que no te exijas de más.

          Cada hora que pasas con los apuntes es una hora que mañana vas a agradecer. ==Y lo estás haciendo mucho mejor de lo que crees.==

          Cuando se te junte todo, para un rato. Y para que pararte te apetezca de verdad, hoy te invito yo.

          Te espero al otro lado. *Kike*
        `),
      },
      {
        type: 'voucher',
        id: 'descanso-merienda-10',
        group: 'descanso-10',
        label: 'Vale por un descanso con merienda, a la hora que tú elijas',
        whatsappText: 'Canjeo el vale: descanso con merienda. ¿Cuándo me recoges?',
      },
      {
        type: 'voucher',
        id: 'descanso-cena-10',
        group: 'descanso-10',
        label: 'Vale por un descanso con cena, a la hora que tú elijas',
        whatsappText: 'Canjeo el vale: descanso con cena. ¿Cuándo me recoges?',
      },
    ],
  },

  // ─── Viernes 11 · EXAMEN 10:00 Investigación Comercial (II) ───
  {
    day: 11,
    size: 's',
    blocks: [
      { type: 'experience', name: 'progreso-examenes' },
      { type: 'examen', items: [{ hora: '10:00', asignatura: 'Investigación Comercial' }] },
      { type: 'experience', name: 'encuesta' },
      { type: 'text', md: '**Tú puedes.**' },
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
      { type: 'experience', name: 'progreso-examenes' },
      { type: 'examen', items: [{ hora: '10:00', asignatura: 'Fundamentos de Economía' }] },
      { type: 'experience', name: 'ticket' },
      { type: 'text', md: 'Todo pagado. **Tú a lo tuyo.**' },
    ],
  },

  // ─── Martes 15 · EXAMEN 10:00 Sector Exterior y Políticas de la UE ───
  {
    day: 15,
    size: 's',
    blocks: [
      { type: 'experience', name: 'progreso-examenes' },
      { type: 'examen', items: [{ hora: '10:00', asignatura: 'Sector Exterior y Políticas de la UE' }] },
      { type: 'experience', name: 'parlamento' },
      { type: 'text', md: 'Ley aprobada. **Ahora, el examen.**' },
    ],
  },

  // ─── Miércoles 16 · EXAMEN 12:30 Dirección Estratégica ───
  {
    day: 16,
    size: 'l',
    blocks: [
      { type: 'experience', name: 'progreso-examenes' },
      { type: 'examen', items: [{ hora: '12:30', asignatura: 'Dirección Estratégica' }] },
      { type: 'experience', name: 'dafo' },
      { type: 'text', md: 'Desayuna, repasa el esquema y **entra tranquila.**' },
    ],
  },

  // ─── Jueves 17 · EXAMEN 13:00 Fundamentos y Estrategias de Marketing ───
  {
    day: 17,
    size: 's',
    blocks: [
      { type: 'experience', name: 'progreso-examenes' },
      { type: 'examen', items: [{ hora: '13:00', asignatura: 'Fundamentos y Estrategias de Marketing' }] },
      { type: 'experience', name: 'anuncio' },
      { type: 'text', md: 'Este te lo vendes sola. **Mañana se acaba la semana.**' },
    ],
  },

  // ─── Viernes 18 · EXÁMENES 10:00 y 12:30 · por la tarde, luces de Torrejón ───
  {
    day: 18,
    size: 'm',
    blocks: [
      { type: 'experience', name: 'progreso-examenes' },
      {
        type: 'examen',
        items: [
          { hora: '10:00', asignatura: 'Habilidades Directivas' },
          { hora: '12:30', asignatura: 'Comportamiento Social en los Negocios' },
        ],
      },
      {
        type: 'text',
        md: md(`
          Cuando salgas, se acabó la semana. Y esta noche, **las luces de Torrejón**.

          ==Ya tengo las entradas==, así que no tienes excusa.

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
      { type: 'text', md: 'Hoy no hay nada que hacer. Ni carta larga, ni examen, ni nada. De verdad.' },
      { type: 'text', md: 'Solo una cosa, si te apetece: **date una vuelta por esta tienda.** Todo lo que te lleves es gratis.' },
      { type: 'experience', name: 'vinilos' },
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
      { type: 'text', md: 'Y como un mes es poco para olvidarlo, **volvamos a dar aquel paseo.** Mejor a pantalla completa.' },
      { type: 'experience', name: 'paseo-londres' },
      { type: 'photo', src: '/media/20-oxford-street.jpg', caption: 'Oxford Street, Londres · 20 de noviembre de 2026' },
    ],
  },

  // ─── Lunes 21 · ÚLTIMO EXAMEN 10:00 Fundamentos de Contabilidad y Finanzas ───
  {
    day: 21,
    size: 's',
    blocks: [
      { type: 'experience', name: 'progreso-examenes' },
      { type: 'examen', items: [{ hora: '10:00', asignatura: 'Fundamentos de Contabilidad y Finanzas' }] },
      { type: 'experience', name: 'factura' },
      { type: 'text', md: '**El último.** Cuando salgas, se acabó.' },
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

// Las sorpresas de la noche (src/content/sorpresas.ts) se añaden al final de su puerta.
for (const door of doors) {
  const s = sorpresasNoche[door.day];
  if (s) door.blocks = [...door.blocks, { type: 'sorpresa', ...s }];
}

export const doorByDay = new Map(doors.map((d) => [d.day, d]));
