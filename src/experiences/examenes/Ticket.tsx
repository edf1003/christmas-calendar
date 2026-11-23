import { motion } from 'framer-motion';
import { ticket } from '../../content/experiencias';

/** Día 14: ticket de compra que sale como si se imprimiera. */
export default function Ticket() {
  return (
    <div className="ticket-ranura">
      <motion.div
        className="ticket"
        initial={{ y: '-100%' }}
        animate={{ y: 0 }}
        transition={{ duration: 1.6, ease: [0.3, 0.7, 0.3, 1] }}
      >
        <p className="ticket-tienda">{ticket.tienda}</p>
        <p className="ticket-fecha">{ticket.fecha}</p>
        <div className="ticket-linea-sep" />
        {ticket.lineas.map((l) => (
          <div key={l.concepto} className="ticket-linea">
            <span>{l.concepto}</span>
            <span className="ticket-cant">{l.cantidad}</span>
            <span className="ticket-precio">{l.precio}</span>
          </div>
        ))}
        <div className="ticket-linea-sep" />
        <div className="ticket-total">
          <span>TOTAL</span>
          <span>{ticket.total}</span>
        </div>
        <p className="ticket-pie">{ticket.pie}</p>
        <div className="ticket-barras" aria-hidden />
      </motion.div>
    </div>
  );
}
