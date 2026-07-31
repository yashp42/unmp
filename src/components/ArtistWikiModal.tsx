import React, { useEffect, useState } from 'react';
import { Loader2, X, Sparkles, BookOpen, Music, Disc, Shield, ExternalLink } from 'lucide-react';
import { api } from '../lib/api';
import { Artist, Album, Track } from '../types';
import { Link } from 'react-router-dom';

interface ArtistWikiModalProps {
  artist: Artist | null;
  onClose: () => void;
}

export const ArtistWikiModal: React.FC<ArtistWikiModalProps> = ({ artist, onClose }) => {
  const [loading, setLoading] = useState(true);
  const [wikiData, setWikiData] = useState<any>(null);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [generatingAi, setGeneratingAi] = useState(false);

  useEffect(() => {
    if (!artist) return;
    setLoading(true);
    setAiAnalysis(null);

    api.getArtistWiki(artist.id || artist.name)
      .then((data) => {
        setWikiData(data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [artist]);

  if (!artist) return null;

  const handleGenerateAiWiki = async () => {
    setGeneratingAi(true);
    try {
      const res = await api.generateArtistWiki(artist.name);
      setAiAnalysis(res);
    } catch (err) {
      console.error(err);
    } finally {
      setGeneratingAi(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[var(--ink)]/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-[var(--parchment)] border-4 border-[var(--ink)] brutal-shadow-lg flex flex-col overflow-hidden">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between p-4 bg-[var(--ink)] text-[var(--parchment)] border-b-2 border-[var(--ink)]">
          <div className="flex items-center gap-2">
            <span className="meta-ink text-[var(--acid)] font-mono text-xs uppercase tracking-widest">
              Artist Archive · Wiki Analysis
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-[var(--acid)] hover:text-[var(--ink)] transition-colors"
            title="Close Wiki"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Scroll Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          
          {/* Main Artist Hero */}
          <div className="grid md:grid-cols-3 gap-6 items-start">
            <div className="md:col-span-1 border-2 border-[var(--ink)] bg-white overflow-hidden brutal-shadow">
              <img
                src={artist.image_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80'}
                alt={artist.name}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).onerror = null;
                  (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80';
                }}
                className="w-full aspect-square object-cover transition-all duration-500"
              />
              <div className="p-3 bg-[var(--parchment-deep)] border-t border-[var(--ink)]">
                <div className="meta-ink text-xs">{artist.scene}</div>
                <div className="meta-ink text-xs font-mono">{artist.era}</div>
              </div>
            </div>

            <div className="md:col-span-2 space-y-4">
              <div>
                <h2 className="font-display font-black text-4xl sm:text-5xl tracking-tighter">
                  {artist.name}
                </h2>
                {artist.aliases && artist.aliases.length > 0 && (
                  <p className="meta-ink text-xs mt-1">
                    aka: {artist.aliases.join(' · ')}
                  </p>
                )}
              </div>

              <p className="font-editorial italic text-xl text-[var(--ink)] leading-relaxed">
                "{wikiData?.tagline || artist.tagline}"
              </p>

              <p className="text-sm text-[var(--ink-soft)] leading-relaxed whitespace-pre-line">
                {wikiData?.bio || artist.bio}
              </p>
            </div>
          </div>

          {/* Archival Discography & Content */}
          {loading ? (
            <div className="py-12 text-center meta-ink flex items-center justify-center gap-2">
              <Loader2 size={16} className="animate-spin" />
              <span>Loading archival discography…</span>
            </div>
          ) : wikiData && (
            <div className="space-y-6">
              {/* Detailed Archival Wiki Markdown */}
              {wikiData.wiki_markdown && (
                <div className="p-5 border-2 border-[var(--ink)] bg-white space-y-3">
                  <div className="meta-ink text-xs text-[var(--hyperpop)] font-mono uppercase tracking-wider flex items-center gap-1.5">
                    <BookOpen size={14} />
                    <span>Archival Forensic Analysis & Biography</span>
                  </div>
                  <div className="prose prose-sm max-w-none space-y-3 text-[var(--ink)] font-editorial text-base leading-relaxed">
                    {wikiData.wiki_markdown.split('\n\n').map((block: string, idx: number) => {
                      if (block.startsWith('## ')) {
                        return (
                          <h3 key={idx} className="font-display font-black text-xl uppercase tracking-tight text-[var(--ink)] pt-2 border-b border-[var(--ink)]/20 pb-1">
                            {block.replace('## ', '')}
                          </h3>
                        );
                      }
                      return (
                        <p key={idx} className="text-sm font-sans text-[var(--ink-soft)] leading-relaxed">
                          {block}
                        </p>
                      );
                    })}
                  </div>
                </div>
              )}
              {/* Discography Albums */}
              {wikiData.albums && wikiData.albums.length > 0 && (
                <div>
                  <h3 className="font-display font-bold text-xl uppercase tracking-tight mb-3">
                    Albums in Unmapped Archive ({wikiData.albums.length})
                  </h3>
                  <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {wikiData.albums.map((alb: Album) => (
                      <Link
                        key={alb.id}
                        to={`/album/${alb.id}`}
                        onClick={onClose}
                        className="border border-[var(--ink)] p-3 bg-white hover:bg-[var(--parchment-deep)] transition-colors flex items-center gap-3"
                      >
                        <img
                          src={alb.cover_art_url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80'}
                          alt={alb.title}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            (e.target as HTMLImageElement).onerror = null;
                            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80';
                          }}
                          className="w-12 h-12 object-cover border border-[var(--ink)]"
                        />
                        <div className="min-w-0 flex-1">
                          <span className="font-display font-bold text-sm block truncate">{alb.title}</span>
                          <span className="meta-ink text-xs">{alb.year}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Archived Tracks */}
              {wikiData.tracks && wikiData.tracks.length > 0 && (
                <div>
                  <h3 className="font-display font-bold text-xl uppercase tracking-tight mb-3">
                    Archived Tracks ({wikiData.tracks.length})
                  </h3>
                  <div className="divide-y divide-[var(--ink)]/20 border border-[var(--ink)] bg-white">
                    {wikiData.tracks.map((trk: Track) => (
                      <Link
                        key={trk.id}
                        to={`/track/${trk.id}`}
                        onClick={onClose}
                        className="p-3 flex items-center justify-between hover:bg-[var(--acid)]/20 transition-colors text-sm"
                      >
                        <span className="font-display font-bold">{trk.title}</span>
                        <span className="meta-ink text-xs">{trk.duration}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-[var(--parchment-deep)] border-t-2 border-[var(--ink)] flex justify-between items-center text-xs">
          <span className="meta-ink">Unmapped Artist Wiki Archive</span>
          <button
            onClick={onClose}
            className="brutal-btn !py-1.5 !px-4 text-xs font-bold"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
