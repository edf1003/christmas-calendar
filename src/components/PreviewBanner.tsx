import { useEffect, useRef } from 'react';
import { config } from '../content/config';
import { doors } from '../content/doors';
import { forceAllOpen, isOverview, previewRoute, simulatedNow } from '../lib/clock';
import { clearAllStored } from '../lib/storage';

const pendingCount = (JSON.stringify(doors) + JSON.stringify(config)).match(/\[\[ESCRIBIR:/g)?.length ?? 0;

function describe() {
  if (forceAllOpen) return 'todo abierto';
  const n = simulatedNow!;
  const hh = String(Math.floor(n.minutes / 60)).padStart(2, '0');
  const mm = String(n.minutes % 60).padStart(2, '0');
  return `simulando ${n.day}/${n.month} ${hh}:${mm}`;
}

/** Enlace a la otra vista de revisión, conservando la fecha simulada si la hay. */
function otherView() {
  const q = new URLSearchParams(window.location.search);
  if (isOverview) q.set('vista', 'rejilla');
  else q.delete('vista');
  const s = q.toString();
  return s ? `${previewRoute}?${s}` : previewRoute;
}

/** Banda visible solo en la ruta secreta de revisión. Usa su propio almacenamiento. */
export function PreviewBanner() {
  const ref = useRef<HTMLDivElement>(null);

  // Publica su alto en --preview-h para que las capas a pantalla completa (el regalo de
  // cada día) empiecen debajo y no la tapen.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const ro = new ResizeObserver(() => root.style.setProperty('--preview-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty('--preview-h');
    };
  }, []);

  return (
    <div ref={ref} className="preview-banner" role="status">
      <span>
        Revisión · {describe()}
        {pendingCount > 0 && ` · ${pendingCount} pendientes`}
      </span>
      <span className="preview-actions">
        <a href={otherView()}>{isOverview ? 'Rejilla' : 'Ver todas'}</a>
        <button type="button" onClick={() => clearAllStored()}>
          Reiniciar
        </button>
      </span>
    </div>
  );
}
