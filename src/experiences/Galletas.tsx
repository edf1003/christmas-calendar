import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { galletas } from '../content/galletas';
import { hearts } from '../lib/celebrate';
import { useStored } from '../lib/storage';
import { azar } from './cielo';
import { adornos, completa, cuerpo, vacia, type Galleta } from './galletas/adornos';
import { EscenaGalletas, type Paso } from './galletas/EscenaGalletas';

const glaseado = '#fffaf0';
const rojo = '#d8435a';
const verde = '#3f8a64';

// zona de la galleta que enseña la miniatura de cada adorno
const zonas = ['55 35 90 70', '55 50 90 70', '45 -8 120 90', '50 80 100 90', '55 120 90 90'];

const corazon = (x: number, y: number) =>
  `M${x} ${y + 6} C${x - 11} ${y - 1} ${x - 5} ${y - 10} ${x} ${y - 3} C${x + 5} ${y - 10} ${x + 11} ${y - 1} ${x} ${y + 6}z`;

type DibujoProps = { g: Galleta; horneada?: boolean; vista?: string; x?: number; y?: number; width?: number; height?: number };

function Dibujo({ g, horneada, vista = '0 -10 200 270', ...caja }: DibujoProps) {
  const [ojos, boca, gorro, bufanda, botones] = g;
  const trazo = { fill: 'none', stroke: glaseado, strokeWidth: 4, strokeLinecap: 'round' as const };
  return (
    <svg viewBox={vista} aria-hidden {...caja}>
      <ellipse cx="100" cy="248" rx="70" ry="7" fill="#000" opacity="0.25" />
      <path d={cuerpo} fill={horneada ? '#b56a32' : '#dca66c'} stroke={horneada ? '#8c4b1f' : '#c38b52'} strokeWidth="5" />
      {/* brillo, miguitas y azúcar */}
      <path d="M64 62 C68 40 82 30 100 30 M34 120 Q48 116 70 116 M54 228 Q52 214 62 196" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.22" />
      <g>
        {Array.from({ length: 34 }, (_, i) => (
          <circle key={i} cx={72 + azar(i * 2 + 1) * 56} cy={36 + azar(i * 2 + 2) * 170} r={0.7 + azar(i + 3)} fill={i % 3 ? '#8c4b1f' : '#fff6e0'} opacity="0.55" />
        ))}
      </g>
      <path d={cuerpo} fill="none" stroke={glaseado} strokeWidth="1.6" strokeDasharray="0.1 7" strokeLinecap="round" transform="translate(5 6.6) scale(0.95)" />
      {/* ribetes de glaseado en manos y pies */}
      <path d="M26 118 q10 12 0 24 M174 118 q-10 12 0 24 M50 214 q18 2 30 20 M150 214 q-18 2 -30 20" {...trazo} />

      {ojos === 0 && <g fill="#3a1d10"><circle cx="82" cy="62" r="6" /><circle cx="118" cy="62" r="6" /></g>}
      {ojos === 1 && <path d="M74 65 q8 -12 16 0 M110 65 q8 -12 16 0" {...trazo} />}
      {ojos === 2 && <g><circle cx="82" cy="62" r="6" fill="#3a1d10" /><path d="M110 63 q8 -9 16 0" {...trazo} /></g>}
      {ojos >= 0 && <g fill={rojo} opacity="0.45"><circle cx="70" cy="78" r="7" /><circle cx="130" cy="78" r="7" /></g>}

      {boca === 0 && <path d="M84 80 q16 15 32 0" {...trazo} />}
      {boca === 1 && <path d="M82 78 h36 q-4 20 -18 20 t-18 -20z" fill={rojo} stroke={glaseado} strokeWidth="3" />}
      {boca === 2 && <path d={corazon(100, 86)} fill={rojo} />}

      {bufanda >= 0 && (
        <g>
          <path d="M66 97 Q100 114 134 97 L136 112 Q100 130 64 112Z M112 116 l20 -4 9 38 -20 5z" fill={bufanda === 1 ? verde : rojo} />
          {bufanda === 2 && <path d="M76 103 l-3 15 M92 108 v15 M108 108 l1 15 M124 103 l3 15 M118 128 l20 -5 M122 142 l18 -5" {...trazo} />}
        </g>
      )}

      {botones === 0 && [rojo, verde, '#e7a93a'].map((c, i) => <circle key={c} cx="100" cy={138 + i * 24} r="8" fill={c} stroke={glaseado} strokeWidth="2" />)}
      {botones === 1 && [138, 162, 186].map((y) => <path key={y} d={corazon(100, y)} fill={rojo} stroke={glaseado} strokeWidth="2" />)}
      {botones === 2 && <path d="M88 134 l24 14 -24 14 24 14 -24 14" {...trazo} />}

      {gorro === 0 && (
        <g>
          <path d="M62 40 Q80 -6 118 6 Q146 14 152 48 Q134 30 138 42Z" fill={rojo} />
          <rect x="58" y="32" width="84" height="14" rx="7" fill={glaseado} />
          <circle cx="152" cy="50" r="9" fill={glaseado} />
        </g>
      )}
      {gorro === 1 && (
        <g>
          <path d="M64 40 Q66 6 100 6 T136 40Z" fill={verde} />
          <rect x="60" y="34" width="80" height="13" rx="4" fill="#2f6b4d" />
          <circle cx="100" cy="8" r="10" fill={glaseado} />
        </g>
      )}
      {gorro === 2 && (
        <g fill={rojo} stroke={glaseado} strokeWidth="2">
          <path d="M126 32 L104 18 V46Z M126 32 L148 18 V46Z" />
          <circle cx="126" cy="32" r="7" />
        </g>
      )}
    </svg>
  );
}

