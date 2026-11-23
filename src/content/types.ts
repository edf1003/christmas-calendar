export type ExperienceName =
  | 'jardin'
  | 'flor-de-texto'
  | 'wordle'
  | 'cuenta-atras'
  | 'ruta-tesoro'
  | 'fotomaton'
  | 'modo-estudio'
  | 'abrelo-cuando'
  | 'mercado'
  | 'oferta-demanda'
  | 'eurovision'
  | 'dafo'
  | 'cuatro-p'
  | 'negocia'
  | 'luces'
  | 'treinta-y-una-flores'
  | 'balance'
  | 'wrapped'
  | 'ramo';

export type Block =
  | { type: 'text'; md: string }
  | { type: 'photo'; src: string; caption?: string }
  | { type: 'voice'; src: string; label?: string }
  | { type: 'embed'; provider: 'spotify' | 'youtube'; id: string }
  | { type: 'voucher'; id: string; label: string; whatsappText: string }
  | { type: 'experience'; name: ExperienceName };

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
