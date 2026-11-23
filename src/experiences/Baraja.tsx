import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';

export type Carta = { tipo: string; texto: string };

function shuffle<T>(list: T[]) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Baraja de cartas: se barajan al abrir y cada toque saca la siguiente. */
export function Baraja({ cartas, boton = 'Otra carta', pie }: { cartas: Carta[]; boton?: string; pie?: string }) {
  const deck = useMemo(() => shuffle(cartas), [cartas]);
  const [index, setIndex] = useState(0);
  const card = deck[index % deck.length];
  const next = () => setIndex((i) => i + 1);

  return (
    <div className="cartas">
      <div className="cartas-mesa">
        <span className="cartas-mazo" aria-hidden />
        <AnimatePresence mode="wait" initial={false}>
          <motion.button
            key={index}
            type="button"
            className="carta"
            onClick={next}
            initial={{ rotateY: -80, opacity: 0, y: 8 }}
            animate={{ rotateY: 0, opacity: 1, y: 0 }}
            exit={{ rotateY: 80, opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            aria-label={`${card.tipo} ${card.texto}. Toca para sacar otra carta.`}
          >
            <span className="carta-tipo">{card.tipo}</span>
            <span className="carta-texto">{card.texto}</span>
            <span className="carta-num">
              {(index % deck.length) + 1} / {deck.length}
            </span>
          </motion.button>
        </AnimatePresence>
      </div>
      <button type="button" className="btn btn-gold" onClick={next}>
        {boton}
      </button>
      {pie && <p className="cartas-pie">{pie}</p>}
    </div>
  );
}
