import { config } from '../content/config';
import { doors } from '../content/doors';
import { forceAllOpen, isOverview, simulatedNow } from '../lib/clock';
import { clearStored } from '../lib/storage';

const pendingCount = (JSON.stringify(doors) + JSON.stringify(config)).match(/\[\[ESCRIBIR:/g)?.length ?? 0;

function describe() {
  if (forceAllOpen) return 'todo abierto';
  const n = simulatedNow!;
  const hh = String(Math.floor(n.minutes / 60)).padStart(2, '0');
  const mm = String(n.minutes % 60).padStart(2, '0');
  return `simulando ${n.day}/${n.month} ${hh}:${mm}`;
}

/** Banda visible solo con ?preview=1. Usa su propio almacenamiento. */
export function PreviewBanner() {
  const reset = () => {
    clearStored('sobre');
    clearStored('abiertas');
    clearStored('vales');
  };

  return (
    <div className="preview-banner" role="status">
      <span>
        Vista previa · {describe()}
        {pendingCount > 0 && ` · ${pendingCount} pendientes`}
      </span>
      <span className="preview-actions">
        <a href={isOverview ? '?preview=1' : '?preview=1&vista=todas'}>{isOverview ? 'Rejilla' : 'Ver todas'}</a>
        {!isOverview && (
          <button type="button" onClick={reset}>
            Reiniciar
          </button>
        )}
      </span>
    </div>
  );
}
