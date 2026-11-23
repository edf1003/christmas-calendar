import { isPending } from '../../lib/markdown';

export function EmbedBlock({ provider, id }: { provider: 'spotify' | 'youtube'; id: string }) {
  if (isPending(id)) {
    return <div className="block media-missing">Falta el enlace de {provider === 'spotify' ? 'Spotify' : 'YouTube'}</div>;
  }

  if (provider === 'spotify') {
    // El id lleva su tipo delante: "playlist/xxxx", "track/xxxx" o "album/xxxx".
    return (
      <div className="block block-embed">
        <iframe
          title="Spotify"
          src={`https://open.spotify.com/embed/${id}?theme=0`}
          height={id.startsWith('track/') ? 152 : 352}
          loading="lazy"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        />
      </div>
    );
  }

  return (
    <div className="block block-embed block-embed-video">
      <iframe
        title="YouTube"
        src={`https://www.youtube-nocookie.com/embed/${id}`}
        loading="lazy"
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}
