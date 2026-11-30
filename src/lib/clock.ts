import { config } from '../content/config';
import type { Block, Door } from '../content/types';

/** Fecha y hora "de pared" en Madrid. */
export type MadridNow = { year: number; month: number; day: number; minutes: number };

const parts = new Intl.DateTimeFormat('en-GB', {
  timeZone: config.timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function toMadrid(date: Date): MadridNow {
  const p = Object.fromEntries(parts.formatToParts(date).map((x) => [x.type, x.value]));
  return {
    year: Number(p.year),
    month: Number(p.month),
    day: Number(p.day),
    minutes: Number(p.hour) * 60 + Number(p.minute),
  };
}

/** Ruta secreta de revisión, p. ej. "/sju6w4-gbkaf4-fn8ymp". */
export const previewRoute = `/${config.previewPath}`;

/**
 * La vista de revisión solo existe en la ruta secreta (config.previewPath):
 *   /<ruta>                 → todas las puertas en lista
 *   /<ruta>?vista=rejilla   → la rejilla como la ve Emma, todo abierto
 *   ...&now=2026-12-18T19:00 → simula esa fecha y hora de Madrid
 * Cualquier otra ruta es la de Emma.
 */
function readUrl() {
  if (typeof window === 'undefined') return { preview: false, simulated: null as MadridNow | null };
  const q = new URLSearchParams(window.location.search);
  const path = window.location.pathname.replace(/\/+$/, '');
  const preview = path === previewRoute;
  const now = q.get('now');
  let simulated: MadridNow | null = null;
  const m = preview && now ? /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(now) : null;
  if (m) {
    simulated = {
      year: +m[1],
      month: +m[2],
      day: +m[3],
      minutes: (m[4] ? +m[4] : 0) * 60 + (m[5] ? +m[5] : 0),
    };
  }
  return { preview, simulated };
}

const url = readUrl();
/** Vista previa activa. */
export const isPreview = url.preview;
/** En la ruta de revisión, por defecto se ven todas las puertas en lista (salvo ?vista=rejilla). */
export const isOverview =
  url.preview && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('vista') !== 'rejilla';
/** En vista previa sin fecha simulada, todas las puertas y fases se ven abiertas. */
export const forceAllOpen = url.preview && !url.simulated;
export const simulatedNow = url.simulated;

const loadedAt = Date.now();

/**
 * Milisegundos "ahora" para relojes en tiempo real (cuenta atrás…).
 * En vista previa con &now= parte de la hora simulada (Madrid en diciembre = UTC+1) y avanza normal.
 */
export function nowMs(): number {
  if (!simulatedNow) return Date.now();
  const { year, month, day, minutes } = simulatedNow;
  const base = Date.UTC(year, month - 1, day, Math.floor(minutes / 60) - 1, minutes % 60);
  return base + (Date.now() - loadedAt);
}

export function currentMadrid(): MadridNow {
  return simulatedNow ?? toMadrid(new Date());
}

/** Comparación por día: negativo si a < b. */
function compareDay(a: MadridNow, y: number, m: number, d: number) {
  return a.year - y || a.month - m || a.day - d;
}

export type DoorState = 'locked' | 'today' | 'available';

export function doorState(day: number, now: MadridNow): DoorState {
  if (forceAllOpen) return 'available';
  const c = compareDay(now, config.year, 12, day);
  if (c < 0) return 'locked';
  if (c === 0) return 'today';
  return 'available';
}

export function parseTime(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
}

export type VisibleContent = {
  blocks: Block[];
  /** Hora de la próxima fase de hoy, si queda alguna. */
  nextPhaseAt: string | null;
};

/**
 * El día de la puerta se ve solo la fase actual; cuando el día ya pasó, se ven todas.
 */
export function visibleContent(door: Door, now: MadridNow): VisibleContent {
  const phases = [...(door.phases ?? [])].sort((a, b) => parseTime(a.fromTime) - parseTime(b.fromTime));
  if (!phases.length) return { blocks: door.blocks, nextPhaseAt: null };

  if (doorState(door.day, now) !== 'today') {
    return { blocks: [...door.blocks, ...phases.flatMap((p) => p.blocks)], nextPhaseAt: null };
  }

  const current = phases.filter((p) => parseTime(p.fromTime) <= now.minutes).pop();
  const next = phases.find((p) => parseTime(p.fromTime) > now.minutes);
  return {
    blocks: [...door.blocks, ...(current?.blocks ?? [])],
    nextPhaseAt: next?.fromTime ?? null,
  };
}

/** Milisegundos hasta el próximo cambio de minuto, para refrescar estados sin intervalos rápidos. */
export function msToNextMinute() {
  return 60_000 - (Date.now() % 60_000) + 50;
}

const months = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

export function formatDecember(day: number) {
  return `${day} de ${months[11]}`;
}

/** Días que faltan desde hoy hasta el día de diciembre indicado (0 si es hoy o ya pasó). */
export function daysUntil(day: number, now: MadridNow) {
  const a = Date.UTC(now.year, now.month - 1, now.day);
  const b = Date.UTC(config.year, 11, day);
  return Math.max(0, Math.round((b - a) / 86_400_000));
}
