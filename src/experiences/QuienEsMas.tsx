import { quienEsMas } from '../content/experiencias';
import { Baraja } from './Baraja';

const cartas = quienEsMas.map((texto) => ({ tipo: '¿Quién es más probable que…', texto }));

/** Día 23: juego para dos. Una carta, a la de tres señaláis a quién le pega más. */
export default function QuienEsMas() {
  return <Baraja cartas={cartas} boton="Siguiente" pie="A la de tres, señalad. Si coincidís, punto para los dos." />;
}
