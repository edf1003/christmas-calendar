import { useCallback, useSyncExternalStore } from 'react';
import { config } from '../content/config';
import { isPreview } from './clock';

// La vista previa usa claves aparte para no tocar lo que ella ha abierto.
const prefix = config.storagePrefix + (isPreview ? 'preview:' : '');

const cache = new Map<string, unknown>();
const listeners = new Map<string, Set<() => void>>();

function read<T>(key: string, fallback: T): T {
  if (cache.has(key)) return cache.get(key) as T;
  let value = fallback;
  try {
    const raw = localStorage.getItem(prefix + key);
    if (raw != null) value = JSON.parse(raw) as T;
  } catch {
    /* sin almacenamiento o dato corrupto: valor por defecto */
  }
  cache.set(key, value);
  return value;
}

function write(key: string, value: unknown) {
  cache.set(key, value);
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value));
  } catch {
    /* almacenamiento no disponible: dura hasta recargar */
  }
  listeners.get(key)?.forEach((l) => l());
}

export function clearStored(key: string) {
  cache.delete(key);
  try {
    localStorage.removeItem(prefix + key);
  } catch {
    /* nada */
  }
  listeners.get(key)?.forEach((l) => l());
}

/** Borra todo lo guardado con el prefijo actual (en vista previa, solo lo de la vista previa). */
export function clearAllStored() {
  const keys = new Set(cache.keys());
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(prefix)) keys.add(k.slice(prefix.length));
    }
  } catch {
    /* sin almacenamiento */
  }
  keys.forEach((k) => clearStored(k));
}

/** Estado persistido en localStorage y compartido entre todos los componentes que usan la misma clave. */
export function useStored<T>(key: string, fallback: T) {
  const subscribe = useCallback(
    (cb: () => void) => {
      const set = listeners.get(key) ?? new Set();
      set.add(cb);
      listeners.set(key, set);
      return () => set.delete(cb);
    },
    [key],
  );
  const value = useSyncExternalStore(subscribe, () => read(key, fallback));
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = read(key, fallback);
      write(key, typeof next === 'function' ? (next as (p: T) => T)(prev) : next);
    },
    // fallback se usa solo la primera vez que se lee la clave
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
  return [value, set] as const;
}

const empty: never[] = [];

/** Conjunto de ids persistido (puertas abiertas, vales canjeados...). */
export function useStoredSet<T extends string | number>(key: string) {
  const [list, setList] = useStored<T[]>(key, empty);
  const has = useCallback((id: T) => list.includes(id), [list]);
  const add = useCallback((id: T) => setList((l) => (l.includes(id) ? l : [...l, id])), [setList]);
  return { list, has, add };
}
