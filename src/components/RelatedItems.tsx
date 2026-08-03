import React from 'react';
import { Link } from 'react-router-dom';
import type { Album, Track, LoreEntry, Theory } from '../types';

interface RelatedItemsProps {
  currentId?: string;
  artistId?: string;
  albumId?: string;
  tags?: string[];
  albums?: Album[];
  tracks?: Track[];
  lore?: LoreEntry[];
  theories?: Theory[];
}

export function RelatedItems({
  currentId,
  artistId,
  albumId,
  albums = [],
  tracks = [],
  lore = [],
  theories = []
}: RelatedItemsProps) {
  // Primary matching items
  const primaryAlbums = (Array.isArray(albums) ? albums : []).filter((a) => a && a.id !== currentId && (a.artist_id === artistId || a.id === albumId));
  const fallbackAlbums = (Array.isArray(albums) ? albums : []).filter((a) => a && a.id !== currentId && !primaryAlbums.includes(a));
  const combinedAlbums = [...primaryAlbums, ...fallbackAlbums].slice(0, 2);

  const primaryTracks = (Array.isArray(tracks) ? tracks : []).filter((t) => t && t.id !== currentId && (t.artist_id === artistId || t.album_id === albumId));
  const fallbackTracks = (Array.isArray(tracks) ? tracks : []).filter((t) => t && t.id !== currentId && !primaryTracks.includes(t));
  const combinedTracks = [...primaryTracks, ...fallbackTracks].slice(0, 2);

  const primaryLore = (Array.isArray(lore) ? lore : []).filter((l) => l && l.id !== currentId && (l.album_id === albumId));
  const fallbackLore = (Array.isArray(lore) ? lore : []).filter((l) => l && l.id !== currentId && !primaryLore.includes(l));
  const combinedLore = [...primaryLore, ...fallbackLore].slice(0, 2);

  const primaryTheories = (Array.isArray(theories) ? theories : []).filter((th) => th && th.id !== currentId && (th.album_id === albumId));
  const fallbackTheories = (Array.isArray(theories) ? theories : []).filter((th) => th && th.id !== currentId && !primaryTheories.includes(th));
  const combinedTheories = [...primaryTheories, ...fallbackTheories].slice(0, 2);

  const totalRelated = combinedAlbums.length + combinedTracks.length + combinedLore.length + combinedTheories.length;

  if (totalRelated === 0) {
    return null;
  }

  return (
    <div className="mt-12 pt-8 border-t-2 border-[var(--ink)] space-y-6">
      <div className="flex items-center justify-between gap-2 border-b-2 border-[var(--ink)] pb-3">
        <div>
          <span className="meta-ink font-bold text-xs uppercase block">DISCOVERY RABBIT HOLE</span>
          <h3 className="text-h2 text-[var(--ink)]">
            CONNECTED ARCHIVE NODES
          </h3>
        </div>
        <span className="tag-chip bg-[var(--acid)] text-black font-bold">
          {totalRelated} CONNECTED
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Related Albums */}
        {combinedAlbums.map((album) => (
          <Link
            key={album.id}
            to={`/album/${album.id}`}
            className="group flex items-center gap-3 p-3 bg-white border-2 border-[var(--ink)] shadow-[3px_3px_0_0_var(--ink)] hover:translate-x-0.5 hover:-translate-y-0.5 transition-transform"
          >
            <img
              src={album.cover_art_url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300'}
              alt={album.title}
              className="w-12 h-12 border border-[var(--ink)] object-cover flex-shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="meta-ink text-[10px]">
                ALBUM UNIVERSE NODE
              </div>
              <p className="text-body font-bold text-[var(--ink)] truncate group-hover:underline uppercase">
                {album.title}
              </p>
              <p className="meta">{album.artist_id || 'Canonical Release'} · {album.year || 'Archive'}</p>
            </div>
            <span className="meta-ink font-bold">→</span>
          </Link>
        ))}

        {/* Related Tracks */}
        {combinedTracks.map((track) => (
          <Link
            key={track.id}
            to={`/track/${track.id}`}
            className="group flex items-center gap-3 p-3 bg-white border-2 border-[var(--ink)] shadow-[3px_3px_0_0_var(--ink)] hover:translate-x-0.5 hover:-translate-y-0.5 transition-transform"
          >
            <div className="w-12 h-12 bg-[var(--acid)] text-black border border-[var(--ink)] flex items-center justify-center meta-ink font-bold flex-shrink-0 text-xs">
              TRACK
            </div>
            <div className="flex-1 min-w-0">
              <div className="meta-ink text-[10px]">
                AUDIO ENTRY NODE
              </div>
              <p className="text-body font-bold text-[var(--ink)] truncate group-hover:underline uppercase">
                {track.title}
              </p>
              <p className="meta">{track.artist_name || track.artist_id} · {track.duration || 'Archive Audio'}</p>
            </div>
            <span className="meta-ink font-bold">→</span>
          </Link>
        ))}

        {/* Related Lore */}
        {combinedLore.map((item) => (
          <Link
            key={item.id}
            to={`/lore/${item.id}`}
            className="group flex items-center gap-3 p-3 bg-white border-2 border-[var(--ink)] shadow-[3px_3px_0_0_var(--ink)] hover:translate-x-0.5 hover:-translate-y-0.5 transition-transform"
          >
            <div className="w-12 h-12 bg-[var(--hyperpop)] text-white border border-[var(--ink)] flex items-center justify-center meta-ink font-bold flex-shrink-0 text-xs">
              LORE
            </div>
            <div className="flex-1 min-w-0">
              <div className="meta-ink text-[10px]">
                EDITORIAL ESSAY
              </div>
              <p className="text-body font-bold text-[var(--ink)] truncate group-hover:underline uppercase">
                {item.title}
              </p>
              <p className="font-editorial italic text-small text-[var(--ink-soft)]">By {item.author}</p>
            </div>
            <span className="meta-ink font-bold">→</span>
          </Link>
        ))}

        {/* Related Theories */}
        {combinedTheories.map((theory) => (
          <Link
            key={theory.id}
            to={`/theory/${theory.id}`}
            className="group flex items-center gap-3 p-3 bg-white border-2 border-[var(--ink)] shadow-[3px_3px_0_0_var(--ink)] hover:translate-x-0.5 hover:-translate-y-0.5 transition-transform"
          >
            <div className="w-12 h-12 bg-[var(--chrome)] text-white border border-[var(--ink)] flex items-center justify-center meta-ink font-bold flex-shrink-0 text-xs">
              HYP
            </div>
            <div className="flex-1 min-w-0">
              <div className="meta-ink text-[10px]">
                RESEARCH HYPOTHESIS
              </div>
              <p className="text-body font-bold text-[var(--ink)] truncate group-hover:underline uppercase">
                {theory.title}
              </p>
              <p className="meta">By @{theory.author_handle || theory.author} · ▲ {theory.supporters || 0}</p>
            </div>
            <span className="meta-ink font-bold">→</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
