import { AnimatePresence, motion } from 'framer-motion';
import type { ReactNode } from 'react';
import type { IconoSorpresa } from '../../content/sorpresas';
import { hearts, originOf } from '../../lib/celebrate';
import { doorState, parseTime } from '../../lib/clock';
import { useStored } from '../../lib/storage';
import { useNow } from '../../lib/useNow';

type Props = { day: number; hora: string; titulo: string; texto: string; icono: IconoSorpresa };

/** Dibujitos de los detalles (trazo dorado, relleno rosa). */
const ICONOS: Record<IconoSorpresa, ReactNode> = {
  flor: (
    <>
      <path d="M24 42V24" className="ic-tallo" />
      <path d="M24 34c-5-1-8-4-8-8 4 0 7 3 8 8z" className="ic-hoja" />
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="24" cy="12" rx="4.5" ry="7" transform={`rotate(${a} 24 18)`} className="ic-petalo" />
      ))}
      <circle cx="24" cy="18" r="3.5" className="ic-centro" />
    </>
  ),
  ramo: (
    <>
      <path d="M16 44l8-18 8 18z" className="ic-papel" />
      {[
        [17, 16],
        [24, 11],
        [31, 16],
        [20, 22],
        [28, 22],
      ].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="5" className="ic-petalo" />
          <circle cx={x} cy={y} r="1.8" className="ic-centro" />
        </g>
      ))}
    </>
  ),
  chocolate: (
    <>
      <rect x="11" y="8" width="26" height="32" rx="3" className="ic-choco" />
      <path d="M11 18h26M11 28h26M24 8v32" className="ic-linea" />
      <path d="M11 30l26-8v18H11z" className="ic-papel" />
    </>
  ),
  cafe: (
    <>
      <path d="M12 18h20v14a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8z" className="ic-papel" />
      <path d="M32 21h3a4 4 0 0 1 0 8h-3" className="ic-linea" />
      <path d="M18 6c-2 3 2 5 0 8M24 6c-2 3 2 5 0 8" className="ic-linea" />
    </>
  ),
  taza: (
    <>
      <path d="M10 20h24v10a10 10 0 0 1-10 10h-4a10 10 0 0 1-10-10z" className="ic-petalo" />
      <path d="M34 23h2a4 4 0 0 1 0 8h-3" className="ic-linea" />
      <path d="M22 20v-8h6v5" className="ic-linea" />
      <rect x="26" y="15" width="6" height="5" rx="1" className="ic-papel" />
    </>
  ),
  carta: (
    <>
      <rect x="7" y="13" width="34" height="24" rx="3" className="ic-papel" />
      <path d="M7 15l17 12 17-12" className="ic-linea" />
      <circle cx="24" cy="27" r="4" className="ic-centro" />
    </>
  ),
  vela: (
    <>
      <rect x="16" y="20" width="16" height="22" rx="3" className="ic-papel" />
      <path d="M24 20v-4" className="ic-linea" />
      <path d="M24 6c4 5 3 9 0 10-3-1-4-5 0-10z" className="ic-centro" />
    </>
  ),
  regalo: (
    <>
      <rect x="9" y="20" width="30" height="20" rx="2" className="ic-petalo" />
      <rect x="7" y="14" width="34" height="7" rx="2" className="ic-papel" />
      <path d="M24 14v26M24 14c-3-6-10-6-9-2s6 2 9 2zM24 14c3-6 10-6 9-2s-6 2-9 2z" className="ic-linea" />
    </>
  ),
};

function Icono({ icono }: { icono: IconoSorpresa }) {
  return (
    <svg className="sorpresa-icono" viewBox="0 0 48 48" aria-hidden>
      {ICONOS[icono]}
    </svg>
  );
}

function faltan(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/**
 * Sorpresa de la noche (src/content/sorpresas.ts): hasta su hora se ve un regalito cerrado
 * con cuenta atrás; a partir de entonces se abre con un toque y anuncia el detalle.
 */
export function SorpresaBlock({ day, hora, titulo, texto, icono }: Props) {
  const now = useNow();
  const [opened, setOpened] = useStored<boolean>(`sorpresa-${day}`, false);
  const left = parseTime(hora) - now.minutes;
  const ready = doorState(day, now) !== 'today' || left <= 0;

  return (
    <div className="block sorpresa" data-ready={ready || undefined}>
      <span className="sorpresa-kicker">Sorpresa de esta noche</span>
      <AnimatePresence mode="wait" initial={false}>
        {!opened ? (
          <motion.button
            key="cerrada"
            type="button"
            className="sorpresa-cerrada"
            disabled={!ready}
            onClick={(e) => {
              hearts(originOf(e.currentTarget));
              setOpened(true);
            }}
            exit={{ opacity: 0, scale: 0.85, y: -10, transition: { duration: 0.3 } }}
          >
            <motion.svg
              className="sorpresa-caja"
              viewBox="0 0 64 64"
              aria-hidden
              animate={ready ? { rotate: [0, -7, 7, -4, 4, 0], y: [0, -3, 0] } : { y: [0, -2, 0] }}
              transition={ready ? { duration: 0.9, repeat: Infinity, repeatDelay: 1.2 } : { duration: 3, repeat: Infinity }}
            >
              <rect x="10" y="28" width="44" height="30" rx="4" className="sc-caja" />
              <rect x="6" y="19" width="52" height="11" rx="3" className="sc-tapa" />
              <rect x="29" y="19" width="6" height="39" className="sc-cinta" />
              <path d="M32 19c-5-9-15-9-14-3s10 4 14 3zM32 19c5-9 15-9 14-3s-10 4-14 3z" className="sc-cinta" />
            </motion.svg>
            <span className="sorpresa-cerrada-texto">
              {ready ? (
                <>
                  <strong>Ya puedes abrirla</strong>
                  <small>Toca el regalo</small>
                </>
              ) : (
                <>
                  <strong>Se abre a las {hora}</strong>
                  <small>Faltan {faltan(left)}</small>
                </>
              )}
            </span>
          </motion.button>
        ) : (
          <motion.div
            key="abierta"
            className="sorpresa-abierta"
            initial={{ opacity: 0, y: 18, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', damping: 18, stiffness: 200 }}
          >
            <motion.div
              initial={{ y: 26, scale: 0.4, rotate: -20 }}
              animate={{ y: 0, scale: 1, rotate: 0 }}
              transition={{ type: 'spring', damping: 11, stiffness: 180, delay: 0.1 }}
            >
              <Icono icono={icono} />
            </motion.div>
            <div>
              <p className="sorpresa-titulo">{titulo}</p>
              <p className="sorpresa-texto">{texto}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
