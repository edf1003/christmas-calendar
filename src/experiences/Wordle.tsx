import { useCallback, useEffect, useRef, useState } from 'react';
import { wordle } from '../content/experiencias';
import { hearts, originOf } from '../lib/celebrate';
import { useStored } from '../lib/storage';

const WORD = wordle.palabra.toUpperCase();
const LEN = WORD.length;
const TRIES = 6;
const ROWS = ['QWERTYUIOP', 'ASDFGHJKLÑ', '↵ZXCVBNM⌫'];

type Mark = 'ok' | 'near' | 'no';

/** Colorea un intento: verde si la letra está en su sitio, amarillo si está en otro, gris si no está. */
function evaluate(guess: string): Mark[] {
  const marks: Mark[] = Array(LEN).fill('no');
  const left: Record<string, number> = {};
  for (let i = 0; i < LEN; i++) {
    if (guess[i] === WORD[i]) marks[i] = 'ok';
    else left[WORD[i]] = (left[WORD[i]] ?? 0) + 1;
  }
  for (let i = 0; i < LEN; i++) {
    if (marks[i] === 'ok') continue;
    if (left[guess[i]] > 0) {
      marks[i] = 'near';
      left[guess[i]]--;
    }
  }
  return marks;
}

const rank: Record<Mark, number> = { no: 0, near: 1, ok: 2 };

export default function Wordle() {
  const [guesses, setGuesses] = useStored<string[]>('wordle-intentos', []);
  const [input, setInput] = useState('');
  const [shake, setShake] = useState(false);
  const board = useRef<HTMLDivElement>(null);

  const won = guesses.includes(WORD);
  const over = won || guesses.length >= TRIES;

  // Mejor estado conocido de cada letra, para colorear el teclado
  const keyMarks: Record<string, Mark> = {};
  for (const g of guesses) {
    evaluate(g).forEach((m, i) => {
      const k = g[i];
      if (!keyMarks[k] || rank[m] > rank[keyMarks[k]]) keyMarks[k] = m;
    });
  }

  const press = useCallback(
    (key: string) => {
      if (over) return;
      if (key === '⌫') return setInput((v) => v.slice(0, -1));
      if (key === '↵') {
        if (input.length !== LEN) {
          setShake(true);
          window.setTimeout(() => setShake(false), 400);
          return;
        }
        const next = [...guesses, input];
        setGuesses(next);
        setInput('');
        if (input === WORD) window.setTimeout(() => hearts(originOf(board.current)), 350);
        return;
      }
      if (/^[A-ZÑ]$/.test(key)) setInput((v) => (v.length < LEN ? v + key : v));
    },
    [over, input, guesses, setGuesses],
  );

  // Teclado físico (ordenador)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Enter') press('↵');
      else if (e.key === 'Backspace') press('⌫');
      else if (e.key.length === 1) press(e.key.toUpperCase());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press]);

  const rows = Array.from({ length: TRIES }, (_, r) => {
    if (r < guesses.length) return { letters: guesses[r], marks: evaluate(guesses[r]) };
    if (r === guesses.length && !over) return { letters: input, marks: null, current: true };
    return { letters: '', marks: null };
  });

  return (
    <div className="wordle">
      <div className="wordle-tablero" ref={board} aria-label="Tablero">
        {rows.map((row, r) => (
          <div key={r} className={`wordle-fila${'current' in row && row.current && shake ? ' is-shake' : ''}`}>
            {Array.from({ length: LEN }, (_, c) => {
              const ch = row.letters[c] ?? '';
              const mark = row.marks?.[c];
              return (
                <span key={c} className="wordle-celda" data-mark={mark} data-filled={ch ? true : undefined} style={{ transitionDelay: mark ? `${c * 90}ms` : undefined }}>
                  {ch}
                </span>
              );
            })}
          </div>
        ))}
      </div>

      {over ? (
        <div className="wordle-final">
          <p className="wordle-titulo">{won ? `¡${WORD}!` : `Era ${WORD}`}</p>
          <p>{wordle.recuerdo}</p>
        </div>
      ) : (
        <div className="wordle-teclado">
          {ROWS.map((row) => (
            <div key={row} className="wordle-teclas">
              {Array.from(row).map((k) => (
                <button
                  key={k}
                  type="button"
                  className={`wordle-tecla${k === '↵' || k === '⌫' ? ' is-wide' : ''}`}
                  data-mark={keyMarks[k]}
                  onClick={() => press(k)}
                  aria-label={k === '↵' ? 'Enviar' : k === '⌫' ? 'Borrar' : k}
                >
                  {k === '↵' ? 'Enviar' : k}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
