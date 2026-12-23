import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { config } from '../../content/config';
import { campanadas } from '../../content/prorroga';
import { grandFinale } from '../../lib/celebrate';
import { instante, nowMs, zonaMovil } from '../../lib/clock';
import { campana, tic } from '../../lib/sonido';
import { Fuegos } from './Fuegos';
import { Polaroid } from './Polaroid';

const CADA = 3300;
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
  const [toque, setToque] = useState(0); // 0 sin empezar, 1–12 campanadas, 13 terminado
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
    if (toque < 1 || toque > 12) return;
    campana();
    const id = window.setTimeout(() => {
      setToque(toque + 1);
      if (toque === 12) grandFinale(3000);
    }, CADA);
    return () => window.clearTimeout(id);
  }, [toque]);

  const empezar = () => {
    setComidas([]);
    setToque(1);
    plaza.current?.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'center' });
  };
  const uva = toque - 1;
  const comer = () => {
    if (toque < 1 || toque > 12 || comidas.includes(uva)) return;
    tic(uva);
    setComidas((c) => [...c, uva]);
  };

  const sonando = toque >= 1 && toque <= 12;
  const fin = toque === 13;
  const ultima = comidas[comidas.length - 1];

  return (
    <div className="campanadas">
      <div className="campanadas-cuentas">
        <Cuenta titulo={campanadas.tuyo} hasta={suyo} ahora={ahora} />
        {suyo !== mio && <Cuenta titulo={campanadas.mio} hasta={mio} ahora={ahora} />}
      </div>

      <div ref={plaza} className="campanadas-plaza" data-fin={fin || undefined}>
        <Fuegos className="campanadas-cielo" solo={fin && !quieto} />
        <svg viewBox="0 0 320 300" preserveAspectRatio="xMidYMax meet" role="img" aria-label={sonando ? `Campanada ${toque}` : 'El reloj de la torre'}>
          <defs>
            <linearGradient id="cp-piedra" x1="0" x2="1">
              <stop offset="0" stopColor="#c98f78" />
              <stop offset="0.5" stopColor="#e6b39a" />
              <stop offset="1" stopColor="#a86f60" />
            </linearGradient>
            <radialGradient id="cp-esfera">
              <stop offset="0" stopColor="#fffdf2" />
              <stop offset="1" stopColor="#ffe3a4" />
            </radialGradient>
          </defs>
          {/* edificio */}
          <path d="M0 262H320V300H0z" fill="#5b3547" />
          <path d="M16 214H304V300H16z" fill="url(#cp-piedra)" />
          <path d="M8 206H312V216H8z" fill="#f0cbb2" />
          {[34, 66, 224, 256].map((x) => (
            <path key={x} d={`M${x} 286V244a11 11 0 0 1 22 0V286z`} fill="#ffd98c" opacity="0.92" />
          ))}
          {/* torre */}
          <path d="M106 96H214V300H106z" fill="url(#cp-piedra)" />
          <path d="M98 88H222V100H98zM100 208H220V218H100z" fill="#f0cbb2" />
          <path d="M128 60H192V90H128z" fill="#8c5a52" />
          {/* templete con la campana y la bola */}
          <path d="M126 60C126 34 194 34 194 60z" fill="#5a6d7d" />
          <path d="M160 40V8" stroke="#e7c477" strokeWidth="3" />
          <motion.circle cx="160" r="8" fill="#e7c477" initial={false} animate={{ cy: toque ? 38 : 12 }} transition={{ duration: 1.4, ease: 'easeInOut' }} />
          <motion.g key={toque} animate={sonando && !quieto ? { rotate: [0, 17, -14, 9, -5, 0] } : undefined} transition={{ duration: 1.7 }} style={{ transformBox: 'view-box', transformOrigin: '50% 21.500%' }}>
            <path d="M160 64c10 0 11 9 12 14l4 6h-32l4-6c1-5 2-14 12-14z" fill="#f0c758" />
            <circle cx="160" cy="87" r="3.500" fill="#a87a2c" />
          </motion.g>
          <path d="M144 300V256a16 16 0 0 1 32 0V300z" fill="#4a2838" />
          {/* esfera */}
          <circle cx="160" cy="154" r="47" fill="#7c4a44" />
          <motion.circle key={`e${toque}`} cx="160" cy="154" r="42" fill="url(#cp-esfera)" initial={{ filter: sonando ? 'brightness(1.35)' : 'brightness(1)' }} animate={{ filter: 'brightness(1)' }} transition={{ duration: 1.2 }} />
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M160 116V123" stroke="#3a1f33" strokeWidth={i % 3 ? 2 : 4} transform={`rotate(${i * 30} 160 154)`} />
          ))}
          <path d="M160 154V130" stroke="#3a1f33" strokeWidth="5" strokeLinecap="round" transform={`rotate(${toque ? 0 : -2} 160 154)`} />
          <motion.path d="M160 154V121" stroke="#3a1f33" strokeWidth="3.500" strokeLinecap="round" initial={false} animate={{ rotate: toque ? 0 : -24 }} transition={{ type: 'spring', stiffness: 60, damping: 9 }} style={{ transformBox: 'view-box', transformOrigin: '50% 51.330%' }} />
          <circle cx="160" cy="154" r="5" fill="#c23a50" />
          {sonando && !quieto && (
            <g key={`o${toque}`} fill="none" stroke="#ffe3a4" strokeWidth="2">
              {[0, 0.18, 0.36].map((d) => (
                <motion.circle key={d} cx="160" cy="74" initial={{ r: 16, opacity: 0.8 }} animate={{ r: 120, opacity: 0 }} transition={{ duration: 1.5, delay: d, ease: 'easeOut' }} />
              ))}
            </g>
          )}
        </svg>
        <AnimatePresence>
          {sonando && (
            <motion.span key={toque} className="campanadas-numero" initial={{ scale: 1.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              {toque}
            </motion.span>
          )}
        </AnimatePresence>

        <div className="campanadas-suelo">
          {toque === 0 ? (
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
                    key={fin ? 'fin' : (ultima ?? 'nada')}
                    data-deseo={fin || ultima !== undefined || undefined}
                    initial={quieto ? false : { opacity: 0, y: 46, scale: 0.5 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -22, transition: { duration: 0.16 } }}
                    transition={{ type: 'spring', stiffness: 300, damping: 19 }}
                  >
                    {fin ? campanadas.final : ultima === undefined ? campanadas.come : campanadas.uvas[ultima]}
                  </motion.span>
                </AnimatePresence>
              </p>
              <div className="campanadas-centro">
                {fin ? (
                  <button type="button" className="btn btn-gold" onClick={empezar}>
                    {campanadas.repetir}
                  </button>
                ) : (
                  <AnimatePresence>
                    {!comidas.includes(uva) ? (
                      <motion.button
                        key={`u${uva}`}
                        type="button"
                        className="uva"
                        onPointerDown={comer}
                        onClick={comer}
                        aria-label={`Uva ${toque}`}
                        initial={quieto ? false : { y: -190, scale: 0.6 }}
                        animate={{ y: 0, scale: 1, opacity: 1 }}
                        exit={{ scale: 1.5, opacity: 0, transition: { duration: 0.13 } }}
                        transition={{ type: 'spring', stiffness: 260, damping: 15 }}
                      >
                        <span />
                      </motion.button>
                    ) : (
                      !quieto &&
                      Array.from({ length: 12 }, (_, i) => (
                        <motion.i
                          key={`g${uva}-${i}`}
                          className="campanadas-gota"
                          initial={{ x: 0, y: 0, scale: 1.2, opacity: 1 }}
                          animate={{ x: Math.cos((i / 12) * 6.283) * (52 + (i % 3) * 22), y: Math.sin((i / 12) * 6.283) * 40 + 26, scale: 0, opacity: 0.9 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.6, ease: 'easeOut' }}
                        />
                      ))
                    )}
                  </AnimatePresence>
                )}
              </div>
              <div className="campanadas-fila" role="img" aria-label={`${comidas.length} de 12 uvas`}>
                {campanadas.uvas.map((u, i) => (
                  <i key={u} data-si={comidas.includes(i) || undefined} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {fin && (
        <motion.div className="campanadas-fin embarque-final" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}>
          <p>{comidas.length === 12 ? campanadas.bien : `${comidas.length} de 12. ${campanadas.regular}`}</p>
          <Polaroid {...campanadas.foto} giro={2.5} espera={0.4} />
          <ol>
            {campanadas.uvas.map((u, i) => (
              <motion.li key={u} data-si={comidas.includes(i) || undefined} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 + i * 0.08 }}>
                {u}
              </motion.li>
            ))}
          </ol>
        </motion.div>
      )}
    </div>
  );
}
