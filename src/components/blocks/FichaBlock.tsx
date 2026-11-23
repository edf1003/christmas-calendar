import { Markdown } from '../../lib/markdown';

/** Tarjeta sencilla: título y filas dato · valor. Pensada para leerse en segundos. */
export function FichaBlock({ title, rows, note }: { title: string; rows: [string, string][]; note?: string }) {
  return (
    <div className="block ficha">
      <p className="ficha-titulo">{title}</p>
      <dl className="ficha-filas">
        {rows.map(([k, v]) => (
          <div key={k} className="ficha-fila">
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {note && (
        <div className="ficha-nota">
          <Markdown md={note} />
        </div>
      )}
    </div>
  );
}
