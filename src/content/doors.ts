import type { Door } from './types';

/**
 * Orden fijo en el que aparecen las puertas en la rejilla.
 * Los tamaños están elegidos para que la rejilla de 4 columnas quede sin huecos.
 */
export const gridOrder = [
  13, 4, 20, 9, 24, 2, 17, 11, 6, 22, 15, 1, 19, 8, 23, 5, 12, 18, 3, 16, 10, 21, 7, 14,
];

/** Frase de ánimo al final de cada pieza de examen. */
const animo = (asignatura: string) => ({
  type: 'text' as const,
  md: `[[ESCRIBIR: frase de ánimo para ${asignatura}]]`,
});

export const doors: Door[] = [
  {
    day: 1,
    size: 'm',
    blocks: [
      { type: 'text', md: '[[ESCRIBIR: carta corta de bienvenida]]\n\nSin prisa: las puertas esperan.' },
      { type: 'experience', name: 'jardin' },
    ],
  },
  {
    day: 2,
    size: 's',
    blocks: [
      { type: 'text', md: '**Para charlar hoy en persona:**\n\n[[ESCRIBIR: una pregunta para responder juntos]]' },
      {
        type: 'voucher',
        id: 'abrazo-1',
        label: 'Vale por el primer abrazo de diciembre',
        whatsappText: 'Canjeo el vale: el primer abrazo de diciembre',
      },
    ],
  },
  {
    day: 3,
    size: 's',
    blocks: [
      { type: 'experience', name: 'flor-de-texto' },
      { type: 'text', md: '[[ESCRIBIR: frase que forma los pétalos de la flor]]' },
    ],
  },
  {
    day: 4,
    size: 's',
    blocks: [
      { type: 'text', md: 'Cinco letras, seis intentos. Solo tú puedes acertarlas.' },
      { type: 'experience', name: 'wordle' },
    ],
  },
  {
    day: 5,
    size: 's',
    blocks: [
      { type: 'experience', name: 'cuenta-atras' },
      { type: 'text', md: '[[ESCRIBIR: mensaje para la víspera de Burgos]]' },
    ],
  },
  {
    day: 6,
    size: 'l',
    blocks: [
      { type: 'text', md: 'Hoy la puerta se abre paseando. Cinco acertijos, cinco sitios de Burgos.' },
      { type: 'experience', name: 'ruta-tesoro' },
    ],
  },
  {
    day: 7,
    size: 's',
    blocks: [
      { type: 'text', md: 'Cuatro fotos, una tira. Nada se sube a ningún sitio.' },
      { type: 'experience', name: 'fotomaton' },
    ],
  },
  {
    day: 8,
    size: 'l',
    blocks: [{ type: 'text', md: '[[ESCRIBIR: carta larga para antes de los exámenes]]' }],
  },
  {
    day: 9,
    size: 's',
    blocks: [
      { type: 'text', md: 'Un regalo para todo diciembre: 25 minutos de estudio y una flor que crece contigo.' },
      { type: 'experience', name: 'modo-estudio' },
    ],
  },
  {
    day: 10,
    size: 'm',
    blocks: [
      { type: 'text', md: '[[ESCRIBIR: carta de víspera de diez líneas]]' },
      {
        type: 'voucher',
        id: 'pausa-10',
        label: 'Vale por una pausa de diez minutos',
        whatsappText: 'Canjeo el vale: una pausa de diez minutos',
      },
    ],
  },
  {
    day: 11,
    size: 's',
    blocks: [{ type: 'experience', name: 'mercado' }, animo('Investigación Comercial')],
  },
  {
    day: 12,
    size: 's',
    blocks: [
      { type: 'embed', provider: 'spotify', id: '[[ESCRIBIR: id de la lista de Spotify, p. ej. playlist/37i9...]]' },
      { type: 'voice', src: '/media/voz-12.m4a', label: '[[ESCRIBIR: título de la nota de voz]]' },
    ],
  },
  {
    day: 13,
    size: 's',
    blocks: [
      { type: 'text', md: 'Cuatro sobres para cuando los necesites. Se quedan aquí hasta el 24.' },
      { type: 'experience', name: 'abrelo-cuando' },
    ],
  },
  {
    day: 14,
    size: 's',
    blocks: [{ type: 'experience', name: 'oferta-demanda' }, animo('Fundamentos de Economía')],
  },
  {
    day: 15,
    size: 's',
    blocks: [{ type: 'experience', name: 'eurovision' }, animo('Sector Exterior y Políticas de la UE')],
  },
  {
    day: 16,
    size: 'l',
    blocks: [{ type: 'experience', name: 'dafo' }, animo('Dirección Estratégica')],
  },
  {
    day: 17,
    size: 's',
    blocks: [{ type: 'experience', name: 'cuatro-p' }, animo('Marketing')],
  },
  {
    day: 18,
    size: 'm',
    blocks: [],
    phases: [
      {
        fromTime: '00:00',
        blocks: [{ type: 'experience', name: 'negocia' }, animo('Habilidades Directivas y Comportamiento Social')],
      },
      {
        fromTime: '18:00',
        blocks: [
          { type: 'text', md: 'Exámenes cerrados. Ahora, luces.' },
          { type: 'experience', name: 'luces' },
        ],
      },
    ],
  },
  {
    day: 19,
    size: 's',
    blocks: [
      { type: 'text', md: 'Hoy no hay nada que hacer. De verdad.' },
      {
        type: 'voucher',
        id: 'descanso-19',
        label: '[[ESCRIBIR: vale del día de descanso]]',
        whatsappText: '[[ESCRIBIR: texto que te llega al canjearlo]]',
      },
      { type: 'text', md: '*Pista para mañana:* [[ESCRIBIR: primera pista del día 20]]' },
    ],
  },
  {
    day: 20,
    size: 'l',
    blocks: [
      { type: 'experience', name: 'treinta-y-una-flores' },
      { type: 'text', md: '[[ESCRIBIR: carta del primer mes]]' },
    ],
  },
  {
    day: 21,
    size: 's',
    blocks: [{ type: 'experience', name: 'balance' }, animo('Contabilidad y Finanzas, el último')],
  },
  {
    day: 22,
    size: 'm',
    blocks: [
      { type: 'text', md: 'Se acabaron los exámenes. Elige uno.' },
      { type: 'voucher', id: 'celebra-1', label: '[[ESCRIBIR: vale de celebración 1]]', whatsappText: 'Canjeo el vale 1' },
      { type: 'voucher', id: 'celebra-2', label: '[[ESCRIBIR: vale de celebración 2]]', whatsappText: 'Canjeo el vale 2' },
      { type: 'voucher', id: 'celebra-3', label: '[[ESCRIBIR: vale de celebración 3]]', whatsappText: 'Canjeo el vale 3' },
      { type: 'voucher', id: 'celebra-4', label: '[[ESCRIBIR: vale de celebración 4]]', whatsappText: 'Canjeo el vale 4' },
    ],
  },
  {
    day: 23,
    size: 'm',
    blocks: [{ type: 'experience', name: 'wrapped' }],
  },
  {
    day: 24,
    size: 'xl',
    blocks: [
      { type: 'experience', name: 'ramo' },
      { type: 'text', md: '[[ESCRIBIR: carta larga del 24]]' },
    ],
  },
];

export const doorByDay = new Map(doors.map((d) => [d.day, d]));