/** Lo que tardan en hornearse. */
const HORNEAR = 5200;

/** El juego a pantalla completa. */
function Cocina({ onClose }: { onClose: () => void }) {
  const [hechas, setHechas] = useStored<Galleta[]>('galletas', [vacia(), vacia()]);
  const [lista, setLista] = useStored('galletas-horneadas', false);
  const [paso, setPaso] = useState<Paso>(lista ? 'burgos' : 'decorar');
  const [quien, setQuien] = useState(0);
  const [cual, setCual] = useState(0);
  const cerrar = useRef<HTMLButtonElement>(null);
  // el hueco que dejan los controles: ahí se encuadra la escena
  const hueco = useRef<HTMLDivElement>(null);

  useEffect(() => {
    cerrar.current?.focus({ preventScroll: true });
    // Escape cierra solo el juego, no la puerta que hay debajo
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  useEffect(() => {
    if (paso !== 'horno') return;
    const t = window.setTimeout(() => {
      setPaso('burgos');
      setLista(true);
      hearts({ x: 0.5, y: 0.6 });
    }, HORNEAR);
    return () => window.clearTimeout(t);
  }, [paso, setLista]);

  const g = hechas[quien];
  const otra = 1 - quien;
  const con = (opcion: number) => g.map((v, j) => (j === cual ? opcion : v));

  return (
    <div className="cocina" role="dialog" aria-modal="true" aria-label="Galletas de jengibre" data-paso={paso}>
      <div className="cocina-escena" aria-hidden>
        <EscenaGalletas paso={paso} hechas={hechas} quien={quien} ms={HORNEAR} hueco={hueco} />
      </div>
      <header className="cocina-barra">
        <h3>{paso === 'burgos' ? `${galletas.titulo}, en Burgos` : paso === 'horno' ? 'El horno' : 'La cocina'}</h3>
        <button ref={cerrar} type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      {paso === 'decorar' && (
        <>
          <div className="cocina-quien" role="group" aria-label="Qué galleta decoras">
            {galletas.nombres.map((nombre, i) => (
              <button key={nombre} type="button" aria-pressed={quien === i} onClick={() => setQuien(i)}>
                Galleta de {nombre} {completa(hechas[i]) ? '✓' : ''}
              </button>
            ))}
          </div>
          <div className="cocina-menu">
            <div className="cocina-pestanas" role="group" aria-label="Adornos">
              {adornos.map((a, i) => (
                <button key={a.nombre} type="button" aria-pressed={cual === i} onClick={() => setCual(i)}>
                  <span aria-hidden>{a.icono}</span>
                  {a.nombre}
                </button>
              ))}
            </div>
            <div className="cocina-opciones" role="group" aria-label={adornos[cual].nombre}>
              {adornos[cual].opciones.map((o, i) => (
                <button
                  key={o}
                  type="button"
                  aria-pressed={g[cual] === i}
                  onClick={() => setHechas((h) => h.map((x, j) => (j === quien ? con(i) : x)))}
                >
                  <Dibujo g={con(i)} vista={zonas[cual]} />
                  {o}
                </button>
              ))}
            </div>
            {completa(g) && !completa(hechas[otra]) ? (
              <button type="button" className="btn btn-gold" onClick={() => { setQuien(otra); setCual(0); }}>
                Ahora la de {galletas.nombres[otra]}
              </button>
            ) : (
              <button type="button" className="btn btn-gold" disabled={!hechas.every(completa)} onClick={() => setPaso('horno')}>
                Al horno
              </button>
            )}
          </div>
        </>
      )}

      <div ref={hueco} className="cocina-hueco" />

      {paso === 'horno' && (
        <p className="cocina-estado" role="status">
          Horneando…
        </p>
      )}

      {paso === 'burgos' && (
          <div className="cocina-pie">
            <p>{galletas.mensaje}</p>
            <button type="button" className="btn btn-gold" onClick={() => { setPaso('decorar'); setLista(false); }}>
              Cambiar la decoración
            </button>
          </div>
      )}
    </div>
  );
}

/** Día 23: decorar una galleta para cada uno, hornearlas y verlas salir por Burgos. */
export default function Galletas() {
  const [abierta, setAbierta] = useState(false);
  const [hechas] = useStored<Galleta[]>('galletas', [vacia(), vacia()]);
  const [lista] = useStored('galletas-horneadas', false);

  return (
    <div className="galletas">
      <div className="galletas-portada">
        {hechas.map((g, i) => (
          <Dibujo key={i} g={g} horneada={lista} />
        ))}
      </div>
      <button type="button" className="btn btn-gold" onClick={() => setAbierta(true)}>
        {lista ? 'Volver a Burgos' : 'Entrar en la cocina'}
      </button>
      {abierta && createPortal(<Cocina onClose={() => setAbierta(false)} />, document.body)}
    </div>
  );
}
