import React, { useState } from 'react';
import { ExternalLink, Play, ChevronDown, ChevronUp, Music } from 'lucide-react';

interface SpotifyOpenWebPlayerProps {
  title: string;
  artistName: string;
  spotifyId?: string;
  type?: 'track' | 'album' | 'playlist' | 'search';
  compact?: boolean;
}

export const SpotifyOpenWebPlayer: React.FC<SpotifyOpenWebPlayerProps> = ({
  title,
  artistName,
  spotifyId,
  type = 'track',
  compact = false
}) => {
  const [isExpanded, setIsExpanded] = useState(!compact);

  // Construct iframe embed URL
  let embedUrl = '';
  if (spotifyId) {
    embedUrl = `https://open.spotify.com/embed/${type}/${spotifyId}?utm_source=generator&theme=0`;
  } else {
    const query = encodeURIComponent(`${title} ${artistName}`);
    embedUrl = `https://open.spotify.com/embed/search/${query}?utm_source=generator&theme=0`;
  }

  const directWebSearchUrl = `https://open.spotify.com/search/${encodeURIComponent(`${title} ${artistName}`)}`;

  return (
    <div className="border-2 border-[var(--ink)] bg-white text-[var(--ink)] p-4 font-mono text-xs my-4 shadow-[4px_4px_0px_0px_var(--ink)] transition-all">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-[var(--ink)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-6 h-6 bg-[#1DB954] text-black border border-[var(--ink)] flex items-center justify-center shrink-0 font-black shadow-[1px_1px_0px_0px_var(--ink)]">
            <Music size={12} />
          </div>
          <div className="min-w-0">
            <span className="font-display font-black text-xs uppercase tracking-wider text-[var(--ink)] block truncate">
              Spotify Archive Player
            </span>
            <span className="font-editorial italic text-sm text-[var(--ink-soft)] truncate block">
              {title} — {artistName}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={directWebSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="brutal-btn brutal-btn-sm spotify font-bold text-[11px] uppercase"
          >
            <span>Open in Spotify</span>
            <ExternalLink size={11} />
          </a>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="brutal-btn brutal-btn-sm invert font-bold text-[11px] uppercase"
            title={isExpanded ? 'Collapse Player' : 'Expand Player'}
            aria-label={isExpanded ? 'Collapse Spotify Player' : 'Expand Spotify Player'}
          >
            <span>{isExpanded ? 'Hide Player' : 'Show Player'}</span>
            {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        </div>
      </div>

      {isExpanded ? (
        <div className="mt-3">
          <iframe
            src={embedUrl}
            width="100%"
            height={compact ? '80' : '152'}
            frameBorder="0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className="border-2 border-[var(--ink)] bg-[var(--parchment)] shadow-[2px_2px_0px_0px_var(--ink)]"
            title={`Spotify embed for ${title}`}
          />
        </div>
      ) : (
        <div className="mt-2.5 flex items-center justify-between text-xs text-[var(--ink-soft)] font-editorial italic">
          <span className="truncate">
            Listen directly via Spotify embedded web player
          </span>
          <button
            onClick={() => setIsExpanded(true)}
            className="text-[var(--ink)] hover:text-[var(--hyperpop)] flex items-center gap-1.5 font-display font-bold uppercase text-[11px] not-italic ml-2"
          >
            <Play size={10} className="fill-current" /> Expand Embedded Stream
          </button>
        </div>
      )}
    </div>
  );
};

