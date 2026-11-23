import { cartasViaje } from '../content/experiencias';
import { Baraja } from './Baraja';

/** Día 6: baraja de preguntas para el camino. */
export default function CartasViaje() {
  return <Baraja cartas={cartasViaje} />;
}
