import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { api } from '../lib/api';
import { Marquee } from '../components/Marquee';
import { LoreEntry, Theory, Curator, Album } from '../types';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';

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
  const [portal, setPortal] = useState<PortalData | null>(null);

  useEffect(() => {
    api.getPersonalizedFeed()
      .then((res) => setPortal(res))
      .catch(() => {
        api.getPortal().then(setPortal).catch(console.error);
      });
  }, []);

  if (!portal) {
    return (
      <div className="max-w-[1480px] mx-auto px-6 py-12 space-y-12">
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
    <div>
      {/* Hero Section */}
      <section className="relative max-w-[1480px] mx-auto px-6 pt-12 md:pt-16 pb-10">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8">
            <div className="meta-ink mb-4 md:mb-5" data-testid="hero-tagline">
              VOL. I / NO. 001 · THE SLOW INTERNET FOR MUSIC
            </div>
            <h1 className="font-display font-black tracking-tighter leading-[0.88] text-[clamp(3.2rem,8.4vw,8.4rem)]">
              music<br />
              <span className="italic font-editorial font-normal text-[var(--hyperpop)]">culture</span><br />
              IS a Place.
            </h1>
            <p className="font-editorial text-2xl md:text-3xl italic mt-6 md:mt-8 max-w-xl leading-snug text-[var(--ink-soft)]">
              not a stream to consume. a world to <span className="bg-[var(--acid)] px-1.5 py-0.5 font-semibold text-[var(--ink)] font-mono">inhabit</span>. build the lore. argue the theories. follow the samples home.
            </p>
            <div className="flex flex-wrap gap-3 mt-8">
              <Link to="/explore" className="brutal-btn invert" data-testid="hero-cta-explore">
                <span>ENTER THE ARCHIVE</span>
              </Link>
              <Link to="/connections" className="brutal-btn acid" data-testid="hero-cta-connections">
                <span>OPEN THE MAP</span>
              </Link>
            </div>
          </div>

          {/* Manifesto & Quick Stats Card */}
          <aside className="lg:col-span-4">
            <div className="brutal-card-static p-6 relative overflow-hidden grain" data-testid="manifesto-card">
              <div className="meta-ink mb-3">MANIFESTO · 001</div>
              <p className="font-editorial text-xl leading-snug">
                we believe the most interesting place in music is <em>between</em> the songs. the producer credits. the sample chain. the line you didn't notice until your fourteenth listen. the friend who put you on.
              </p>
              <p className="font-editorial text-xl leading-snug mt-4">
                we are building a home for that <em>between</em>.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="brutal-card-static p-4 bg-white">
                <div className="meta-ink">SCENES</div>
                <div className="font-display font-black text-3xl mt-1">{data.scenes_count || 9}</div>
              </div>
              <div className="brutal-card-static p-4 bg-white">
                <div className="meta-ink">LORE</div>
                <div className="font-display font-black text-3xl mt-1">{data.lore_count || 277}+</div>
              </div>
              <div className="brutal-card-static p-4 bg-white">
                <div className="meta-ink">CURATORS</div>
                <div className="font-display font-black text-3xl mt-1">{data.contributors?.length || 4}+</div>
              </div>
              <div className="brutal-card-static p-4 bg-white">
                <div className="meta-ink">THEORIES</div>
                <div className="font-display font-black text-3xl mt-1">{data.theories?.length || 12}+</div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Marquee Ticker */}
      <Marquee
        items={[
          'IN RAINBOWS IS THE ONLY STAYING RECORD',
          'CLICK HERE FOR THE RABBIT HOLE',
          'YOUR TASTE DESERVES A FOOTNOTE',
          'BLOND / BLONDE — SAME RECORD, TWO SELVES',
          'THE MASK IS NOT A COSTUME',
          'THE POEM, LINE BY LINE'
        ]}
      />

      {/* Today's Lore & Rabbit Holes */}
      <section className="max-w-[1480px] mx-auto px-4 md:px-6 mt-16 md:mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 md:mb-8">
          <div>
            <div className="meta-ink mb-2">TODAY'S RABBIT HOLES</div>
            <h2 className="font-display font-black text-3xl sm:text-4xl md:text-5xl tracking-tighter">
              FIVE QUESTIONS WORTH LOSING THE AFTERNOON TO.
            </h2>
          </div>
          <Link to="/lore" className="brutal-btn invert self-start sm:self-auto text-xs" data-testid="see-all-lore">
            <span>all lore archive</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {(data.rabbit_holes || []).map((l, idx) => (
            <Link
              key={l.id}
              to={`/lore/${l.id}`}
              className="brutal-card p-6 flex flex-col justify-between group"
              data-testid={`rabbit-hole-${l.id}`}
            >
              <div>
                <div className="meta-ink mb-3">ENTRY · {String(idx + 1).padStart(3, '0')}</div>
                <h3 className="font-display font-bold text-xl tracking-tight leading-snug group-hover:underline uppercase">
                  {l.title}
                </h3>
                <p className="font-editorial italic text-lg mt-3 line-clamp-3 text-[var(--ink-soft)] leading-relaxed">
                  {l.excerpt}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[var(--ink)]/15 flex items-center justify-between">
                <span className="meta-ink text-xs uppercase">BY {l.author}</span>
                <span className="tag-chip">
                  {l.depth} · {l.votes}↑
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Album Universe */}
      {data.featured_album && (
        <section className="max-w-[1480px] mx-auto px-4 md:px-6 mt-16 md:mt-20">
          <div className="meta-ink mb-2">UNIVERSE OF THE WEEK</div>
          <Link
            to={`/album/${data.featured_album.id}`}
            className="brutal-card p-6 md:p-10 lg:p-12 block dark-universe grain relative overflow-hidden"
            data-testid="featured-album"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
              <div className="lg:col-span-7">
                <div className="meta uppercase">
                  {data.featured_album.year} · album as universe
                </div>
                <h2 className="font-display font-black text-4xl sm:text-6xl lg:text-7xl tracking-tighter mt-3 uppercase">
                  {data.featured_album.title}
                </h2>
                <p className="font-editorial italic text-xl sm:text-2xl lg:text-3xl mt-4 leading-snug">
                  {data.featured_album.universe_tagline}
                </p>
                <div className="flex flex-wrap gap-2 mt-6">
                  {(data.featured_album.motifs || []).map((motif, i) => (
                    <span key={i} className="tag-chip uppercase">
                      {motif}
                    </span>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 flex justify-center lg:justify-end">
                <div
                  className="aspect-square w-full max-w-sm relative brutal-border shadow-2xl overflow-hidden bg-black"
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
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <>
                      <div className="absolute inset-0 grain"></div>
                      <div className="absolute inset-6 border-2 border-[var(--ink)] flex flex-col justify-between p-6">
                        <span className="meta-ink font-bold mix-blend-multiply">side a / side b</span>
                        <span className="font-display font-black text-3xl sm:text-4xl tracking-tighter text-[var(--ink)] mix-blend-multiply lowercase">
                          {data.featured_album.title.toLowerCase()}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </Link>
        </section>
      )}

      {/* Contested Terrain / Theories */}
      <section className="max-w-[1480px] mx-auto px-4 md:px-6 mt-16 md:mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 md:mb-8">
          <div>
            <div className="meta-ink mb-2">CONTESTED TERRAIN</div>
            <h2 className="font-display font-black text-3xl sm:text-4xl md:text-5xl tracking-tighter">
              THEORIES WITH CITATIONS.
            </h2>
          </div>
          <Link to="/theories" className="brutal-btn invert self-start sm:self-auto text-xs shrink-0">
            <span>all theories</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {(data.theories || []).map((t) => (
            <Link
              key={t.id}
              to={`/theory/${t.id}`}
              className="brutal-card p-6 flex flex-col justify-between hover:translate-x-[2px] transition-transform"
              data-testid={`theory-${t.id}`}
            >
              <div>
                <div className="meta-ink mb-3 flex items-center gap-2 uppercase">
                  <span>{t.stance}</span>
                </div>
                <h3 className="font-display font-bold text-xl tracking-tight leading-snug uppercase">
                  {t.title}
                </h3>
                <p className="font-editorial italic text-base mt-3 line-clamp-3 text-[var(--ink-soft)] leading-relaxed">
                  {t.abstract}
                </p>
              </div>
              <div className="flex gap-2 mt-6 pt-4 border-t border-[var(--ink)]/15">
                <span className="tag-chip" style={{ background: 'var(--acid)' }}>
                  {t.supporters} CO-SIGN
                </span>
                <span className="tag-chip" style={{ background: 'var(--parchment-deep)' }}>
                  {t.challengers} PUSH BACK
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Keepers / Curators */}
      <section className="max-w-[1480px] mx-auto px-4 md:px-6 mt-16 md:mt-20 mb-12">
        <div className="meta-ink mb-2">THE KEEPERS</div>
        <h2 className="font-display font-black text-3xl sm:text-4xl md:text-5xl tracking-tighter mb-6 md:mb-8">
          CURATORS WORTH FOLLOWING DOWN A HOLE.
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {(data.contributors || []).map((c) => (
            <Link
              key={c.handle}
              to={`/c/${c.handle}`}
              className="brutal-card p-5 block group"
              data-testid={`contributor-${c.handle}`}
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 border-2 border-[var(--ink)] bg-[var(--hyperpop)] text-white flex items-center justify-center font-display font-black text-xl shrink-0">
                  {(c.name || c.handle || '?')[0]?.toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="font-display font-bold text-base truncate">@{(c.handle || '').toUpperCase()}</div>
                  <div className="meta-ink text-[10px]">DEPTH {c.depth_score}</div>
                </div>
              </div>
              <p className="font-editorial italic mt-3 text-base line-clamp-2 text-[var(--ink-soft)] leading-snug">
                {c.bio}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Home;

