import { useRef, useState } from 'react';
import { Markdown } from '../../lib/markdown';

type Photo = { src: string; caption?: string };

function Slide({ photo, index }: { photo: Photo; index: number }) {
  const [failed, setFailed] = useState(false);
  return (
    <figure className="gallery-slide">
      {failed ? (
        <div className="media-missing gallery-missing">Falta la foto: {photo.src}</div>
      ) : (
        <img
          src={photo.src}
          alt={photo.caption ?? `Foto ${index + 1}`}
          loading={index === 0 ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          onError={() => setFailed(true)}
        />
      )}
      {photo.caption && (
        <figcaption>
          <Markdown md={photo.caption} />
        </figcaption>
      )}
    </figure>
  );
}

/** Carrusel de fotos: se desliza con el dedo, con puntos y flechas en ordenador. */
export function GalleryBlock({ photos }: { photos: Photo[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const onScroll = () => {
    const el = track.current;
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const n = (i + photos.length) % photos.length;
    el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <div className="block gallery">
      <div className="gallery-viewport">
        <div className="gallery-track" ref={track} onScroll={onScroll}>
          {photos.map((p, i) => (
            <Slide key={p.src + i} photo={p} index={i} />
          ))}
        </div>
        {photos.length > 1 && (
          <>
            <button type="button" className="gallery-arrow is-prev" onClick={() => go(index - 1)} aria-label="Foto anterior">
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>
            <button type="button" className="gallery-arrow is-next" onClick={() => go(index + 1)} aria-label="Foto siguiente">
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <div className="gallery-dots" role="tablist" aria-label="Fotos">
          {photos.map((p, i) => (
            <button
              key={p.src + i}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Foto ${i + 1}`}
              className={i === index ? 'is-active' : undefined}
              onClick={() => go(i)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
