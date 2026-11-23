import type { ExperienceProps } from './registry';

/** Ramo de lirios en ASCII animado (public/ramo/lily_bouquet.html), incrustado en la puerta. */
export default function Ramo(_: ExperienceProps) {
  return (
    <div className="ramo">
      <iframe className="ramo-frame" src="/ramo/lily_bouquet.html" title="Ramo de lirios" loading="lazy" />
      <a className="ramo-full" href="/ramo/lily_bouquet.html" target="_blank" rel="noopener">
        Ver a pantalla completa
      </a>
    </div>
  );
}
