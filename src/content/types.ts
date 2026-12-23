import type { IconoSorpresa } from './sorpresas';

export type ExperienceName =
  | 'jardin'
  | 'flor-de-texto'
  | 'wordle'
  | 'cuenta-atras'
  | 'cartas-viaje'
  | 'modo-estudio'
  | 'abrelo-cuando'
  | 'luces'
  | 'quien-es-mas'
  | 'rasca-y-gana'
  | 'progreso-examenes'
  | 'encuesta'
  | 'ticket'
  | 'parlamento'
  | 'dafo'
  | 'anuncio'
  | 'factura'
  | 'balance'
  | 'jefe-final'
  | 'ramo'
  | 'postal'
  | 'vinilos'
  | 'paseo-londres'
  | 'mapa-viaje'
  | 'galletas'
  // La prórroga (25 de diciembre – 1 de enero)
  | 'acta'
  | 'embarque'
  | 'alli-y-aqui'
  | 'moviola'
  | 'comite'
  | 'manten-el-dedo'
  | 'campanadas'
  | 'temporada';

export type Block =
  | { type: 'text'; md: string }
  | { type: 'photo'; src: string; caption?: string }
  | { type: 'gallery'; photos: { src: string; caption?: string }[] }
  | { type: 'voice'; src: string; label?: string }
  | { type: 'embed'; provider: 'spotify' | 'youtube'; id: string }
  /** Vale canjeable. Con `group`, solo se puede canjear uno de los vales del mismo grupo. */
  | { type: 'voucher'; id: string; label: string; whatsappText: string; group?: string }
  /** Cabecera de los días de examen: hora y asignatura (uno o varios). */
  | { type: 'examen'; items: { hora: string; asignatura: string }[] }
  /** Tarjeta sencilla con título y filas (dato · valor). */
  | { type: 'ficha'; title: string; rows: [string, string][]; note?: string }
  | { type: 'experience'; name: ExperienceName }
  /** Candado con combinación: el contenido de dentro solo se ve al acertar el código. */
  | { type: 'candado'; id: string; code: string; prompt: string; hint?: string; blocks: Block[] }
  /** Sorpresa de la noche (ver src/content/sorpresas.ts): se abre a partir de una hora. */
  | { type: 'sorpresa'; hora: string; titulo: string; texto: string; icono: IconoSorpresa };

export type DoorSize = 's' | 'm' | 'l' | 'xl';

export type Phase = {
  /** Hora de Madrid a partir de la que se ve esta fase, "HH:MM". */
  fromTime: string;
  blocks: Block[];
};

export type Door = {
  day: number;
  size: DoorSize;
  blocks: Block[];
  phases?: Phase[];
};
