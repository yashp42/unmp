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
  // Filter out current entity
  const filteredAlbums = (Array.isArray(albums) ? albums : []).filter((a) => a && a.id !== currentId && (a.artist_id === artistId || a.id === albumId)).slice(0, 3);
  const filteredTracks = (Array.isArray(tracks) ? tracks : []).filter((t) => t && t.id !== currentId && (t.artist_id === artistId || t.album_id === albumId)).slice(0, 4);
  const filteredLore = (Array.isArray(lore) ? lore : []).filter((l) => l && l.id !== currentId && (l.album_id === albumId)).slice(0, 3);
  const filteredTheories = (Array.isArray(theories) ? theories : []).filter((th) => th && th.id !== currentId && (th.album_id === albumId)).slice(0, 3);

  const totalRelated = (filteredAlbums?.length || 0) + (filteredTracks?.length || 0) + (filteredLore?.length || 0) + (filteredTheories?.length || 0);

  if (totalRelated === 0) {
    return null;
  }

  return (
    <div className="mt-12 pt-8 border-t-2 border-[var(--ink)] space-y-6">
      <div className="flex items-center justify-between gap-2 border-b-2 border-[var(--ink)] pb-3">
        <h3 className="text-h2 text-[var(--ink)]">
          CONNECTED ARCHIVE NODES
        </h3>
        <span className="tag-chip font-bold">
          {totalRelated} CONNECTED
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Related Albums */}
        {filteredAlbums.map((album) => (
          <Link
            key={album.id}
            to={`/album/${album.id}`}
            className="group flex items-center gap-3 p-3 bg-white border-2 border-[var(--ink)] hover:translate-x-0.5 hover:-translate-y-0.5 transition-transform"
          >
            <img src={album.cover_art_url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300'} alt={album.title} className="w-12 h-12 border border-[var(--ink)] object-cover flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="meta-ink">
                ALBUM NODE
              </div>
              <p className="text-body font-bold text-[var(--ink)] truncate group-hover:underline">
                {album.title}
              </p>
              <p className="meta">{album.year || 'Canonical Release'}</p>
            </div>
            <span className="meta-ink">→</span>
          </Link>
        ))}

        {/* Related Tracks */}
        {filteredTracks.map((track) => (
          <Link
            key={track.id}
            to={`/track/${track.id}`}
            className="group flex items-center gap-3 p-3 bg-white border-2 border-[var(--ink)] hover:translate-x-0.5 hover:-translate-y-0.5 transition-transform"
          >
            <div className="w-12 h-12 bg-[var(--parchment)] border border-[var(--ink)] flex items-center justify-center meta-ink flex-shrink-0">
              AUDIO
            </div>
            <div className="flex-1 min-w-0">
              <div className="meta-ink">
                TRACK NODE
              </div>
              <p className="text-body font-bold text-[var(--ink)] truncate group-hover:underline">
                {track.title}
              </p>
              <p className="meta">{track.duration || 'Archive Audio'}</p>
            </div>
            <span className="meta-ink">→</span>
          </Link>
        ))}

        {/* Related Lore */}
        {filteredLore.map((item) => (
          <Link
            key={item.id}
            to={`/lore/${item.id}`}
            className="group flex items-center gap-3 p-3 bg-white border-2 border-[var(--ink)] hover:translate-x-0.5 hover:-translate-y-0.5 transition-transform"
          >
            <div className="w-12 h-12 bg-[var(--parchment)] border border-[var(--ink)] flex items-center justify-center meta-ink flex-shrink-0">
              LORE
            </div>
            <div className="flex-1 min-w-0">
              <div className="meta-ink">
                EDITORIAL LORE
              </div>
              <p className="text-body font-bold text-[var(--ink)] truncate group-hover:underline">
                {item.title}
              </p>
              <p className="font-editorial italic text-small text-[var(--ink-soft)]">By {item.author}</p>
            </div>
            <span className="meta-ink">→</span>
          </Link>
        ))}

        {/* Related Theories */}
        {filteredTheories.map((theory) => (
          <Link
            key={theory.id}
            to={`/theory/${theory.id}`}
            className="group flex items-center gap-3 p-3 bg-white border-2 border-[var(--ink)] hover:translate-x-0.5 hover:-translate-y-0.5 transition-transform"
          >
            <div className="w-12 h-12 bg-[var(--parchment)] border border-[var(--ink)] flex items-center justify-center meta-ink flex-shrink-0">
              HYP
            </div>
            <div className="flex-1 min-w-0">
              <div className="meta-ink">
                RESEARCH THEORY
              </div>
              <p className="text-body font-bold text-[var(--ink)] truncate group-hover:underline">
                {theory.title}
              </p>
              <p className="meta">By @{theory.author_handle || theory.author} • ▲ {theory.supporters || 0}</p>
            </div>
            <span className="meta-ink">→</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

