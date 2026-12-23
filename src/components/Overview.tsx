import { config } from '../content/config';
import { todasLasPuertas as doors } from '../content/doors';
import type { Block, Door } from '../content/types';
import { formatDecember, numeroDia } from '../lib/clock';
import { BlockRenderer } from './blocks/BlockRenderer';
import { MiniFlower } from './MiniFlower';

const weekdays = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const sizeNames = { s: 'pequeña', m: 'ancha', l: 'alta', xl: 'grande' } as const;

const pendingIn = (door: Door) => JSON.stringify(door).match(/\[\[ESCRIBIR:/g)?.length ?? 0;

function Blocks({ blocks, day }: { blocks: Block[]; day: number }) {
  if (!blocks.length) return null;
  return (
    <>
      {blocks.map((b, i) => (
        <BlockRenderer key={i} block={b} day={day} />
      ))}
    </>
  );
}

/** Solo en vista previa: todas las puertas, una debajo de otra con todo su contenido. */
export function Overview({ onOpen, onArbitro }: { onOpen: (door: Door, el: HTMLElement) => void; onArbitro: () => void }) {
  const total = doors.reduce((n, d) => n + pendingIn(d), 0);

  return (
    <main className="overview">
      <header className="calendar-header">
        <p className="kicker">Vista previa</p>
        <h1 className="calendar-title">Todas las puertas</h1>
        <p className="calendar-subtitle">
          24 puertas + 8 de prórroga · {total === 0 ? 'todo escrito' : `${total} textos pendientes`}
        </p>
        <button type="button" className="btn btn-ghost overview-arbitro" onClick={onArbitro}>
          Ver al árbitro
        </button>
      </header>

      <nav className="overview-index" aria-label="Ir a una puerta">
        {doors.map((d) => (
          <a key={d.day} href={`#puerta-${d.day}`} data-pending={pendingIn(d) > 0 || undefined}>
            {numeroDia(d.day)}
          </a>
        ))}
      </nav>

      <div className="overview-list">
        {doors.map((door) => {
          const weekday = weekdays[new Date(Date.UTC(config.year, 11, door.day)).getUTCDay()];
          const pending = pendingIn(door);
          return (
            <article key={door.day} id={`puerta-${door.day}`} className="overview-card">
              <header className="overview-card-header">
                <div className={`overview-thumb tone-${door.day % 5}`} data-final={door.day === 24 || undefined}>
                  <span>{numeroDia(door.day)}</span>
                  <MiniFlower day={door.day} size={30} />
                </div>
                <div className="overview-card-title">
                  <p className="kicker">
                    {weekday} · casilla {sizeNames[door.size]}
                  </p>
                  <h2>{formatDecember(door.day)}</h2>
                  {pending > 0 && <span className="overview-badge">{pending} pendiente{pending > 1 ? 's' : ''}</span>}
                </div>
                <button type="button" className="btn btn-ghost" onClick={(e) => onOpen(door, e.currentTarget)}>
                  Abrir
                </button>
              </header>

              <div className="overview-card-body">
                <Blocks blocks={door.blocks} day={door.day} />
                {door.phases?.map((p) => (
                  <section key={p.fromTime} className="overview-phase">
                    <p className="overview-phase-label">Desde las {p.fromTime}</p>
                    <Blocks blocks={p.blocks} day={door.day} />
                  </section>
                ))}
                {!door.blocks.length && !door.phases?.length && (
                  <p className="sheet-empty">Sin contenido todavía.</p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
