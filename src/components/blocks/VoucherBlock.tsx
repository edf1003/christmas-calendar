import type { MouseEvent } from 'react';
import { config } from '../../content/config';
import { hearts, originOf } from '../../lib/celebrate';
import { isPending, plain } from '../../lib/markdown';
import { useStored, useStoredSet } from '../../lib/storage';

type Props = { id: string; label: string; whatsappText: string; group?: string };

export function VoucherBlock({ id, label, whatsappText, group }: Props) {
  const redeemed = useStoredSet<string>('vales');
  // Vales de "elige uno": se guarda cuál se eligió del grupo
  const [chosen, setChosen] = useStored<string | null>(`vales-grupo-${group ?? 'ninguno'}`, null);
  const used = redeemed.has(id);
  const otherChosen = !!group && chosen !== null && chosen !== id;
  const number = config.whatsappNumber.replace(/\D/g, '');
  const ready = !isPending(config.whatsappNumber) && number.length > 6;

  const redeem = (e: MouseEvent<HTMLButtonElement>) => {
    if (!ready || otherChosen) return;
    if (!used) hearts(originOf(e.currentTarget));
    const url = `https://wa.me/${number}?text=${encodeURIComponent(plain(whatsappText))}`;
    window.open(url, '_blank', 'noopener');
    redeemed.add(id);
    if (group) setChosen(id);
  };

  let kicker = group ? 'Elige uno' : 'Vale';
  if (used) kicker = group ? 'Tu elección' : 'Vale canjeado';
  else if (otherChosen) kicker = 'Elegiste otro';

  return (
    <div className={`block voucher${used ? ' is-used' : ''}${otherChosen ? ' is-other' : ''}`}>
      <span className="voucher-kicker">{kicker}</span>
      <p className="voucher-label">{isPending(label) ? <span className="pending">{plain(label)}</span> : label}</p>
      {!otherChosen && (
        <button type="button" className="btn btn-gold" onClick={redeem} disabled={!ready}>
          {used ? 'Volver a enviar' : group ? 'Elijo este' : 'Canjear'}
        </button>
      )}
      {!ready && <p className="voucher-note">Falta tu número de WhatsApp en config.ts</p>}
    </div>
  );
}
