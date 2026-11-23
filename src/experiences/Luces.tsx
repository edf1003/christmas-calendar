import { luces } from '../content/experiencias';

const src = `/luces/luces.html?${new URLSearchParams({ msg: luces.mensaje, hint: luces.instruccion })}`;

/** Día 18: guirnalda en ASCII (public/luces/luces.html) que parpadea el mensaje en morse. */
export default function Luces() {
  return (
    <div className="ramo">
      <iframe className="ramo-frame luces-frame" src={src} title="Luces de Navidad" loading="lazy" />
      <a className="ramo-full" href={src} target="_blank" rel="noopener">
        Ver a pantalla completa
      </a>
    </div>
  );
}
