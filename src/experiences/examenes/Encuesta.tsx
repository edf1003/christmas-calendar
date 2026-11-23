import { useEffect, useState } from 'react';
import { encuesta } from '../../content/experiencias';

/** Día 11: gráfico de barras que crece al abrir la puerta. */
export default function Encuesta() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setShown(true), 250);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="encuesta">
      <p className="encuesta-titulo">{encuesta.titulo}</p>
      <p className="encuesta-pregunta">{encuesta.pregunta}</p>
      <div className="encuesta-barras">
        {encuesta.opciones.map((o) => (
          <div key={o.texto} className="encuesta-fila" data-win={o.valor === 100 || undefined}>
            <span className="encuesta-opcion">{o.texto}</span>
            <span className="encuesta-pista">
              <span className="encuesta-barra" style={{ width: shown ? `${Math.max(o.valor, 1.5)}%` : '0%' }} />
            </span>
            <span className="encuesta-valor">{shown ? o.valor : 0} %</span>
          </div>
        ))}
      </div>
      <p className="encuesta-pie">{encuesta.pie}</p>
    </div>
  );
}
