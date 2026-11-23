import { useState } from 'react';
import { Markdown } from '../../lib/markdown';

export function PhotoBlock({ src, caption }: { src: string; caption?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <figure className="block block-photo">
      {failed ? (
        <div className="media-missing">Falta la foto: {src}</div>
      ) : (
        <img src={src} alt={caption ?? ''} loading="lazy" decoding="async" onError={() => setFailed(true)} />
      )}
      {caption && (
        <figcaption>
          <Markdown md={caption} />
        </figcaption>
      )}
    </figure>
  );
}
