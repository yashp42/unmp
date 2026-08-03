import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { Marquee } from '../components/Marquee';
import { LoreEntry, Theory, Curator, Album, Artist } from '../types';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';
import { NoContent } from '../components/NoContent';

interface PortalData {
  mode?: 'etu' | 'ntu';
  user_handle?: string;
  user_badge?: string;
  tagline?: string;
  rabbit_holes: LoreEntry[];
  featured_album?: Album;
  theories: Theory[];
  contributors: Curator[];
  vibes_count?: number;
  scenes_count?: number;
  lore_count?: number;
}

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const [portal, setPortal] = useState<PortalData | null>(null);
  const [featuredArtists, setFeaturedArtists] = useState<Artist[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    Promise.all([
      api.getPersonalizedFeed().catch(() => null),
      api.getPortal().catch(() => null),
      api.getLoreList().catch(() => []),
      api.getTheories().catch(() => []),
      api.getCurators().catch(() => [])
    ]).then(([feedRes, portalRes, loreRes, theoriesRes, curatorsRes]) => {
      const holes: LoreEntry[] = (feedRes?.rabbit_holes && feedRes.rabbit_holes.length > 0)
        ? feedRes.rabbit_holes
        : (feedRes?.trending_lore && feedRes.trending_lore.length > 0)
        ? feedRes.trending_lore
        : (portalRes?.rabbit_holes && portalRes.rabbit_holes.length > 0)
        ? portalRes.rabbit_holes
        : (portalRes?.trending_lore && portalRes.trending_lore.length > 0)
        ? portalRes.trending_lore
        : (Array.isArray(loreRes) ? loreRes : []);

      const ths: Theory[] = (feedRes?.theories && feedRes.theories.length > 0)
        ? feedRes.theories
        : (feedRes?.active_theories && feedRes.active_theories.length > 0)
        ? feedRes.active_theories
        : (portalRes?.theories && portalRes.theories.length > 0)
        ? portalRes.theories
        : (portalRes?.active_theories && portalRes.active_theories.length > 0)
        ? portalRes.active_theories
        : (Array.isArray(theoriesRes) ? theoriesRes : []);

      const contribs: Curator[] = (feedRes?.contributors && feedRes.contributors.length > 0)
        ? feedRes.contributors
        : (portalRes?.contributors && portalRes.contributors.length > 0)
        ? portalRes.contributors
        : (portalRes?.curators && portalRes.curators.length > 0)
        ? portalRes.curators
        : (Array.isArray(curatorsRes) ? curatorsRes : []);

      setPortal({
        rabbit_holes: holes,
        theories: ths,
        contributors: contribs,
        featured_album: feedRes?.featured_album || feedRes?.universe_of_the_week || portalRes?.featured_album || portalRes?.featured_albums?.[0],
        scenes_count: portalRes?.scenes_count || 14,
        lore_count: portalRes?.lore_count || (holes.length ? 277 : 0),
      });
    }).catch(console.error);

    api.getArtists({ limit: 6 })
      .then((res) => {
        if (Array.isArray(res)) {
          setFeaturedArtists(res.slice(0, 6));
        } else if (res?.items) {
          setFeaturedArtists(res.items.slice(0, 6));
        }
      })
      .catch(console.error);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  if (!portal) {
    return (
      <div id="home-loading-skeleton" className="max-w-[1480px] mx-auto px-6 py-12 space-y-12">
        <BrutalSkeleton.Hero hasMedia={true} />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <BrutalSkeleton.Card mediaAspect="video" lines={3} />
          <BrutalSkeleton.Card mediaAspect="video" lines={3} />
          <BrutalSkeleton.Card mediaAspect="video" lines={3} />
        </div>
      </div>
    );
  }

  const data: PortalData = portal;

  return (
    <div id="home-page-container" className="space-y-16 md:space-y-24 pb-16">
      {/* Hero Section */}
      <section id="home-hero" className="relative max-w-[1480px] mx-auto px-6 pt-10 md:pt-16">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="meta-ink" data-testid="hero-tagline">
              VOL. I / NO. 001 · THE SLOW INTERNET FOR MUSIC
            </div>

            <h1 className="font-display font-black tracking-tighter leading-[0.88] text-[clamp(3.2rem,8.4vw,8.4rem)] uppercase">
              music<br />
              <span className="italic font-editorial font-normal text-[var(--hyperpop)] lowercase">culture</span><br />
              IS a Place.
            </h1>

            <p className="font-editorial text-2xl md:text-3xl italic max-w-2xl leading-snug text-[var(--ink-soft)]">
              Not a stream to consume. A world to <span className="bg-[var(--acid)] px-2 py-0.5 font-semibold text-[var(--ink)] font-mono not-italic uppercase">inhabit</span>. Build the lore. Argue the theories. Follow the sample lineage home.
            </p>

            {/* Direct Instant Search */}
            <form id="home-quick-search" onSubmit={handleSearchSubmit} className="max-w-xl pt-2">
              <div className="meta-ink mb-2">ARCHIVAL INDEX SEARCH</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search artist, album, producer, or sample..."
                  className="brutal-input flex-1 font-mono text-sm uppercase px-4 py-3 bg-white"
                />
                <button type="submit" className="brutal-btn invert font-mono font-bold text-xs uppercase px-6">
                  SEARCH
                </button>
              </div>
            </form>

            {/* Quick Action CTAs */}
            <div className="flex flex-wrap gap-3 pt-4">
              <Link to="/explore" className="brutal-btn invert" data-testid="hero-cta-explore">
                <span>ENTER THE ARCHIVE</span>
              </Link>
              <Link to="/connections" className="brutal-btn acid" data-testid="hero-cta-connections">
                <span>OPEN THE GRAPH MAP</span>
              </Link>
              <Link to="/lore" className="brutal-btn accent" data-testid="hero-cta-lore">
                <span>READ LORE DOSSIERS</span>
              </Link>
            </div>
          </div>

          {/* Manifesto & Quick Stats Card */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="brutal-card-static p-6 relative overflow-hidden grain bg-white" data-testid="manifesto-card">
              <div className="meta-ink mb-3">INSTITUTIONAL MANIFESTO · 001</div>
              <p className="font-editorial text-xl leading-snug text-[var(--ink)]">
                We believe the most vital story in music happens <em>between</em> the recordings — in the studio logs, the sample origins, the uncredited arrangements, and the oral histories passed between listeners.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="brutal-card-static p-4 bg-white">
                <div className="meta-ink">CULTURAL SCENES</div>
                <div className="font-display font-black text-3xl mt-1">{data.scenes_count || 14}</div>
              </div>
              <div className="brutal-card-static p-4 bg-white">
                <div className="meta-ink">LORE DOSSIERS</div>
                <div className="font-display font-black text-3xl mt-1">{data.lore_count || 277}+</div>
              </div>
              <div className="brutal-card-static p-4 bg-white">
                <div className="meta-ink">ACTIVE CURATORS</div>
                <div className="font-display font-black text-3xl mt-1">{data.contributors?.length || 8}+</div>
              </div>
              <div className="brutal-card-static p-4 bg-white">
                <div className="meta-ink">CITATIONS & THEORIES</div>
                <div className="font-display font-black text-3xl mt-1">{data.theories?.length || 32}+</div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Marquee Ticker */}
      <Marquee
        items={[
          'IN RAINBOWS IS THE ONLY STAYING RECORD',
          'FOLLOW THE SAMPLE LINEAGE HOME',
          'YOUR TASTE DESERVES A FOOTNOTE',
          'BLOND / BLONDE — SAME RECORD, TWO SELVES',
          'THE MASK IS NOT A COSTUME',
          'PRIMARY SOURCE EVIDENCE ONLY'
        ]}
      />

      {/* Featured Archival Artists */}
      {featuredArtists.length > 0 && (
        <section id="home-featured-artists" className="max-w-[1480px] mx-auto px-4 md:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 md:mb-8 border-b-2 border-[var(--ink)] pb-4">
            <div>
              <div className="meta-ink mb-1">CATALOG HIGHLIGHTS</div>
              <h2 className="font-display font-black text-3xl sm:text-4xl md:text-5xl tracking-tighter uppercase">
                FEATURED ARCHIVE ARTISTS
              </h2>
            </div>
            <Link to="/explore" className="brutal-btn invert self-start sm:self-auto text-xs shrink-0">
              <span>EXPLORE ALL ARTISTS</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredArtists.map((artist) => (
              <Link
                key={artist.id}
                to={`/artist/${artist.id}`}
                className="brutal-card p-6 flex flex-col justify-between bg-white group hover:translate-x-[2px] transition-transform"
                data-testid={`featured-artist-${artist.id}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="tag-chip uppercase bg-[var(--parchment-deep)]">{artist.scene || 'CULTURAL ARCHIVE'}</span>
                    <span className="meta-ink text-[10px]">ID: {artist.id}</span>
                  </div>
                  <h3 className="font-display font-black text-2xl tracking-tight leading-none uppercase group-hover:underline">
                    {artist.name}
                  </h3>
                  <p className="font-editorial italic text-base mt-3 line-clamp-3 text-[var(--ink-soft)] leading-relaxed">
                    {artist.tagline || artist.bio || 'Cataloged record with detailed timeline and lineage mapping.'}
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-[var(--ink)]/20 flex items-center justify-between text-xs font-mono font-bold">
                  <span className="uppercase text-[var(--chrome)]">VIEW UNIVERSE</span>
                  <span className="text-[var(--ink-mute)]">{(artist.era || '')}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Today's Lore & Rabbit Holes */}
      <section id="home-rabbit-holes" className="max-w-[1480px] mx-auto px-4 md:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 md:mb-8 border-b-2 border-[var(--ink)] pb-4">
          <div>
            <div className="meta-ink mb-1">TODAY'S RABBIT HOLES</div>
            <h2 className="font-display font-black text-3xl sm:text-4xl md:text-5xl tracking-tighter uppercase">
              QUESTIONS WORTH LOSING THE AFTERNOON TO
            </h2>
          </div>
          <Link to="/lore" className="brutal-btn invert self-start sm:self-auto text-xs shrink-0" data-testid="see-all-lore">
            <span>ALL LORE DOSSIERS</span>
          </Link>
        </div>

        {data.rabbit_holes && data.rabbit_holes.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.rabbit_holes.map((l, idx) => (
              <Link
                key={l.id}
                to={`/lore/${l.id}`}
                className="brutal-card p-6 flex flex-col justify-between bg-white group hover:translate-x-[2px] transition-transform"
                data-testid={`rabbit-hole-${l.id}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="meta-ink text-xs uppercase">ENTRY · {String(idx + 1).padStart(3, '0')}</span>
                    <span className="tag-chip uppercase">{l.depth || 'DEEP ARCHIVE'}</span>
                  </div>
                  <h3 className="font-display font-black text-xl tracking-tight leading-snug group-hover:underline uppercase">
                    {l.title}
                  </h3>
                  <p className="font-editorial italic text-lg mt-3 line-clamp-3 text-[var(--ink-soft)] leading-relaxed">
                    {l.excerpt}
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-[var(--ink)]/20 flex items-center justify-between">
                  <span className="meta-ink text-xs uppercase font-bold">BY @{(l.author || 'archivist').toUpperCase()}</span>
                  <span className="tag-chip bg-[var(--acid)] text-black font-bold font-mono text-[10px]">
                    {l.votes || 0} CO-SIGNS
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <NoContent
            title="NO LORE DOSSIERS SURFACED"
            description="The archival lore vault is currently being indexed. Submit a lore analysis to contribute to the record."
            tag="LORE_INDEX_EMPTY"
            actionLabel="BROWSE LORE ARCHIVE"
            actionLink="/lore"
            accentStyle="acid"
          />
        )}
      </section>

      {/* Featured Album Universe */}
      {data.featured_album && (
        <section id="home-featured-universe" className="max-w-[1480px] mx-auto px-4 md:px-6">
          <div className="flex items-center justify-between mb-3 border-b-2 border-[var(--ink)] pb-2">
            <div className="flex items-center gap-2">
              <span className="tag-chip bg-[var(--acid)] text-[var(--ink)] font-bold text-xs uppercase shadow-[2px_2px_0_0_var(--ink)]">
                CURATED SPOTLIGHT
              </span>
              <span className="meta-ink font-bold text-xs uppercase tracking-wider">UNIVERSE OF THE WEEK</span>
            </div>
            <span className="meta text-xs text-[var(--ink-mute)] hidden sm:inline-block">ARCHIVAL DOSSIER</span>
          </div>

          <Link
            to={`/album/${data.featured_album.id}`}
            className="brutal-card-dark p-6 sm:p-8 md:p-10 lg:p-12 block relative overflow-hidden group shadow-[8px_8px_0_0_var(--ink)]"
            data-testid="featured-album"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center relative z-10">
              <div className="lg:col-span-7 space-y-4 sm:space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="tag-chip bg-[var(--acid)] text-[var(--ink)] font-bold uppercase">
                    {data.featured_album.genre || data.featured_album.style || 'CULTURAL UNIVERSE'}
                  </span>
                  <span className="meta uppercase text-[var(--acid)] font-bold text-xs tracking-widest">
                    {data.featured_album.year || '2006'} · ALBUM ARCHIVE
                  </span>
                </div>

                <div className="space-y-1">
                  {data.featured_album.artist_name && (
                    <div className="font-mono text-xs text-[var(--acid)] uppercase tracking-widest font-bold">
                      BY {data.featured_album.artist_name.toUpperCase()}
                    </div>
                  )}
                  <h2 className="font-display font-black text-4xl sm:text-6xl lg:text-7xl tracking-tighter text-white uppercase group-hover:text-[var(--acid)] transition-colors leading-none">
                    {data.featured_album.title}
                  </h2>
                </div>

                <p className="font-editorial italic text-xl sm:text-2xl lg:text-3xl text-[var(--parchment)] leading-relaxed border-l-2 border-[var(--acid)] pl-4">
                  {data.featured_album.universe_tagline || 'An expansive body of work mapped across sample histories, studio collaborators, and visual motifs.'}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {(data.featured_album.motifs || ['SAMPLE LINEAGE', 'STUDIO LOGS', 'VISUAL MOTIFS']).map((motif, i) => (
                    <span key={i} className="tag-chip bg-[#222222] text-[var(--parchment)] border-[var(--parchment-deep)] uppercase font-bold text-[10px]">
                      {motif}
                    </span>
                  ))}
                </div>

                <div className="pt-3 flex items-center gap-3">
                  <span className="brutal-btn acid text-xs uppercase font-bold group-hover:translate-x-1 transition-transform">
                    <span>EXPLORE CULTURAL UNIVERSE</span>
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5 flex justify-center lg:justify-end">
                <div
                  className="aspect-square w-full max-w-sm relative border-2 border-[var(--parchment)] shadow-[8px_8px_0_0_var(--acid)] overflow-hidden bg-black"
                  style={{ background: data.featured_album.color || '#111' }}
                >
                  {data.featured_album.cover_art_url ? (
                    <img
                      src={data.featured_album.cover_art_url}
                      alt={`Album cover for ${data.featured_album.title}`}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="absolute inset-0 flex flex-col justify-between p-6 bg-[var(--ink)] border-2 border-white">
                      <span className="meta font-bold text-[var(--acid)]">ARCHIVAL PRESERVATION</span>
                      <span className="font-display font-black text-3xl sm:text-4xl tracking-tighter text-white uppercase">
                        {data.featured_album.title}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Link>
        </section>
      )}

      {/* Contested Terrain / Theories */}
      <section id="home-theories" className="max-w-[1480px] mx-auto px-4 md:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 md:mb-8 border-b-2 border-[var(--ink)] pb-4">
          <div>
            <div className="meta-ink mb-1">CONTESTED TERRAIN</div>
            <h2 className="font-display font-black text-3xl sm:text-4xl md:text-5xl tracking-tighter uppercase">
              THEORIES WITH CITATIONS
            </h2>
          </div>
          <Link to="/theories" className="brutal-btn invert self-start sm:self-auto text-xs shrink-0">
            <span>ALL CITATION DEBATES</span>
          </Link>
        </div>

        {data.theories && data.theories.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.theories.map((t) => (
              <Link
                key={t.id}
                to={`/theory/${t.id}`}
                className="brutal-card p-6 flex flex-col justify-between bg-white hover:translate-x-[2px] transition-transform group"
                data-testid={`theory-${t.id}`}
              >
                <div>
                  <div className="meta-ink mb-3 flex items-center justify-between uppercase">
                    <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold">{t.stance || 'HYPOTHESIS'}</span>
                    <span className="text-[10px]">CITATIONS ATTACHED</span>
                  </div>
                  <h3 className="font-display font-black text-xl tracking-tight leading-snug uppercase group-hover:underline">
                    {t.title}
                  </h3>
                  <p className="font-editorial italic text-base mt-3 line-clamp-3 text-[var(--ink-soft)] leading-relaxed">
                    {t.abstract}
                  </p>
                </div>
                <div className="flex gap-2 mt-6 pt-4 border-t border-[var(--ink)]/20">
                  <span className="tag-chip bg-[var(--acid)] text-black font-mono font-bold text-[10px]">
                    {t.supporters || 0} CO-SIGN
                  </span>
                  <span className="tag-chip bg-[var(--parchment-deep)] text-[var(--ink)] font-mono text-[10px]">
                    {t.challengers || 0} PUSH BACK
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <NoContent
            title="NO CITATION DEBATES OPEN"
            description="No active theory debates are currently flagged. Propose a theory hypothesis with primary citations."
            tag="THEORIES_INDEX_EMPTY"
            actionLabel="EXPLORE THEORIES"
            actionLink="/theories"
            accentStyle="hyperpop"
          />
        )}
      </section>

      {/* Curators & Keepers */}
      <section id="home-curators" className="max-w-[1480px] mx-auto px-4 md:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 md:mb-8 border-b-2 border-[var(--ink)] pb-4">
          <div>
            <div className="meta-ink mb-1">ARCHIVAL NETWORK</div>
            <h2 className="font-display font-black text-3xl sm:text-4xl md:text-5xl tracking-tighter uppercase">
              CURATORS & ARCHIVISTS
            </h2>
          </div>
          <Link to="/contributors" className="brutal-btn invert self-start sm:self-auto text-xs shrink-0">
            <span>EXPLORE ALL CURATORS</span>
          </Link>
        </div>

        {data.contributors && data.contributors.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {data.contributors.map((c) => (
              <Link
                key={c.handle}
                to={`/c/${c.handle}`}
                className="brutal-card p-5 block bg-white group hover:translate-x-[2px] transition-transform"
                data-testid={`contributor-${c.handle}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 border-2 border-[var(--ink)] bg-[var(--hyperpop)] text-white flex items-center justify-center font-display font-black text-xl shrink-0">
                    {(c.name || c.handle || '?')[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-base truncate group-hover:underline">
                      @{(c.handle || '').toUpperCase()}
                    </div>
                    <div className="meta-ink text-[10px]">DEPTH SCORE: {c.depth_score || 100}</div>
                  </div>
                </div>
                <p className="font-editorial italic mt-3 text-base line-clamp-2 text-[var(--ink-soft)] leading-snug">
                  {c.bio || 'Active archivist documenting sample trees and studio evidence.'}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <NoContent
            title="NO CURATORS LISTED"
            description="The archival network curator list is expanding. Register to claim an archivist profile."
            tag="CURATORS_INDEX_EMPTY"
            actionLabel="VIEW ALL CURATORS"
            actionLink="/contributors"
            accentStyle="dark"
          />
        )}
      </section>

      {/* Next Steps / Institutional Callout */}
      <section id="home-next-steps" className="max-w-[1480px] mx-auto px-4 md:px-6">
        <div className="brutal-card p-6 sm:p-10 bg-[var(--acid)] text-[var(--ink)] space-y-5 border-2 border-[var(--ink)] shadow-[8px_8px_0_0_var(--ink)] relative overflow-hidden">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
            <div className="space-y-2 max-w-3xl">
              <span className="tag-chip bg-[var(--ink)] text-[#e2f952] font-bold text-xs uppercase shadow-[2px_2px_0_0_var(--ink)]">
                STEP 05 · NEXT ARCHIVAL STEPS
              </span>
              <h2 className="font-display font-black text-3xl sm:text-5xl uppercase tracking-tighter text-[var(--ink)] leading-tight">
                CONTRIBUTE TO THE GLOBAL MUSICOLOGY ARCHIVE
              </h2>
              <p className="font-editorial italic text-lg sm:text-2xl text-[var(--ink-soft)] leading-relaxed">
                Have primary evidence of an unlisted sample chop, studio tape log, or alternative era theory? Publish your findings or trace the interactive connection graph.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <Link to="/lore" className="brutal-btn invert text-xs font-mono font-bold uppercase">
                <span>SUBMIT LORE ANALYSIS</span>
              </Link>
              <Link to="/theories" className="brutal-btn accent text-xs font-mono font-bold uppercase">
                <span>PROPOSE THEORY</span>
              </Link>
              <Link to="/connections" className="brutal-btn text-xs font-mono font-bold uppercase">
                <span>OPEN GRAPH MAP</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;


