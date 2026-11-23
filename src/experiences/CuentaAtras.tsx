import { useEffect, useState } from 'react';
import { FlorQueSeAbre } from '../components/FlorQueSeAbre';
import { cuentaAtras } from '../content/experiencias';
import { nowMs } from '../lib/clock';
import type { ExperienceProps } from './registry';

// Diciembre en Madrid es UTC+1
const parse = (s: string) => {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(s);
  return m ? new Date(`${m[1]}T${m[2]}:${m[3]}:00+01:00`) : new Date('2026-12-06T16:00:00+01:00');
};

const TARGET = parse(cuentaAtras.objetivo);

/** Cuenta atrás con una flor que se abre a medida que se acerca la hora. */
export default function CuentaAtras({ day }: ExperienceProps) {
  const [now, setNow] = useState(nowMs);

  useEffect(() => {
    const id = window.setInterval(() => setNow(nowMs()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // La flor empieza cerrada a las 00:00 del día de la puerta
  const from = new Date(`2026-12-${String(day).padStart(2, '0')}T00:00:00+01:00`).getTime();
  const left = TARGET.getTime() - now;
  const progress = Math.min(1, Math.max(0, (now - from) / (TARGET.getTime() - from)));

  const s = Math.max(0, Math.floor(left / 1000));
  const days = Math.floor(s / 86400);
  const parts =
    days >= 2
      ? [
          { n: days, u: 'días' },
          { n: Math.floor((s % 86400) / 3600), u: 'h' },
          { n: Math.floor((s % 3600) / 60), u: 'min' },
        ]
      : [
          { n: Math.floor(s / 3600), u: 'h' },
          { n: Math.floor((s % 3600) / 60), u: 'min' },
          { n: s % 60, u: 's' },
        ];

  return (
    <div className="cuenta">
      <div className="cuenta-flor">
        <FlorQueSeAbre day={day} progress={left > 0 ? progress : 1} size={300} />
      </div>
      {left > 0 ? (
        <>
          <p className="cuenta-titulo">{cuentaAtras.titulo}</p>
          <p className="cuenta-tiempo" aria-live="off">
            {parts.map((p) => (
              <span key={p.u}>
                <strong>{String(p.n).padStart(2, '0')}</strong>
                <small>{p.u}</small>
              </span>
            ))}
          </p>
        </>
      ) : (
        <p className="cuenta-titulo cuenta-llegada">{cuentaAtras.alLlegar}</p>
      )}
    </div>
  );
}
