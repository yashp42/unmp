import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { usePlayer } from '../lib/player';
import { Track, Album, Artist, LoreEntry, Theory } from '../types';
import { CitationEvidenceModal } from '../components/CitationEvidenceModal';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';

const NATURAL_PRESETS = [
  { label: 'MF DOOM Catalog & Lore', query: 'MF DOOM' },
  { label: 'Albums influenced by jazz', query: 'jazz' },
  { label: 'Songs sampling Brazilian records', query: 'sample' },
  { label: 'Women producers & artists', query: 'SZA' },
  { label: 'Pitch-shifted R&B', query: 'Frank Ocean' },
  { label: 'Future Garage & Night Bus', query: 'Burial' }
];

export const SearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get('q') || '';
  const { playTrack, currentTrack, isPlaying, togglePlay } = usePlayer();

  const inputRef = useRef<HTMLInputElement>(null);
  const [inputQuery, setInputQuery] = useState(query);
  const [activeTab, setActiveTab] = useState<'all' | 'artists' | 'albums' | 'tracks' | 'lore' | 'theories'>('all');

  const [results, setResults] = useState<{
    tracks: Track[];
    albums: Album[];
    artists: Artist[];
    lore: LoreEntry[];
    theories: Theory[];
  }>({
    tracks: [],
    albums: [],
    artists: [],
    lore: [],
    theories: []
  });

  const [loading, setLoading] = useState(false);

  // Citation Evidence Modal State
  const [activeCitationModal, setActiveCitationModal] = useState<{
    isOpen: boolean;
    entityType?: string;
    entityId?: string;
    title?: string;
  }>({ isOpen: false });

  useEffect(() => {
    setInputQuery(query);
    if (!query.trim()) return;
    setLoading(true);
    api
      .search(query.trim())
      .then((res) => {
        setResults({
          tracks: Array.isArray(res?.tracks) ? res.tracks : [],
          albums: Array.isArray(res?.albums) ? res.albums : [],
          artists: Array.isArray(res?.artists) ? res.artists : [],
          lore: Array.isArray(res?.lore) ? res.lore : [],
          theories: Array.isArray(res?.theories) ? res.theories : []
        });
      })
      .catch((err) => {
        console.error(err);
        setResults({ tracks: [], albums: [], artists: [], lore: [], theories: [] });
      })
      .finally(() => setLoading(false));
  }, [query]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputQuery.trim()) {
      setSearchParams({ q: inputQuery.trim() });
    }
  };

  const handleClear = () => {
    setInputQuery('');
    setSearchParams({});
    if (inputRef.current) inputRef.current.focus();
  };

  const handlePresetClick = (presetQuery: string) => {
    setInputQuery(presetQuery);
    setSearchParams({ q: presetQuery });
  };

  const tracks = results?.tracks || [];
  const albums = results?.albums || [];
  const artists = results?.artists || [];
  const lore = results?.lore || [];
  const theories = results?.theories || [];

  const totalResults = tracks.length + albums.length + artists.length + lore.length + theories.length;

  return (
    <div id="search-page-container" className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Search Header Hero */}
      <div id="search-hero-card" className="brutal-card-static p-6 sm:p-8 space-y-6 bg-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <div>
            <span className="meta-ink font-bold">
              VOL. I / ARCHIVAL INDEX · MULTI-FACETED CULTURAL SEARCH ENGINE
            </span>
            <h1 className="font-display font-black text-3xl sm:text-5xl text-[var(--ink)] uppercase tracking-tight mt-1">
              UNMAPPED INTELLIGENCE SEARCH
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/connections')}
              className="brutal-btn sm invert"
            >
              <span>GRAPH MAP →</span>
            </button>
          </div>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSearchSubmit} className="relative max-w-3xl">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                ref={inputRef}
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="Search artists, albums, sample chops, lore, or 'Albums influenced by jazz'..."
                className="w-full bg-white border-2 border-[var(--ink)] text-[var(--ink)] font-mono text-sm py-3.5 px-4 focus:outline-none focus:ring-0 placeholder-[var(--ink-mute)] shadow-[3px_3px_0_0_var(--ink)] uppercase"
              />
              {inputQuery && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="absolute right-3 top-1/2 -translate-y-1/2 font-mono font-bold text-xs bg-[var(--parchment-deep)] border border-[var(--ink)] px-2 py-0.5 hover:bg-[var(--hyperpop)] hover:text-white"
                >
                  CLEAR
                </button>
              )}
            </div>
            <button
              type="submit"
              className="brutal-btn invert font-mono font-bold text-xs uppercase px-6 shrink-0"
            >
              <span>SEARCH</span>
            </button>
          </div>
        </form>

        {/* Natural Query Presets */}
        <div className="space-y-2 pt-2">
          <span className="meta-ink">POPULAR QUERIES & NATURAL LANGUAGE FILTERS:</span>
          <div className="flex flex-wrap gap-2">
            {NATURAL_PRESETS.map((p, idx) => (
              <button
                key={idx}
                onClick={() => handlePresetClick(p.query)}
                className="tag-chip bg-[var(--parchment-deep)] hover:bg-[var(--ink)] hover:text-white transition-colors cursor-pointer font-bold text-xs"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Search Results Area */}
      {loading ? (
        <div className="space-y-6 py-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <BrutalSkeleton.Card mediaAspect="square" lines={2} />
            <BrutalSkeleton.Card mediaAspect="square" lines={2} />
            <BrutalSkeleton.Card mediaAspect="square" lines={2} />
          </div>
          <div className="space-y-3 pt-4">
            <BrutalSkeleton.TableRow cols={4} />
            <BrutalSkeleton.TableRow cols={4} />
          </div>
        </div>
      ) : query ? (
        <div className="space-y-6">
          {/* Facet Tabs */}
          <div id="search-facet-tabs" className="flex items-center gap-2 border-b-2 border-[var(--ink)] pb-3 overflow-x-auto">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-4 py-2 font-mono font-bold text-xs uppercase tracking-wider transition-all border-2 ${
                activeTab === 'all'
                  ? 'bg-[var(--ink)] text-[var(--parchment)] border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]'
                  : 'bg-white border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--parchment-deep)]'
              }`}
            >
              ALL RESULTS ({totalResults})
            </button>
            <button
              onClick={() => setActiveTab('artists')}
              className={`px-4 py-2 font-mono font-bold text-xs uppercase tracking-wider transition-all border-2 ${
                activeTab === 'artists'
                  ? 'bg-[var(--ink)] text-[var(--parchment)] border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]'
                  : 'bg-white border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--parchment-deep)]'
              }`}
            >
              ARTISTS ({artists.length})
            </button>
            <button
              onClick={() => setActiveTab('albums')}
              className={`px-4 py-2 font-mono font-bold text-xs uppercase tracking-wider transition-all border-2 ${
                activeTab === 'albums'
                  ? 'bg-[var(--ink)] text-[var(--parchment)] border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]'
                  : 'bg-white border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--parchment-deep)]'
              }`}
            >
              ALBUMS ({albums.length})
            </button>
            <button
              onClick={() => setActiveTab('tracks')}
              className={`px-4 py-2 font-mono font-bold text-xs uppercase tracking-wider transition-all border-2 ${
                activeTab === 'tracks'
                  ? 'bg-[var(--ink)] text-[var(--parchment)] border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]'
                  : 'bg-white border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--parchment-deep)]'
              }`}
            >
              TRACKS ({tracks.length})
            </button>
            <button
              onClick={() => setActiveTab('lore')}
              className={`px-4 py-2 font-mono font-bold text-xs uppercase tracking-wider transition-all border-2 ${
                activeTab === 'lore'
                  ? 'bg-[var(--ink)] text-[var(--parchment)] border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]'
                  : 'bg-white border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--parchment-deep)]'
              }`}
            >
              LORE ({lore.length})
            </button>
            <button
              onClick={() => setActiveTab('theories')}
              className={`px-4 py-2 font-mono font-bold text-xs uppercase tracking-wider transition-all border-2 ${
                activeTab === 'theories'
                  ? 'bg-[var(--ink)] text-[var(--parchment)] border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]'
                  : 'bg-white border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--parchment-deep)]'
              }`}
            >
              THEORIES ({theories.length})
            </button>
          </div>

          {/* Results Display */}
          <div className="space-y-10">
            {/* Artists */}
            {(activeTab === 'all' || activeTab === 'artists') && artists.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-2">
                  <h2 className="font-display font-black text-xl uppercase tracking-tight text-[var(--ink)]">
                    ARTIST CANON ({artists.length})
                  </h2>
                  <span className="tag-chip bg-[var(--acid)] text-black font-bold font-mono text-[10px]">
                    ARCHIVAL ARTIST NODES
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {artists.map((art) => (
                    <div
                      key={art.id}
                      className="brutal-card p-5 space-y-4 flex flex-col justify-between bg-white"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-3 border-b-2 border-[var(--ink)] pb-3">
                          {art.image_url ? (
                            <img src={art.image_url} alt={art.name} className="w-12 h-12 border-2 border-[var(--ink)] object-cover shrink-0" />
                          ) : (
                            <div className="w-12 h-12 bg-[var(--parchment-deep)] border-2 border-[var(--ink)] flex items-center justify-center font-display font-black text-lg text-[var(--ink)]">
                              {(art.name || '?')[0]}
                            </div>
                          )}
                          <div className="min-w-0">
                            <span className="tag-chip text-[9px] bg-[var(--parchment-deep)] uppercase font-bold">
                              [ARTIST NODE]
                            </span>
                            <Link to={`/artist/${art.id}`} className="block font-display font-bold text-lg text-[var(--ink)] uppercase truncate hover:underline mt-0.5">
                              {art.name}
                            </Link>
                            <span className="meta-ink text-[10px] block">{art.scene || 'CULTURAL NODE'}</span>
                          </div>
                        </div>
                        {art.tagline && (
                          <p className="font-editorial italic text-sm text-[var(--ink-soft)] line-clamp-2">
                            "{art.tagline}"
                          </p>
                        )}
                      </div>
                      <div className="space-y-2 pt-2">
                        <Link to={`/artist/${art.id}`} className="brutal-btn invert sm w-full text-center block">
                          <span>OPEN ARTIST UNIVERSE</span>
                        </Link>
                        <button
                          onClick={() =>
                            setActiveCitationModal({
                              isOpen: true,
                              entityType: 'artist',
                              entityId: art.id,
                              title: `Primary Evidence for ${art.name}`
                            })
                          }
                          className="brutal-btn sm w-full"
                        >
                          <span>PRIMARY EVIDENCE</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Albums */}
            {(activeTab === 'all' || activeTab === 'albums') && albums.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-2">
                  <h2 className="font-display font-black text-xl uppercase tracking-tight text-[var(--ink)]">
                    ALBUM UNIVERSES ({albums.length})
                  </h2>
                  <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold font-mono text-[10px]">
                    DISCOGRAPHY RECORDS
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {albums.map((alb) => (
                    <Link
                      key={alb.id}
                      to={`/album/${alb.id}`}
                      className="brutal-card p-5 flex gap-4 items-center bg-white group hover:translate-x-[2px] transition-transform"
                    >
                      {alb.cover_art_url ? (
                        <img
                          src={alb.cover_art_url}
                          alt={alb.title}
                          className="w-16 h-16 border-2 border-[var(--ink)] object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-16 bg-[var(--ink)] text-white border-2 border-[var(--ink)] flex items-center justify-center font-display font-bold text-xs uppercase p-1 text-center">
                          {alb.title}
                        </div>
                      )}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="tag-chip text-[9px] bg-[var(--acid)] text-black uppercase font-bold">
                            [ALBUM]
                          </span>
                          <span className="meta-ink text-[10px]">{alb.year || 'CANON'}</span>
                        </div>
                        <h3 className="font-display font-bold text-lg text-[var(--ink)] uppercase truncate group-hover:underline">
                          {alb.title}
                        </h3>
                        <p className="font-editorial italic text-xs text-[var(--ink-soft)] truncate">
                          {alb.artist_name || alb.universe_tagline}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-bold text-[var(--ink)] shrink-0">→</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Tracks */}
            {(activeTab === 'all' || activeTab === 'tracks') && tracks.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-2">
                  <h2 className="font-display font-black text-xl uppercase tracking-tight text-[var(--ink)]">
                    TRACKS & STEMS ({tracks.length})
                  </h2>
                  <span className="tag-chip bg-[var(--chrome)] text-white font-bold font-mono text-[10px]">
                    AUDIO CANON
                  </span>
                </div>
                <div className="brutal-card-static divide-y-2 divide-[var(--ink)] overflow-hidden bg-white">
                  {tracks.map((trk) => {
                    const isThisPlaying = isPlaying && currentTrack?.id === trk.id;
                    return (
                      <div
                        key={trk.id}
                        className="flex items-center justify-between p-4 hover:bg-[var(--parchment)] transition-colors gap-4"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          {trk.cover_art_url ? (
                            <Link to={`/track/${trk.id}`}>
                              <img
                                src={trk.cover_art_url}
                                alt={trk.title}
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
                              <span className="tag-chip text-[9px] bg-[var(--parchment-deep)] uppercase font-bold">
                                [TRACK]
                              </span>
                              <span className="meta-ink text-[10px]">{trk.genre || 'COMPOSITION'}</span>
                            </div>
                            <Link to={`/track/${trk.id}`} className="font-display font-bold text-base text-[var(--ink)] uppercase truncate hover:underline block">
                              {trk.title}
                            </Link>
                            <span className="meta-ink text-xs">{trk.artist_name}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-xs text-[var(--ink-mute)] hidden sm:inline">{trk.duration || '03:45'}</span>
                          {(trk.preview_url || trk.audio_url) && (
                            <button
                              onClick={() => {
                                if (currentTrack?.id === trk.id) {
                                  togglePlay();
                                } else {
                                  playTrack(trk);
                                }
                              }}
                              className="brutal-btn sm acid"
                            >
                              <span>{isThisPlaying ? 'PAUSE' : 'PLAY'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Lore */}
            {(activeTab === 'all' || activeTab === 'lore') && lore.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-2">
                  <h2 className="font-display font-black text-xl uppercase tracking-tight text-[var(--ink)]">
                    LORE DOSSIERS ({lore.length})
                  </h2>
                  <span className="tag-chip bg-[var(--parchment-deep)] text-[var(--ink)] font-bold font-mono text-[10px]">
                    ARCHIVAL DOCUMENTS
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {lore.map((l) => (
                    <Link
                      key={l.id}
                      to={`/lore/${l.id}`}
                      className="brutal-card p-6 space-y-3 block bg-white group hover:translate-x-[2px] transition-transform"
                    >
                      <div className="flex items-center justify-between">
                        <span className="tag-chip bg-[var(--acid)] text-black font-bold text-[9px]">
                          [LORE DOSSIER]
                        </span>
                        <span className="meta-ink text-xs uppercase">{l.depth || 'PRIMARY SOURCE'} READ</span>
                      </div>
                      <h3 className="font-display font-black text-xl text-[var(--ink)] uppercase group-hover:underline">{l.title}</h3>
                      <p className="font-editorial italic text-base text-[var(--ink-soft)] line-clamp-2">{l.excerpt}</p>
                      <div className="pt-2 border-t border-[var(--ink)]/15 flex items-center justify-between text-xs font-mono font-bold">
                        <span className="meta-ink">BY @{(l.author_handle || l.author || 'ARCHIVIST').toUpperCase()}</span>
                        <span className="text-[var(--chrome)]">READ DOSSIER →</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Theories */}
            {(activeTab === 'all' || activeTab === 'theories') && theories.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-2">
                  <h2 className="font-display font-black text-xl uppercase tracking-tight text-[var(--ink)]">
                    THEORIES & CITATIONS ({theories.length})
                  </h2>
                  <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold font-mono text-[10px]">
                    CONTESTED TERRAIN
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {theories.map((th) => (
                    <Link
                      key={th.id}
                      to={`/theory/${th.id}`}
                      className="brutal-card p-6 space-y-3 block bg-white group hover:translate-x-[2px] transition-transform"
                    >
                      <div className="flex items-center justify-between">
                        <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold text-[9px]">
                          [THEORY]
                        </span>
                        <span className="meta-ink text-xs uppercase">{th.stance || 'HYPOTHESIS'}</span>
                      </div>
                      <h3 className="font-display font-black text-xl text-[var(--ink)] uppercase group-hover:underline">{th.title}</h3>
                      <p className="font-editorial italic text-base text-[var(--ink-soft)] line-clamp-2">{th.abstract}</p>
                      <div className="pt-2 border-t border-[var(--ink)]/15 flex items-center justify-between text-xs font-mono font-bold">
                        <span className="meta-ink">BY @{(th.author || 'ARCHIVIST').toUpperCase()}</span>
                        <span className="text-[var(--chrome)]">VIEW DEBATE →</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {totalResults === 0 && (
              <div id="search-empty-state" className="brutal-card-static p-10 text-center space-y-4 bg-white max-w-2xl mx-auto my-8">
                <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold">SEARCH QUERY UNMAPPED</span>
                <h3 className="font-display font-black text-2xl uppercase text-[var(--ink)]">No Cultural Entities Matched "{query}"</h3>
                <p className="font-editorial text-base text-[var(--ink-soft)] max-w-md mx-auto">
                  Our canonical index couldn't locate exact nodes for this query. You can explore the full knowledge graph or run a natural query preset.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => handlePresetClick('MF DOOM')}
                    className="brutal-btn acid font-bold"
                  >
                    <span>TRY MF DOOM PRESET</span>
                  </button>
                  <button
                    onClick={() => navigate('/connections')}
                    className="brutal-btn accent font-bold"
                  >
                    <span>EXPLORE GRAPH MAP →</span>
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      ) : (
        <div id="search-idle-prompt" className="brutal-card-static p-12 text-center font-mono text-xs uppercase tracking-wider text-[var(--ink-mute)] bg-white space-y-3">
          <p className="font-bold text-[var(--ink)] text-sm">[ENTER A QUERY OR SELECT A NATURAL QUERY PRESET ABOVE TO BEGIN SEARCHING]</p>
          <p className="font-editorial italic text-base text-[var(--ink-soft)] lowercase">
            explore artist canons, album universes, sample lineage, lore dossiers, or citation debates.
          </p>
        </div>
      )}

      {/* Citation Modal */}
      <CitationEvidenceModal
        isOpen={activeCitationModal.isOpen}
        entityType={activeCitationModal.entityType}
        entityId={activeCitationModal.entityId}
        title={activeCitationModal.title}
        onClose={() => setActiveCitationModal({ isOpen: false })}
      />
    </div>
  );
};

export default SearchPage;
