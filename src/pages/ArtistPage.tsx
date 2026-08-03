import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { usePlayer } from '../lib/player';
import { Artist, Album, Track, LoreEntry, Theory } from '../types';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';
import { CitationEvidenceModal } from '../components/CitationEvidenceModal';

interface ArtistDetailResponse extends Artist {
  albums?: Album[];
  tracks?: Track[];
  lore?: LoreEntry[];
  theories?: Theory[];
  wiki_markdown?: string;
}

export const ArtistPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { playTrack, currentTrack, isPlaying, togglePlay } = usePlayer();

  const [artist, setArtist] = useState<ArtistDetailResponse | null>(null);
  const [relatedArtists, setRelatedArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [isCitationModalOpen, setIsCitationModalOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'discography' | 'tracks' | 'lore' | 'theories'>('overview');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);

    api.getArtist(id)
      .then((data) => {
        setArtist(data);
        // Fetch related artists in the same scene
        api.getArtists({ limit: 10 })
          .then((res) => {
            const list = Array.isArray(res) ? res : res.items || [];
            const filtered = list.filter((a) => a.id !== data.id && (a.scene === data.scene || a.era === data.era));
            setRelatedArtists(filtered.slice(0, 4));
          })
          .catch(console.error);
      })
      .catch((err) => {
        console.error('Failed to load artist:', err);
        setError('Artist node could not be retrieved from the catalog.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div id="artist-page-skeleton" className="max-w-[1480px] mx-auto px-4 sm:px-6 py-12 space-y-12">
        <BrutalSkeleton.Hero hasMedia={true} />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <BrutalSkeleton.Card mediaAspect="square" lines={3} />
          <BrutalSkeleton.Card mediaAspect="square" lines={3} />
          <BrutalSkeleton.Card mediaAspect="square" lines={3} />
        </div>
      </div>
    );
  }

  if (error || !artist) {
    return (
      <div id="artist-not-found" className="max-w-[1480px] mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="brutal-card-static p-12 bg-white max-w-xl mx-auto space-y-4">
          <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold">NODE NOT FOUND</span>
          <h1 className="font-display font-black text-3xl uppercase">Artist Catalog Entry Unmapped</h1>
          <p className="font-editorial italic text-lg text-[var(--ink-soft)]">
            {error || "The artist entry you requested does not exist in our institutional database."}
          </p>
          <div className="pt-4 flex justify-center gap-3">
            <Link to="/explore" className="brutal-btn invert">
              <span>EXPLORE CATALOG</span>
            </Link>
            <Link to="/connections" className="brutal-btn acid">
              <span>GRAPH MAP</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const albums = artist.albums || [];
  const tracks = artist.tracks || [];
  const lore = artist.lore || [];
  const theories = artist.theories || [];

  return (
    <div id="artist-page-container" className="max-w-[1480px] mx-auto px-4 sm:px-6 py-8 space-y-12 pb-16">
      {/* Top Breadcrumb Navigation */}
      <div id="artist-breadcrumbs" className="flex items-center gap-2 font-mono text-xs text-[var(--ink-mute)] border-b-2 border-[var(--ink)] pb-3">
        <Link to="/explore" className="hover:underline uppercase font-bold text-[var(--ink)]">
          ARCHIVE INDEX
        </Link>
        <span>/</span>
        <span className="uppercase text-[var(--ink-mute)]">{artist.scene || 'CULTURAL CANON'}</span>
        <span>/</span>
        <span className="uppercase text-[var(--hyperpop)] font-bold">{artist.name}</span>
      </div>

      {/* Hero Header Section */}
      <section id="artist-hero" className="brutal-card-static p-6 sm:p-10 bg-white relative overflow-hidden grain">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Info */}
          <div className="lg:col-span-8 space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tag-chip bg-[var(--acid)] text-black font-bold uppercase">
                {artist.scene || 'UNDERGROUND CANON'}
              </span>
              <span className="tag-chip bg-[var(--parchment-deep)] text-[var(--ink)] font-mono text-xs uppercase font-bold">
                ERA: {artist.era || '2010s–PRESENT'}
              </span>
              <span className="meta-ink text-xs">
                ARCHIVAL NODE ID: {artist.id}
              </span>
            </div>

            <h1 className="font-display font-black text-4xl sm:text-6xl md:text-7xl uppercase tracking-tighter leading-none text-[var(--ink)]">
              {artist.name}
            </h1>

            {artist.tagline && (
              <p className="font-editorial italic text-2xl sm:text-3xl text-[var(--hyperpop)] max-w-2xl leading-snug">
                "{artist.tagline}"
              </p>
            )}

            {artist.aliases && artist.aliases.length > 0 && (
              <div className="font-mono text-xs text-[var(--ink-mute)] flex items-center gap-2 uppercase">
                <span className="font-bold text-[var(--ink)]">KNOWN ALIASES & CIPHERS:</span>
                <span>{artist.aliases.join(' · ')}</span>
              </div>
            )}

            {/* Quick CTAs */}
            <div className="flex flex-wrap gap-3 pt-4 border-t-2 border-[var(--ink)]/20">
              <button
                onClick={() => setIsCitationModalOpen(true)}
                className="brutal-btn invert font-mono font-bold text-xs uppercase"
              >
                <span>PRIMARY EVIDENCE & SOURCES</span>
              </button>
              <Link
                to={`/connections?artist=${artist.id}`}
                className="brutal-btn acid font-mono font-bold text-xs uppercase"
              >
                <span>VIEW KNOWLEDGE GRAPH MAP</span>
              </Link>
            </div>
          </div>

          {/* Artist Photo / Visual Badge */}
          <div className="lg:col-span-4 flex justify-center lg:justify-end">
            <div className="w-full max-w-sm aspect-square border-2 border-[var(--ink)] shadow-[6px_6px_0px_0px_var(--ink)] overflow-hidden bg-[var(--parchment-deep)] relative">
              {artist.image_url ? (
                <img
                  src={artist.image_url}
                  alt={artist.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col justify-between p-6 bg-[var(--ink)] text-[var(--parchment)]">
                  <span className="meta font-bold text-[var(--acid)]">UNMAPPED CANON</span>
                  <span className="font-display font-black text-4xl uppercase tracking-tighter">
                    {artist.name}
                  </span>
                  <span className="meta-ink text-xs text-[var(--parchment-deep)]">
                    PRIMARY ARCHIVE PORTRAIT
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Navigation Facet Tabs */}
      <div id="artist-facet-tabs" className="flex items-center gap-2 border-b-2 border-[var(--ink)] pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 font-mono font-bold text-xs uppercase tracking-wider border-2 transition-all ${
            activeTab === 'overview'
              ? 'bg-[var(--ink)] text-white border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]'
              : 'bg-white text-[var(--ink)] border-[var(--ink)] hover:bg-[var(--parchment-deep)]'
          }`}
        >
          BIOGRAPHY & DOSSIER
        </button>
        <button
          onClick={() => setActiveTab('discography')}
          className={`px-4 py-2 font-mono font-bold text-xs uppercase tracking-wider border-2 transition-all ${
            activeTab === 'discography'
              ? 'bg-[var(--ink)] text-white border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]'
              : 'bg-white text-[var(--ink)] border-[var(--ink)] hover:bg-[var(--parchment-deep)]'
          }`}
        >
          DISCOGRAPHY UNIVERSES ({albums.length})
        </button>
        <button
          onClick={() => setActiveTab('tracks')}
          className={`px-4 py-2 font-mono font-bold text-xs uppercase tracking-wider border-2 transition-all ${
            activeTab === 'tracks'
              ? 'bg-[var(--ink)] text-white border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]'
              : 'bg-white text-[var(--ink)] border-[var(--ink)] hover:bg-[var(--parchment-deep)]'
          }`}
        >
          AUDIO CANON & STEMS ({tracks.length})
        </button>
        <button
          onClick={() => setActiveTab('lore')}
          className={`px-4 py-2 font-mono font-bold text-xs uppercase tracking-wider border-2 transition-all ${
            activeTab === 'lore'
              ? 'bg-[var(--ink)] text-white border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]'
              : 'bg-white text-[var(--ink)] border-[var(--ink)] hover:bg-[var(--parchment-deep)]'
          }`}
        >
          LORE DOSSIERS ({lore.length})
        </button>
        <button
          onClick={() => setActiveTab('theories')}
          className={`px-4 py-2 font-mono font-bold text-xs uppercase tracking-wider border-2 transition-all ${
            activeTab === 'theories'
              ? 'bg-[var(--ink)] text-white border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]'
              : 'bg-white text-[var(--ink)] border-[var(--ink)] hover:bg-[var(--parchment-deep)]'
          }`}
        >
          CONTESTED THEORIES ({theories.length})
        </button>
      </div>

      {/* Main Content Area */}
      <div className="space-y-12">
        {/* Biography & Dossier Tab */}
        {(activeTab === 'overview' || activeTab === 'discography' || activeTab === 'tracks') && (
          <section id="artist-biography" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-6">
              <div className="brutal-card-static p-6 sm:p-8 bg-white space-y-4">
                <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
                  <span className="meta-ink font-bold">BIOGRAPHICAL DOSSIER · UNMAPPED ARCHIVE</span>
                  <span className="tag-chip bg-[var(--parchment-deep)] text-xs uppercase font-bold">
                    VERIFIED CURATOR HISTORIES
                  </span>
                </div>

                <div className="editorial-prose font-editorial text-xl sm:text-2xl leading-relaxed text-[var(--ink)] space-y-4">
                  {artist.bio ? (
                    <p className="dropcap">
                      {artist.bio}
                    </p>
                  ) : (
                    <p className="dropcap">
                      {artist.name} remains one of the defining sonic architects of the {artist.scene || 'underground music'} landscape. Cataloged across multiple studio master sessions, sample chains, and uncredited production arrangements, their body of work represents a crucial nexus in contemporary music history.
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t-2 border-[var(--ink)]/15 flex items-center justify-between text-xs font-mono">
                  <span className="text-[var(--ink-mute)]">INSTITUTIONAL CITATIONS ATTACHED</span>
                  <button
                    onClick={() => setIsCitationModalOpen(true)}
                    className="text-[var(--chrome)] font-bold uppercase hover:underline"
                  >
                    READ VERIFIED SOURCES →
                  </button>
                </div>
              </div>
            </div>

            {/* Sidebar Stats & Archival Metadata */}
            <div className="lg:col-span-4 space-y-6">
              <div className="brutal-card-static p-6 bg-white space-y-4">
                <div className="meta-ink border-b-2 border-[var(--ink)] pb-2 font-bold">
                  CULTURAL METRICS & LINEAGE
                </div>

                <div className="space-y-3 font-mono text-xs">
                  <div className="flex justify-between items-center py-1 border-b border-[var(--ink)]/10">
                    <span className="text-[var(--ink-mute)] uppercase">PRIMARY CULTURAL SCENE</span>
                    <span className="font-bold text-[var(--ink)] uppercase">{artist.scene}</span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-[var(--ink)]/10">
                    <span className="text-[var(--ink-mute)] uppercase">CANONICAL ERA</span>
                    <span className="font-bold text-[var(--ink)] uppercase">{artist.era}</span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-[var(--ink)]/10">
                    <span className="text-[var(--ink-mute)] uppercase">DISCOGRAPHY RECORDS</span>
                    <span className="font-bold text-[var(--ink)] uppercase">{albums.length} ALBUMS</span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-[var(--ink)]/10">
                    <span className="text-[var(--ink-mute)] uppercase">CATALOGED STEMS</span>
                    <span className="font-bold text-[var(--ink)] uppercase">{tracks.length} TRACKS</span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-[var(--ink-mute)] uppercase">LORE & THEORIES</span>
                    <span className="font-bold text-[var(--ink)] uppercase">{lore.length + theories.length} DOSSIERS</span>
                  </div>
                </div>

                <div className="pt-2">
                  <Link
                    to={`/connections?artist=${artist.id}`}
                    className="brutal-btn invert w-full text-center block text-xs font-mono font-bold uppercase"
                  >
                    <span>EXPLORE SAMPLE GRAPH MAP</span>
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Discography Section */}
        {(activeTab === 'overview' || activeTab === 'discography') && (
          <section id="artist-discography" className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
              <div>
                <div className="meta-ink mb-1">CANONICAL DISCOGRAPHY</div>
                <h2 className="font-display font-black text-3xl sm:text-4xl uppercase tracking-tight">
                  ALBUM UNIVERSES ({albums.length})
                </h2>
              </div>
              <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold font-mono text-xs">
                EXPLORE RECORD HISTORIES
              </span>
            </div>

            {albums.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {albums.map((album) => (
                  <Link
                    key={album.id}
                    to={`/album/${album.id}`}
                    className="brutal-card p-6 flex flex-col justify-between bg-white group hover:translate-x-[2px] transition-transform"
                    data-testid={`artist-album-${album.id}`}
                  >
                    <div>
                      <div className="aspect-square w-full border-2 border-[var(--ink)] overflow-hidden mb-4 relative bg-[var(--parchment-deep)]">
                        {album.cover_art_url ? (
                          <img
                            src={album.cover_art_url}
                            alt={album.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div
                            className="w-full h-full flex flex-col justify-between p-4"
                            style={{ background: album.color || '#111' }}
                          >
                            <span className="meta font-bold text-[var(--acid)]">{album.year}</span>
                            <span className="font-display font-black text-2xl text-white uppercase">
                              {album.title}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between mb-2">
                        <span className="tag-chip bg-[var(--parchment-deep)] text-[10px] uppercase font-bold">
                          RECORD
                        </span>
                        <span className="meta-ink text-xs font-bold">{album.year}</span>
                      </div>

                      <h3 className="font-display font-black text-2xl uppercase tracking-tight group-hover:underline">
                        {album.title}
                      </h3>

                      <p className="font-editorial italic text-base mt-2 line-clamp-2 text-[var(--ink-soft)]">
                        {album.universe_tagline || 'Conceptual record universe.'}
                      </p>

                      {album.motifs && album.motifs.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-3">
                          {album.motifs.map((motif, idx) => (
                            <span key={idx} className="tag-chip text-[9px] uppercase font-mono">
                              {motif}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-6 pt-4 border-t-2 border-[var(--ink)]/15 flex items-center justify-between font-mono text-xs font-bold">
                      <span className="text-[var(--chrome)]">ENTER UNIVERSE</span>
                      <span className="text-[var(--ink)]">→</span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="brutal-card-static p-8 text-center bg-white">
                <p className="font-editorial italic text-lg text-[var(--ink-soft)]">
                  No individual albums have been indexed for this artist yet.
                </p>
              </div>
            )}
          </section>
        )}

        {/* Audio Canon & Key Tracks */}
        {(activeTab === 'overview' || activeTab === 'tracks') && (
          <section id="artist-tracks" className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
              <div>
                <div className="meta-ink mb-1">AUDIO CANON & RECORDING LOGS</div>
                <h2 className="font-display font-black text-3xl sm:text-4xl uppercase tracking-tight">
                  CATALOGED TRACKS & STEMS ({tracks.length})
                </h2>
              </div>
              <span className="tag-chip bg-[var(--chrome)] text-white font-bold font-mono text-xs">
                INSTANT AUDIO PLAYBACK
              </span>
            </div>

            {tracks.length > 0 ? (
              <div className="brutal-card-static divide-y-2 divide-[var(--ink)] overflow-hidden bg-white">
                {tracks.map((track) => {
                  const isThisPlaying = isPlaying && currentTrack?.id === track.id;
                  return (
                    <div
                      key={track.id}
                      className="flex items-center justify-between p-4 hover:bg-[var(--parchment)] transition-colors gap-4"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        {track.cover_art_url ? (
                          <Link to={`/track/${track.id}`}>
                            <img
                              src={track.cover_art_url}
                              alt={track.title}
                              className="w-12 h-12 border-2 border-[var(--ink)] object-cover shrink-0"
                            />
                          </Link>
                        ) : (
                          <div className="w-12 h-12 bg-[var(--parchment-deep)] border-2 border-[var(--ink)] flex items-center justify-center font-mono font-bold text-xs shrink-0">
                            [TRK]
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="tag-chip text-[9px] bg-[var(--acid)] text-black font-bold uppercase">
                              [AUDIO]
                            </span>
                            {track.album_title && (
                              <span className="meta-ink text-[10px] truncate">
                                FROM: {track.album_title}
                              </span>
                            )}
                          </div>
                          <Link
                            to={`/track/${track.id}`}
                            className="font-display font-bold text-lg text-[var(--ink)] uppercase truncate hover:underline block"
                          >
                            {track.title}
                          </Link>
                          {track.key_line && (
                            <p className="font-editorial italic text-xs text-[var(--ink-soft)] truncate">
                              "{track.key_line}"
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-xs text-[var(--ink-mute)] hidden sm:inline">
                          {track.duration || '03:45'}
                        </span>
                        {(track.preview_url || track.audio_url) && (
                          <button
                            onClick={() => {
                              if (currentTrack?.id === track.id) {
                                togglePlay();
                              } else {
                                playTrack(track);
                              }
                            }}
                            className="brutal-btn sm acid font-mono font-bold"
                          >
                            <span>{isThisPlaying ? 'PAUSE' : 'PLAY'}</span>
                          </button>
                        )}
                        <Link
                          to={`/track/${track.id}`}
                          className="brutal-btn sm invert font-mono text-xs"
                        >
                          <span>DETAILS</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="brutal-card-static p-8 text-center bg-white">
                <p className="font-editorial italic text-lg text-[var(--ink-soft)]">
                  No individual audio recordings indexed for this node yet.
                </p>
              </div>
            )}
          </section>
        )}

        {/* Associated Lore Section */}
        {(activeTab === 'overview' || activeTab === 'lore') && (
          <section id="artist-lore" className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
              <div>
                <div className="meta-ink mb-1">ARCHIVAL CULTURAL DOSSIERS</div>
                <h2 className="font-display font-black text-3xl sm:text-4xl uppercase tracking-tight">
                  LORE & ORAL HISTORIES ({lore.length})
                </h2>
              </div>
              <Link to="/lore" className="brutal-btn invert text-xs font-mono font-bold shrink-0">
                <span>BROWSE ALL LORE</span>
              </Link>
            </div>

            {lore.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {lore.map((entry) => (
                  <Link
                    key={entry.id}
                    to={`/lore/${entry.id}`}
                    className="brutal-card p-6 space-y-3 block bg-white group hover:translate-x-[2px] transition-transform"
                  >
                    <div className="flex items-center justify-between">
                      <span className="tag-chip bg-[var(--acid)] text-black font-bold text-[9px]">
                        [LORE DOSSIER]
                      </span>
                      <span className="meta-ink text-xs uppercase">{entry.depth || 'PRIMARY'} READ</span>
                    </div>

                    <h3 className="font-display font-black text-xl uppercase group-hover:underline text-[var(--ink)]">
                      {entry.title}
                    </h3>

                    <p className="font-editorial italic text-base line-clamp-3 text-[var(--ink-soft)] leading-relaxed">
                      {entry.excerpt}
                    </p>

                    <div className="pt-3 border-t border-[var(--ink)]/15 flex items-center justify-between font-mono text-xs font-bold">
                      <span className="meta-ink">BY @{(entry.author_handle || entry.author || 'ARCHIVIST').toUpperCase()}</span>
                      <span className="tag-chip bg-[var(--parchment-deep)] text-[var(--ink)] text-[10px]">
                        {entry.votes || 0} CO-SIGNS
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="brutal-card-static p-8 text-center bg-white space-y-3">
                <p className="font-editorial italic text-lg text-[var(--ink-soft)]">
                  No lore dossiers authored for this artist yet.
                </p>
                <Link to="/lore" className="brutal-btn acid inline-block text-xs font-mono font-bold">
                  <span>SUBMIT LORE DOSSIER</span>
                </Link>
              </div>
            )}
          </section>
        )}

        {/* Contested Theories Section */}
        {(activeTab === 'overview' || activeTab === 'theories') && (
          <section id="artist-theories" className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
              <div>
                <div className="meta-ink mb-1">CONTESTED TERRAIN & CITATION DEBATES</div>
                <h2 className="font-display font-black text-3xl sm:text-4xl uppercase tracking-tight">
                  THEORIES & CITATIONS ({theories.length})
                </h2>
              </div>
              <Link to="/theories" className="brutal-btn invert text-xs font-mono font-bold shrink-0">
                <span>BROWSE ALL DEBATES</span>
              </Link>
            </div>

            {theories.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {theories.map((theory) => (
                  <Link
                    key={theory.id}
                    to={`/theory/${theory.id}`}
                    className="brutal-card p-6 space-y-3 block bg-white group hover:translate-x-[2px] transition-transform"
                  >
                    <div className="flex items-center justify-between">
                      <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold text-[9px]">
                        [THEORY]
                      </span>
                      <span className="meta-ink text-xs uppercase">{theory.stance || 'HYPOTHESIS'}</span>
                    </div>

                    <h3 className="font-display font-black text-xl uppercase group-hover:underline text-[var(--ink)]">
                      {theory.title}
                    </h3>

                    <p className="font-editorial italic text-base line-clamp-2 text-[var(--ink-soft)]">
                      {theory.abstract}
                    </p>

                    <div className="pt-3 border-t border-[var(--ink)]/15 flex items-center justify-between font-mono text-xs font-bold">
                      <span className="meta-ink">BY @{(theory.author || 'ARCHIVIST').toUpperCase()}</span>
                      <div className="flex gap-2">
                        <span className="tag-chip bg-[var(--acid)] text-black text-[9px]">
                          {theory.supporters || 0} CO-SIGN
                        </span>
                        <span className="tag-chip bg-[var(--parchment-deep)] text-[9px]">
                          {theory.challengers || 0} PUSH BACK
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="brutal-card-static p-8 text-center bg-white space-y-3">
                <p className="font-editorial italic text-lg text-[var(--ink-soft)]">
                  No contested theories recorded for this artist yet.
                </p>
              </div>
            )}
          </section>
        )}

        {/* Related Artists in Scene / No Dead Ends */}
        {relatedArtists.length > 0 && (
          <section id="artist-related" className="space-y-6 pt-6 border-t-2 border-[var(--ink)]">
            <div className="flex items-center justify-between">
              <div>
                <div className="meta-ink mb-1">ARCHIVAL CONNECTIONS</div>
                <h2 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight">
                  RELATED CANON NODES ({artist.scene || 'SAME ERA'})
                </h2>
              </div>
              <Link to="/explore" className="brutal-btn invert text-xs font-mono font-bold">
                <span>VIEW FULL CATALOG INDEX</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedArtists.map((rel) => (
                <Link
                  key={rel.id}
                  to={`/artist/${rel.id}`}
                  className="brutal-card p-5 block bg-white group hover:translate-x-[2px] transition-transform"
                >
                  <div className="flex items-center gap-3 mb-3">
                    {rel.image_url ? (
                      <img
                        src={rel.image_url}
                        alt={rel.name}
                        className="w-10 h-10 border-2 border-[var(--ink)] object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 bg-[var(--parchment-deep)] border-2 border-[var(--ink)] flex items-center justify-center font-display font-bold text-sm">
                        {(rel.name || '?')[0]}
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="tag-chip text-[9px] bg-[var(--parchment-deep)] uppercase font-bold">
                        {rel.scene}
                      </span>
                      <h4 className="font-display font-bold text-base truncate uppercase group-hover:underline">
                        {rel.name}
                      </h4>
                    </div>
                  </div>
                  <p className="font-editorial italic text-xs line-clamp-2 text-[var(--ink-soft)]">
                    {rel.tagline || rel.bio}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Next Steps / Archival Contribution Callout */}
      <section id="artist-next-steps" className="brutal-card p-6 sm:p-8 bg-[var(--acid)] text-[var(--ink)] space-y-4 border-2 border-[var(--ink)] shadow-[6px_6px_0_0_var(--ink)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1">
            <span className="tag-chip bg-[var(--ink)] text-[#e2f952] font-bold text-[10px] uppercase">
              NEXT STEPS · ARCHIVAL CONTRIBUTION
            </span>
            <h3 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight text-[var(--ink)] mt-1">
              KNOW AN UNRECORDED DETAIL ABOUT {artist.name.toUpperCase()}?
            </h3>
            <p className="font-editorial italic text-base sm:text-lg text-[var(--ink-soft)] max-w-2xl">
              Map an uncredited sample, studio equipment log, or speculative timeline theory into the global archive.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              onClick={() => setIsCitationModalOpen(true)}
              className="brutal-btn invert text-xs font-mono font-bold uppercase"
            >
              PRIMARY EVIDENCE
            </button>
            <Link to="/lore" className="brutal-btn text-xs font-mono font-bold uppercase">
              SUBMIT LORE
            </Link>
            <Link to="/theories" className="brutal-btn accent text-xs font-mono font-bold uppercase">
              PROPOSE THEORY
            </Link>
          </div>
        </div>
      </section>

      {/* Primary Source Evidence Modal */}
      <CitationEvidenceModal
        entityType="artist"
        entityId={artist.id}
        isOpen={isCitationModalOpen}
        onClose={() => setIsCitationModalOpen(false)}
        title={`Primary Evidence for ${artist.name}`}
      />
    </div>
  );
};

export default ArtistPage;
