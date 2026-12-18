import { useRef } from 'react';

type Props = { src: string; title: string; poster?: string };

/**
 * Experiencia a pantalla completa en una página aparte (public/…).
 * En la puerta se ve en vivo dentro de un marco; el botón intenta pantalla completa
 * y, si el navegador no la permite (iPhone), abre la página sola, que ya ocupa toda la pantalla.
 */
export default function Inmersiva({ src, title, poster }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const open = () => {
    const el = frame.current as (HTMLIFrameElement & { webkitRequestFullscreen?: () => unknown }) | null;
    const req = (el?.requestFullscreen ?? el?.webkitRequestFullscreen) as ((this: Element) => unknown) | undefined;
    if (el && req) {
      try {
        const p = req.call(el) as Promise<void> | undefined;
        if (p && typeof p.catch === 'function') p.catch(() => window.open(src, '_blank', 'noopener'));
        return;
      } catch {
        /* cae a abrir la página */
      }
    }
    window.open(src, '_blank', 'noopener');
  };
  return (
    <div className="ramo inmersiva">
      <iframe
        ref={frame}
        className="ramo-frame inmersiva-frame"
        src={src}
        title={title}
        loading="lazy"
        allow="fullscreen; gyroscope; accelerometer"
        allowFullScreen
      />
      {poster && (
        <button type="button" className="inmersiva-open" onClick={open}>
          {poster}
        </button>
      )}
    </div>
  );
}
