import { useEffect, useRef } from 'react';
import { examenes, progresoMensajes } from '../../content/experiencias';
import { burst, originOf } from '../../lib/celebrate';
import { isOverview } from '../../lib/clock';
import type { ExperienceProps } from '../registry';

/** Barra con los 8 exámenes: hechos (llenos), los de hoy (latiendo) y los que quedan (vacíos). */
export default function Progreso({ day }: ExperienceProps) {
  const ref = useRef<HTMLDivElement>(null);
  const hoy = examenes.filter((e) => e.dia === day);
  const hechos = examenes.filter((e) => e.dia < day).length;
  const hasta = hechos + hoy.length;
  const ultimo = hasta === examenes.length;

  useEffect(() => {
    if (!ultimo || isOverview) return;
    const t = window.setTimeout(() => burst(originOf(ref.current)), 500);
    return () => window.clearTimeout(t);
  }, [ultimo]);

  const numero = hoy.length > 1 ? `${hechos + 1} y ${hasta}` : String(hasta);

  return (
    <div className="progreso" ref={ref} data-final={ultimo || undefined}>
      <div className="progreso-puntos" aria-hidden>
        {examenes.map((e, i) => {
          const estado = e.dia < day ? 'hecho' : e.dia === day ? 'hoy' : 'pendiente';
          return (
            <span key={i} className="progreso-punto" data-estado={estado} style={{ animationDelay: `${i * 70}ms` }} />
          );
        })}
      </div>
      <p className="progreso-texto">
        <strong>
          {numero} de {examenes.length}
        </strong>{' '}
        · {progresoMensajes[day] ?? ''}
      </p>
    </div>
  );
}
