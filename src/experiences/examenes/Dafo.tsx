import { useState } from 'react';
import { dafo } from '../../content/experiencias';

/** Día 16: el DAFO como cuatro cartas boca abajo que se giran al tocarlas. */
export default function Dafo() {
  const [flipped, setFlipped] = useState<boolean[]>(() => dafo.map(() => false));
  const toggle = (i: number) => setFlipped((f) => f.map((v, j) => (j === i ? !v : v)));

  return (
    <div className="dafo">
      <p className="dafo-pista">Tu DAFO de hoy. Dale la vuelta a cada carta.</p>
      <div className="dafo-grid">
        {dafo.map((c, i) => (
          <button
            key={c.letra}
            type="button"
            className="dafo-carta"
            data-letra={c.letra}
            data-flipped={flipped[i] || undefined}
            onClick={() => toggle(i)}
            aria-label={flipped[i] ? `${c.nombre}: ${c.texto}` : `${c.nombre}, toca para girar`}
          >
            <span className="dafo-cara dafo-frente">
              <strong>{c.letra}</strong>
              <small>{c.nombre}</small>
            </span>
            <span className="dafo-cara dafo-dorso">
              <small>{c.nombre}</small>
              {c.texto}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
