/** Cabecera de los días de examen: deja claro qué examen hay y a qué hora. */
export function ExamenBlock({ items }: { items: { hora: string; asignatura: string }[] }) {
  return (
    <div className="block examen">
      <span className="examen-kicker">{items.length > 1 ? 'Exámenes de hoy' : 'Examen de hoy'}</span>
      {items.map((e) => (
        <div key={e.asignatura} className="examen-fila">
          <span className="examen-hora">{e.hora}</span>
          <span className="examen-asignatura">{e.asignatura}</span>
        </div>
      ))}
    </div>
  );
}
