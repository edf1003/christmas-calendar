import type { MouseEvent } from 'react';
import { config } from '../../content/config';
import { hearts, originOf } from '../../lib/celebrate';
import { isPending, plain } from '../../lib/markdown';
import { useStoredSet } from '../../lib/storage';

export function VoucherBlock({ id, label, whatsappText }: { id: string; label: string; whatsappText: string }) {
  const redeemed = useStoredSet<string>('vales');
  const used = redeemed.has(id);
  const number = config.whatsappNumber.replace(/\D/g, '');
  const ready = !isPending(config.whatsappNumber) && number.length > 6;

  const redeem = (e: MouseEvent<HTMLButtonElement>) => {
    if (!ready) return;
    if (!used) hearts(originOf(e.currentTarget));
    const url = `https://wa.me/${number}?text=${encodeURIComponent(plain(whatsappText))}`;
    window.open(url, '_blank', 'noopener');
    redeemed.add(id);
  };

  return (
    <div className={`block voucher${used ? ' is-used' : ''}`}>
      <span className="voucher-kicker">{used ? 'Vale canjeado' : 'Vale'}</span>
      <p className="voucher-label">{isPending(label) ? <span className="pending">{plain(label)}</span> : label}</p>
      <button type="button" className="btn btn-gold" onClick={redeem} disabled={!ready}>
        {used ? 'Volver a enviar' : 'Canjear'}
      </button>
      {!ready && <p className="voucher-note">Falta tu número de WhatsApp en config.ts</p>}
    </div>
  );
}
