import type { Block } from '../../content/types';
import { Markdown } from '../../lib/markdown';
import { CandadoBlock } from './CandadoBlock';
import { EmbedBlock } from './EmbedBlock';
import { ExamenBlock } from './ExamenBlock';
import { ExperienceBlock } from './ExperienceBlock';
import { FichaBlock } from './FichaBlock';
import { GalleryBlock } from './GalleryBlock';
import { PhotoBlock } from './PhotoBlock';
import { SorpresaBlock } from './SorpresaBlock';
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
    case 'gallery':
      return <GalleryBlock photos={block.photos} />;
    case 'voice':
      return <VoiceBlock src={block.src} label={block.label} />;
    case 'embed':
      return <EmbedBlock provider={block.provider} id={block.id} />;
    case 'voucher':
      return <VoucherBlock id={block.id} label={block.label} whatsappText={block.whatsappText} group={block.group} />;
    case 'examen':
      return <ExamenBlock items={block.items} />;
    case 'ficha':
      return <FichaBlock title={block.title} rows={block.rows} note={block.note} />;
    case 'experience':
      return <ExperienceBlock name={block.name} day={day} />;
    case 'sorpresa':
      return <SorpresaBlock day={day} hora={block.hora} titulo={block.titulo} texto={block.texto} icono={block.icono} />;
    case 'candado':
      return <CandadoBlock id={block.id} code={block.code} prompt={block.prompt} hint={block.hint} blocks={block.blocks} day={day} />;
  }
}
