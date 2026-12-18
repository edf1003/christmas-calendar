import { paseoLondres } from '../content/experiencias';
import Inmersiva from './Inmersiva';
import type { ExperienceProps } from './registry';

const src = `/londres/paseo.html?${new URLSearchParams({ data: JSON.stringify(paseoLondres) })}`;

/** Día 20: paseo nocturno por las luces de Londres, de Fortnum & Mason a Tower Bridge. */
export default function PaseoLondres(_: ExperienceProps) {
  return <Inmersiva src={src} title="Paseo por Londres" poster="Pasear a pantalla completa ⤢" />;
}
