import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { config } from '../../content/config';
import { campanadas } from '../../content/prorroga';
import { grandFinale } from '../../lib/celebrate';
import { instante, nowMs, zonaMovil } from '../../lib/clock';
import { campana, cuarto, despertar, tic } from '../../lib/sonido';
import { Fuegos } from './Fuegos';
import { Polaroid } from './Polaroid';
import { Torre } from './Torre';

/** Entre campanada y campanada: da tiempo a tocar la uva y a leer el deseo. */
const CADA = 3700;
const CUARTO = 950;
const CUARTOS = 4;
const ANO = config.year + 1;

function Cuenta({ titulo, hasta, ahora }: { titulo: string; hasta: number; ahora: number }) {
  const s = Math.max(0, Math.ceil((hasta - ahora) / 1000));
  const dd = (n: number) => String(n).padStart(2, '0');
  return (
    <div data-ya={!s || undefined}>
      <small>{titulo}</small>
      <strong>{s ? `${dd(Math.floor(s / 3600))}:${dd(Math.floor((s % 3600) / 60))}:${dd(s % 60)}` : `¡Ya es ${ANO}!`}</strong>
    </div>
  );
}

/** Día 31: dos cuentas atrás y una Puerta del Sol de bolsillo con doce uvas. */
export default function Campanadas() {
  const [ahora, setAhora] = useState(nowMs);
  // null sin empezar · de −3 a 0 los cuartos · 1–12 campanadas · 13 terminado
  const [toque, setToque] = useState<number | null>(null);
  const [comidas, setComidas] = useState<number[]>([]);
  const quieto = useReducedMotion();
  const plaza = useRef<HTMLDivElement>(null);
  const suyo = instante(zonaMovil(), ANO, 1, 1);
  const mio = instante(config.timeZone, ANO, 1, 1);

  useEffect(() => {
    const id = window.setInterval(() => setAhora(nowMs()), 250);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (toque === null || toque > 12) return;
    const cuartos = toque < 1;
    if (cuartos) cuarto();
    else campana();
    const id = window.setTimeout(
      () => {
        setToque(toque + 1);
        if (toque === 12) grandFinale(3000);
      },
      // un respiro entre el último cuarto y la primera campanada
      cuartos ? CUARTO + (toque === 0 ? 700 : 0) : CADA,
    );
    return () => window.clearTimeout(id);
  }, [toque]);

  const empezar = () => {
    despertar();
    setComidas([]);
    setToque(1 - CUARTOS);
    plaza.current?.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'center' });
  };

  const n = toque ?? 0;
  const sonando = n >= 1 && n <= 12;
  const fin = n === 13;
  const uva = n - 1;
  const comer = (i: number) => {
    if (comidas.includes(i)) return;
    tic(i);
    setComidas((c) => (c.includes(i) ? c : [...c, i]));
  };

  const ultima = comidas[comidas.length - 1];
  const frase = fin
    ? { k: 'fin', t: campanadas.final }
    : !sonando
      ? { k: 'cuartos', t: campanadas.cuartos }
      : ultima === undefined
        ? { k: 'come', t: campanadas.come }
        : { k: `d${ultima}`, t: campanadas.uvas[ultima] };

  return (
    <div className="campanadas">
      <div className="campanadas-cuentas">
        <Cuenta titulo={campanadas.tuyo} hasta={suyo} ahora={ahora} />
        {suyo !== mio && <Cuenta titulo={campanadas.mio} hasta={mio} ahora={ahora} />}
      </div>

      <div ref={plaza} className="campanadas-plaza">
        <Fuegos className="campanadas-cielo" solo={fin && !quieto} />
        <Torre toque={toque} comidas={comidas} quieto={!!quieto} />

        <div className="campanadas-suelo">
          {toque === null ? (
            <>
              <p className="campanadas-intro">{campanadas.intro}</p>
              <div className="campanadas-centro">
                <button type="button" className="btn btn-gold" onClick={empezar}>
                  {campanadas.empezar}
                </button>
              </div>
            </>
          ) : (
            <>
              {/* el último deseo se queda a la vista hasta que llega el siguiente */}
              <p className="campanadas-deseo" aria-live="polite">
                <AnimatePresence>
                  <motion.span
                    key={frase.k}
                    data-deseo={fin || (sonando && ultima !== undefined) || undefined}
                    data-fin={fin || undefined}
                    initial={quieto ? false : { opacity: 0, y: 46, scale: 0.5 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -22, transition: { duration: 0.16 } }}
                    transition={{ type: 'spring', stiffness: 300, damping: 21 }}
                  >
                    {frase.t}
                  </motion.span>
                </AnimatePresence>
              </p>
              <div className="campanadas-centro">
                {fin && (
                  <button type="button" className="btn btn-gold" onClick={empezar}>
                    {campanadas.repetir}
                  </button>
                )}
                <AnimatePresence>
                  {sonando && !comidas.includes(uva) && (
                    <motion.button
                      key={`u${uva}`}
                      type="button"
                      className="uva"
                      onPointerDown={() => comer(uva)}
                      onClick={() => comer(uva)}
                      aria-label={`Uva ${n}`}
                      initial={quieto ? false : { y: -190, scale: 0.6 }}
                      animate={{ y: 0, scale: 1, opacity: 1 }}
                      exit={{ scale: 1.4, opacity: 0, transition: { duration: 0.13 } }}
                      transition={{ type: 'spring', stiffness: 260, damping: 17 }}
                    >
                      {/* el aro se vacía hasta la siguiente campanada */}
                      <svg viewBox="0 0 108 108" fill="none" strokeWidth="4" strokeLinecap="round" aria-hidden>
                        <circle cx="54" cy="54" r="50" stroke="rgba(255,255,255,0.12)" />
                        {!quieto && (
                          <motion.circle cx="54" cy="54" r="50" stroke="#e7c477" initial={{ pathLength: 1 }} animate={{ pathLength: 0 }} transition={{ duration: CADA / 1000, ease: 'linear' }} />
                        )}
                      </svg>
                      <span>{n}</span>
                    </motion.button>
                  )}
                </AnimatePresence>
                {sonando &&
                  comidas.includes(uva) &&
                  !quieto &&
                  Array.from({ length: 12 }, (_, i) => (
                    <motion.i
                      key={`g${uva}-${i}`}
                      className="campanadas-gota"
                      initial={{ x: 0, y: 0, scale: 1.2, opacity: 1 }}
                      animate={{ x: Math.cos((i / 12) * 6.283) * (52 + (i % 3) * 22), y: Math.sin((i / 12) * 6.283) * 40 + 26, scale: 0, opacity: 0.9 }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                    />
                  ))}
              </div>
            </>
          )}
        </div>
      </div>

      {fin && (
        <motion.div className="campanadas-fin" initial={quieto ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}>
          <Polaroid {...campanadas.foto} giro={2.5} espera={0.4} />
          <h3>{campanadas.resumen}</h3>
          <p aria-live="polite">{comidas.length === 12 ? campanadas.bien : `${comidas.length} de 12. ${campanadas.regular}`}</p>
          <ol className="parra">
            {campanadas.uvas.map((u, i) => {
              const dentro = (
                <>
                  <span className="parra-uva">{i + 1}</span>
                  <span className="parra-texto">{u}</span>
                </>
              );
              return (
                <li key={u}>
                  {comidas.includes(i) ? (
                    <div className="parra-fila">{dentro}</div>
                  ) : (
                    <button type="button" className="parra-fila" onClick={() => comer(i)} aria-label={`Comerse la uva ${i + 1}: ${u}`}>
                      {dentro}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        </motion.div>
      )}
    </div>
  );
}
