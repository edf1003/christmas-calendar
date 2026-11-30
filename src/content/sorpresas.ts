/**
 * SORPRESAS DE LA NOCHE
 *
 * Para los días que quieras pasar a verla y darle algo (sobre todo los de examen).
 * Cada sorpresa aparece al final de la puerta de ese día como un regalito cerrado
 * con su cuenta atrás, y se puede abrir a partir de la hora indicada (hora de Madrid).
 *
 * Para añadir una: copia una línea, cambia el día, la hora y el texto.
 * Para quitarla: borra su línea.
 *
 * Iconos disponibles: 'flor', 'ramo', 'chocolate', 'cafe', 'taza', 'carta', 'vela', 'regalo'.
 * El detalle lo llevas tú en persona: esto solo lo anuncia y le pone ilusión.
 */

export type IconoSorpresa = 'flor' | 'ramo' | 'chocolate' | 'cafe' | 'taza' | 'carta' | 'vela' | 'regalo';

export type Sorpresa = {
  /** Hora de Madrid a partir de la que se puede abrir, "HH:MM". */
  hora: string;
  titulo: string;
  texto: string;
  icono: IconoSorpresa;
};

export const sorpresasNoche: Record<number, Sorpresa> = {
  // Ahora mismo no hay ninguna. Ejemplo para añadir una (quita las // de delante):
  // 11: {
  //   hora: '20:30',
  //   titulo: 'Primer examen, fuera',
  //   texto: 'Esta noche paso a verte un momento. Te traigo una flor.',
  //   icono: 'flor',
  // },
};
