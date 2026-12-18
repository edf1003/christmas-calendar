import { vinilos } from '../content/experiencias';
import Inmersiva from './Inmersiva';
import type { ExperienceProps } from './registry';

const { pendiente: _p, ...data } = vinilos;
const src = `/vinilos/tienda.html?${new URLSearchParams({ data: JSON.stringify(data) })}`;

/** Día 19: tienda de discos; una caja por canción y la caja cobra 0 € y abre la playlist. */
export default function Vinilos(_: ExperienceProps) {
  return <Inmersiva src={src} title="La tienda de discos" poster="Entrar en la tienda ⤢" />;
}
