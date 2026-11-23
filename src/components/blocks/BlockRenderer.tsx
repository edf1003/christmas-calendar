import type { Block } from '../../content/types';
import { Markdown } from '../../lib/markdown';
import { EmbedBlock } from './EmbedBlock';
import { ExperienceBlock } from './ExperienceBlock';
import { PhotoBlock } from './PhotoBlock';
import { VoiceBlock } from './VoiceBlock';
import { VoucherBlock } from './VoucherBlock';

export function BlockRenderer({ block, day }: { block: Block; day: number }) {
  switch (block.type) {
    case 'text':
      return (
        <div className="block block-text">
          <Markdown md={block.md} />
        </div>
      );
    case 'photo':
      return <PhotoBlock src={block.src} caption={block.caption} />;
    case 'voice':
      return <VoiceBlock src={block.src} label={block.label} />;
    case 'embed':
      return <EmbedBlock provider={block.provider} id={block.id} />;
    case 'voucher':
      return <VoucherBlock id={block.id} label={block.label} whatsappText={block.whatsappText} />;
    case 'experience':
      return <ExperienceBlock name={block.name} day={day} />;
  }
}
