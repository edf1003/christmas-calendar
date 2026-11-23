import { motion } from 'framer-motion';
import { useState } from 'react';
import { factura } from '../../content/experiencias';

/** Día 21: factura de diciembre. Al tocarla cae un sello rojo de PAGADO. */
export default function Factura() {
  const [stamped, setStamped] = useState(false);

  return (
    <div className="factura-wrap">
      <motion.button
        type="button"
        className="factura"
        onClick={() => setStamped(true)}
        animate={stamped ? { x: [0, -4, 4, -2, 0], y: [0, 2, -1, 0] } : {}}
        transition={{ duration: 0.3, delay: 0.25 }}
        aria-label={stamped ? 'Factura pagada' : factura.pista}
      >
        <span className="factura-cabecera">
          <strong>{factura.numero}</strong>
          <span>Cliente: {factura.cliente}</span>
        </span>
        <span className="factura-concepto">{factura.concepto}</span>
        {factura.lineas.map((l) => (
          <span key={l.concepto} className="factura-linea">
            <span>{l.concepto}</span>
            <span>{l.importe}</span>
          </span>
        ))}
        <span className="factura-total">
          <span>Total</span>
          <span>{factura.total}</span>
        </span>

        {stamped && (
          <motion.span
            className="factura-sello"
            initial={{ scale: 2.6, opacity: 0, rotate: -4 }}
            animate={{ scale: 1, opacity: 0.92, rotate: -14 }}
            transition={{ type: 'spring', damping: 14, stiffness: 320 }}
          >
            {factura.sello}
          </motion.span>
        )}
      </motion.button>
      {!stamped && <p className="factura-pista">{factura.pista}</p>}
    </div>
  );
}
