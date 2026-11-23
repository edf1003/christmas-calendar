import { useRef, useState } from 'react';
import { anuncio } from '../../content/experiencias';
import { hearts, originOf } from '../../lib/celebrate';

/** Día 17: valla publicitaria retro. El botón de compra dice que ya no quedan. */
export default function Anuncio() {
  const [sold, setSold] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);

  const buy = () => {
    if (!sold) hearts(originOf(btn.current));
    setSold(true);
  };

  return (
    <div className="anuncio">
      <div className="anuncio-cartel">
        <span className="anuncio-sello">{anuncio.sello}</span>
        <p className="anuncio-producto">{anuncio.producto}</p>
        <p className="anuncio-claim">{anuncio.claim}</p>
        <p className="anuncio-letra">{anuncio.letraPequena}</p>
        <button ref={btn} type="button" className="anuncio-boton" onClick={buy} data-sold={sold || undefined}>
          {sold ? anuncio.agotado : anuncio.boton}
        </button>
      </div>
    </div>
  );
}
