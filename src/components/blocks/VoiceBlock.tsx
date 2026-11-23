import { useEffect, useRef, useState } from 'react';
import { plain } from '../../lib/markdown';

export function VoiceBlock({ src, label }: { src: string; label?: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    const onTime = () => setProgress(a.duration ? a.currentTime / a.duration : 0);
    const onEnd = () => {
      setPlaying(false);
      setProgress(0);
    };
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('ended', onEnd);
    return () => {
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('ended', onEnd);
    };
  }, []);

  const toggle = async () => {
    const a = audio.current;
    if (!a) return;
    if (playing) {
      a.pause();
      setPlaying(false);
      return;
    }
    try {
      await a.play();
      setPlaying(true);
    } catch {
      setFailed(true);
    }
  };

  if (failed) return <div className="block media-missing">Falta la nota de voz: {src}</div>;

  return (
    <div className="block block-voice">
      <button type="button" className="voice-btn" onClick={toggle} aria-label={playing ? 'Pausar' : 'Escuchar'}>
        {playing ? (
          <svg viewBox="0 0 24 24" aria-hidden>
            <rect x="6" y="5" width="4" height="14" rx="1" />
            <rect x="14" y="5" width="4" height="14" rx="1" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
          </svg>
        )}
      </button>
      <div className="voice-body">
        <span className="voice-label">{label ? plain(label) : 'Nota de voz'}</span>
        <div className="voice-track">
          <div className="voice-fill" style={{ transform: `scaleX(${progress})` }} />
        </div>
      </div>
      <audio ref={audio} src={src} preload="none" onError={() => setFailed(true)} />
    </div>
  );
}
