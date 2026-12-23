import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { ExperienceName } from '../content/types';

export type ExperienceProps = {
  /** Día de la puerta que la contiene; sirve de semilla. */
  day: number;
};

type Lazy = LazyExoticComponent<ComponentType<ExperienceProps>>;

/**
 * Cada experiencia se carga con React.lazy solo cuando se abre su puerta.
 * Para añadir una: crear src/experiences/<Nombre>.tsx con export default y registrarla aquí.
 * Las que no están aquí muestran «Esta sorpresa todavía se está preparando».
 */
export const experiences: Partial<Record<ExperienceName, Lazy>> = {
  'flor-de-texto': lazy(() => import('./FlorDeTexto')),
  wordle: lazy(() => import('./Wordle')),
  'cuenta-atras': lazy(() => import('./CuentaAtras')),
  'cartas-viaje': lazy(() => import('./CartasViaje')),
  'modo-estudio': lazy(() => import('./ModoEstudio')),
  'abrelo-cuando': lazy(() => import('./AbreloCuando')),
  'quien-es-mas': lazy(() => import('./QuienEsMas')),
  luces: lazy(() => import('./Luces')),
  'rasca-y-gana': lazy(() => import('./RascaYGana')),
  'progreso-examenes': lazy(() => import('./examenes/Progreso')),
  encuesta: lazy(() => import('./examenes/Encuesta')),
  ticket: lazy(() => import('./examenes/Ticket')),
  parlamento: lazy(() => import('./examenes/Parlamento')),
  dafo: lazy(() => import('./examenes/Dafo')),
  anuncio: lazy(() => import('./examenes/Anuncio')),
  factura: lazy(() => import('./examenes/Factura')),
  balance: lazy(() => import('./examenes/Balance')),
  'jefe-final': lazy(() => import('./examenes/JefeFinal')),
  ramo: lazy(() => import('./Ramo')),
  jardin: lazy(() => import('./Jardin')),
  postal: lazy(() => import('./Postal')),
  vinilos: lazy(() => import('./Vinilos')),
  'paseo-londres': lazy(() => import('./PaseoLondres')),
  'mapa-viaje': lazy(() => import('./MapaViaje')),
  galletas: lazy(() => import('./Galletas')),
  noel: lazy(() => import('./prorroga/Noel')),
  embarque: lazy(() => import('./prorroga/Embarque')),
  'alli-y-aqui': lazy(() => import('./prorroga/AlliYAqui')),
  moviola: lazy(() => import('./prorroga/Moviola')),
  comite: lazy(() => import('./prorroga/Comite')),
  gancho: lazy(() => import('./prorroga/Gancho')),
  campanadas: lazy(() => import('./prorroga/Campanadas')),
  temporada: lazy(() => import('./prorroga/Temporada')),
};

export const experienceTitles: Record<ExperienceName, string> = {
  jardin: 'El jardín de diciembre',
  'flor-de-texto': 'Flor de texto',
  wordle: 'Wordle de nuestra historia',
  'cuenta-atras': 'Cuenta atrás',
  'cartas-viaje': 'Cartas para el viaje',
  'modo-estudio': 'Modo estudio',
  'abrelo-cuando': 'Ábrelo cuando…',
  luces: 'Luces de Navidad',
  'rasca-y-gana': 'Rasca y gana',
  'progreso-examenes': 'Exámenes',
  encuesta: 'Encuesta',
  ticket: 'Ticket',
  parlamento: 'Parlamento Europeo',
  dafo: 'DAFO',
  anuncio: 'Anuncio',
  factura: 'Factura',
  balance: 'El balance',
  'jefe-final': 'Jefe final',
  'quien-es-mas': '¿Quién es más probable que…?',
  ramo: 'El ramo',
  postal: 'Postal desde Burgos',
  vinilos: 'La tienda de discos',
  'paseo-londres': 'Londres, otra vez',
  'mapa-viaje': 'Camino a Burgos',
  galletas: 'Galletas de jengibre',
  noel: 'Papá Noel, después del turno',
  embarque: 'Tarjeta de embarque',
  'alli-y-aqui': 'Allí y aquí',
  moviola: 'La moviola',
  comite: 'Comité de disciplina',
  gancho: 'La máquina de gancho',
  campanadas: 'Las campanadas',
  temporada: 'Temporada 2027',
};
