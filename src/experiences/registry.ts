import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { ExperienceName } from '../content/types';

export type ExperienceProps = {
  /** Día de la puerta que la contiene; sirve de semilla. */
  day: number;
};

type Lazy = LazyExoticComponent<ComponentType<ExperienceProps>>;

/**
 * Cada experiencia se carga con React.lazy solo cuando se abre su puerta.
 * Para añadir una: crear src/experiences/<Nombre>.tsx con export default y registrarla aquí, p. ej.
 *   'flor-de-texto': lazy(() => import('./FlorDeTexto')),
 */
export const experiences: Partial<Record<ExperienceName, Lazy>> = {
  ramo: lazy(() => import('./Ramo')),
};

export const experienceTitles: Record<ExperienceName, string> = {
  jardin: 'Jardín',
  'flor-de-texto': 'Flor de texto',
  wordle: 'Wordle de nuestra historia',
  'cuenta-atras': 'Cuenta atrás a Burgos',
  'ruta-tesoro': 'Ruta del tesoro por Burgos',
  fotomaton: 'Fotomatón',
  'modo-estudio': 'Modo estudio',
  'abrelo-cuando': 'Ábrelo cuando…',
  mercado: 'Estudio de mercado',
  'oferta-demanda': 'Oferta y demanda',
  eurovision: 'Eurovisión',
  dafo: 'DAFO',
  'cuatro-p': 'Las cuatro P',
  negocia: 'Negocia conmigo',
  luces: 'Luces de Navidad',
  'treinta-y-una-flores': '31 flores',
  balance: 'Balance',
  wrapped: 'Nuestro primer mes',
  ramo: 'El ramo',
};
