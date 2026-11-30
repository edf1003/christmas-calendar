import { motion } from 'framer-motion';
import { useState } from 'react';
import { config } from '../content/config';
import { postal } from '../content/experiencias';
import { plain } from '../lib/markdown';
import { CatedralBurgos } from './CatedralBurgos';

/** Catedral de Burgos dibujada en clave de postal antigua: atardecer, agujas caladas y el Arlanzón. */
function Frente() {
  return (
    <div className="postal-cara postal-frente">
      <CatedralBurgos />
      <div className="postal-titulo">
        <span className="postal-saludo">{postal.saludo}</span>
        <span className="postal-lugar">{postal.lugar}</span>
      </div>
      <span className="postal-girar">Dale la vuelta ↻</span>
    </div>
  );
}

/**
 * Día 5: postal desde Burgos. Por delante, la catedral al atardecer; al tocarla gira y
 * por detrás hay una nota y la playlist del viaje.
 */
export default function Postal() {
  const [flipped, setFlipped] = useState(false);
  // la playlist se carga al girarla por primera vez (y así no pesa si no se gira)
  const [seenBack, setSeenBack] = useState(false);

  const flip = () => {
    setFlipped((f) => !f);
    setSeenBack(true);
  };

  return (
    <div className="postal">
      <div className="postal-escena">
        <motion.div
          className="postal-tarjeta"
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 120, damping: 16 }}
        >
          <button type="button" className="postal-boton-frente" onClick={flip} aria-label="Dar la vuelta a la postal" aria-hidden={flipped || undefined} tabIndex={flipped ? -1 : 0}>
            <Frente />
          </button>

          <div className="postal-cara postal-dorso" aria-hidden={!flipped || undefined}>
            <div className="postal-dorso-arriba">
              <p className="postal-texto">
                {postal.texto}
                <span className="postal-firma">{plain(config.senderName) || postal.firma}</span>
              </p>
              <div className="postal-derecha">
                <span className="postal-sello" aria-hidden>
                  <svg viewBox="0 0 24 24">
                    <path d="M12 20s-6.5-4-8.3-8C2.4 9 4.2 5.8 7.3 5.8c1.9 0 3.1 1 3.8 2.1.8-1.1 2-2.1 3.9-2.1 3.1 0 4.9 3.2 3.6 6.2C16.8 16 12 20 12 20z" />
                  </svg>
                </span>
                <span className="postal-matasellos" aria-hidden>
                  {postal.lugar}
                  <b>DIC {config.year}</b>
                </span>
                <p className="postal-direccion">
                  Para: {plain(config.recipientName)}
                  <br />
                  Asiento del copiloto
                  <br />
                  Camino de casa
                </p>
              </div>
            </div>
            <div className="postal-playlist">
              {seenBack ? (
                <iframe
                  title="Playlist del viaje"
                  src={`https://open.spotify.com/embed/${postal.playlist}?theme=0`}
                  height={152}
                  loading="lazy"
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                />
              ) : (
                <span className="postal-playlist-hueco" />
              )}
            </div>
            <button type="button" className="postal-volver" onClick={flip} tabIndex={flipped ? 0 : -1}>
              ↺ Ver la catedral
            </button>
          </div>
        </motion.div>
      </div>
      <p className="postal-pista">{flipped ? 'La playlist del viaje: dale al play cuando salgamos.' : 'Toca la postal para darle la vuelta.'}</p>
    </div>
  );
}
