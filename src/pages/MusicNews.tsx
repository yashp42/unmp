import React, { useEffect, useState } from 'react';
import { Heart, ExternalLink, Loader2, Plus, Search, X, SearchX } from 'lucide-react';
import { api } from '../lib/api';
import { MusicNews } from '../types';
import { useAuth } from '../lib/auth';
import { CommentSection } from '../components/CommentSection';
import { NoContent } from '../components/NoContent';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';

function decodeHTMLEntities(text: string): string {
  if (!text) return '';
  return text
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(parseInt(code, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lsquo;/g, '‘')
    .replace(/&rsquo;/g, '’')
    .replace(/&ldquo;/g, '“')
    .replace(/&rdquo;/g, '”')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—');
}

export const MusicNewsPage: React.FC = () => {
  const [news, setNews] = useState<MusicNews[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeModal, setActiveModal] = useState<MusicNews | null>(null);
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);

  // Submit Dispatch Form
  const [newTitle, setNewTitle] = useState('');
  const [newArtist, setNewArtist] = useState('');
  const [newCategory, setNewCategory] = useState<MusicNews['category']>('Chart & Culture');
  const [newSummary, setNewSummary] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newSource, setNewSource] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { user } = useAuth();

  const loadNews = async () => {
    setLoading(true);
    try {
      await api.autoFetchNews();
      const data = await api.getNews();
      setNews(data || []);
    } catch (err) {
      console.error(err);
      try {
        const fallback = await api.getNews();
        setNews(fallback || []);
      } catch (e) {
        console.error(e);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNews();
  }, []);

  const handleLike = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const updated = await api.likeNews(id);
      setNews((prev) => prev.map((n) => (n.id === id ? updated : n)));
      if (activeModal?.id === id) setActiveModal(updated);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmitDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    setSubmitting(true);
    try {
      const created = await api.createNews({
        title: newTitle.trim(),
        artist_name: newArtist.trim(),
        category: newCategory,
        summary: newSummary.trim() || newContent.slice(0, 150) + '...',
        content: newContent.trim(),
        source: newSource.trim() || `Curator Dispatch (@${user?.handle || 'curator'})`
      });
      setNews((prev) => [created, ...prev]);
      setIsSubmitOpen(false);
      setNewTitle('');
      setNewArtist('');
      setNewSummary('');
      setNewContent('');
      setNewSource('');
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const categories = ['All', 'Album Drop', 'Interview', 'Tour & Live', 'Chart & Culture', 'Industry'];

  const filteredNews = news
    .filter((item) => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        (item.artist_name || '').toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q);

      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      const timeA = new Date(a.published_at).getTime() || 0;
      const timeB = new Date(b.published_at).getTime() || 0;
      return timeB - timeA;
    });

  return (
    <div className="max-w-[1480px] mx-auto px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
        <div className="meta-ink">section 06 · real-time music news radar</div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsSubmitOpen(true)}
            className="brutal-btn text-xs flex items-center gap-1.5"
            data-testid="submit-dispatch-btn"
          >
            <Plus size={14} />
            <span>Submit Dispatch</span>
          </button>
        </div>
      </div>

      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display font-black text-5xl md:text-7xl tracking-tighter">
            News Radar.
          </h1>
          <p className="font-editorial italic text-xl md:text-2xl mt-3 max-w-2xl text-[var(--ink-soft)]">
            latest album announcements, live tour dispatches, acoustic leaks, and culture updates.
          </p>
        </div>

        {/* Search Bar */}
        <div className="w-full md:w-80">
          <div className="relative flex items-center">
            <Search size={16} className="absolute left-3 text-[var(--ink-soft)] pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter headlines or artists…"
              className="brutal-input !pl-9 !py-2 text-xs font-mono w-full"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 meta hover:text-[var(--ink)]"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Categories */}
      <div className="mt-8 flex flex-wrap gap-2 border-b-2 border-[var(--ink)] pb-3">
        {categories.map((cat) => {
          const count = cat === 'All' ? news.length : news.filter((n) => n.category === cat).length;
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 font-mono text-xs uppercase tracking-widest border-2 border-[var(--ink)] transition-colors ${
                selectedCategory === cat
                  ? 'bg-[var(--ink)] text-[var(--parchment)]'
                  : 'bg-white hover:bg-[var(--parchment-deep)]'
              }`}
              data-testid={`news-cat-${cat.toLowerCase().replace(/\s+/g, '-')}`}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <BrutalSkeleton.Card key={i} mediaAspect="video" lines={2} />
          ))}
        </div>
      ) : filteredNews.length === 0 ? (
        <NoContent
          title="NO NEWS DISPATCHES FOUND"
          description={searchQuery ? `No cultural dispatches match your search query "${searchQuery}". Try clearing search filters or selected category.` : "No cultural news dispatches found for this category."}
          tag="DISPATCH_VOID"
          actionLabel="Clear Filters"
          onAction={() => { setSearchQuery(''); setSelectedCategory('All'); }}
          icon={SearchX}
          accentStyle="hyperpop"
        />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
          {filteredNews.map((article) => {
            const isHighEngagement = (article.engagement_score || 0) > 100;
            return (
              <div
                key={article.id}
                onClick={() => setActiveModal(article)}
                className="brutal-card p-6 flex flex-col justify-between cursor-pointer group hover:translate-y-[-2px] transition-transform"
                data-testid={`news-card-${article.id}`}
              >
                <div>
                  {article.image_url && (
                    <div className="aspect-video w-full mb-4 border-2 border-[var(--ink)] overflow-hidden bg-black relative">
                      <img
                        src={article.image_url}
                        alt={article.title}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.target as HTMLImageElement).onerror = null;
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80';
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      {isHighEngagement && (
                        <div className="absolute top-2 right-2 px-2 py-0.5 bg-[var(--acid)] text-[var(--ink)] font-mono font-bold text-[10px] uppercase border border-[var(--ink)]">
                          <span>High Engagement</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[11px] meta-ink mb-2">
                    <span className="font-bold text-[var(--ink)] uppercase">{article.category}</span>
                    <span>{new Date(article.published_at).toLocaleDateString()}</span>
                  </div>

                  <h3 className="font-display font-bold text-xl group-hover:underline leading-tight">
                    {decodeHTMLEntities(article.title)}
                  </h3>

                  <p className="font-editorial italic text-base mt-2 line-clamp-3 text-[var(--ink-soft)]">
                    {decodeHTMLEntities(article.summary)}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[var(--ink)]/20 flex items-center justify-between">
                  <span className="meta-ink text-[11px] truncate max-w-[140px]">{article.source}</span>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => handleLike(article.id, e)}
                      className="brutal-btn invert !py-1 !px-2 text-xs flex items-center gap-1"
                    >
                      <Heart size={12} className="fill-current text-red-500" />
                      <span>{article.likes}</span>
                    </button>

                    {article.source_url && (
                      <a
                        href={article.source_url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="brutal-btn !py-1 !px-2 text-xs"
                      >
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Submit Dispatch Modal */}
      {isSubmitOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[var(--parchment)] brutal-border max-w-xl w-full p-6 md:p-8 relative">
            <button
              onClick={() => setIsSubmitOpen(false)}
              className="absolute top-4 right-4 brutal-btn invert !py-1 !px-3 text-xs"
            >
              <X size={14} />
            </button>

            <div className="meta-ink text-xs mb-1">curator submit · music news radar</div>
            <h2 className="font-display font-black text-2xl md:text-3xl mb-4">Submit News Dispatch</h2>

            <form onSubmit={handleSubmitDispatch} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-bold uppercase mb-1">Headline / Title *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Frank Ocean Teases New Stereo Master in London"
                  className="brutal-input w-full text-xs font-display"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono font-bold uppercase mb-1">Artist Name</label>
                  <input
                    type="text"
                    value={newArtist}
                    onChange={(e) => setNewArtist(e.target.value)}
                    placeholder="e.g. Frank Ocean"
                    className="brutal-input w-full text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-bold uppercase mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="brutal-input w-full text-xs font-mono bg-white"
                  >
                    <option value="Album Drop">Album Drop</option>
                    <option value="Interview">Interview</option>
                    <option value="Tour & Live">Tour & Live</option>
                    <option value="Chart & Culture">Chart & Culture</option>
                    <option value="Industry">Industry</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase mb-1">Executive Summary</label>
                <input
                  type="text"
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder="Short 1-2 sentence overview..."
                  className="brutal-input w-full text-xs font-editorial"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase mb-1">Full Article / Dispatch *</label>
                <textarea
                  required
                  rows={5}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="Write full news dispatch detailing production, release dates, quotes, and culture impact..."
                  className="brutal-input w-full text-xs font-editorial"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase mb-1">Source / Attribution</label>
                <input
                  type="text"
                  value={newSource}
                  onChange={(e) => setNewSource(e.target.value)}
                  placeholder="e.g. Unmapped London Studio Dispatch"
                  className="brutal-input w-full text-xs font-mono"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsSubmitOpen(false)}
                  className="brutal-btn invert text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="brutal-btn acid text-xs flex items-center gap-1.5"
                >
                  {submitting ? <Loader2 size={14} className="animate-spin" /> : null}
                  <span>Publish Dispatch</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Article Full Modal */}
      {activeModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--parchment)] brutal-border max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 relative">
            <button
              onClick={() => setActiveModal(null)}
              className="absolute top-4 right-4 brutal-btn invert !py-1 !px-3 text-xs"
            >
              close ✕
            </button>

            <div className="meta-ink text-xs mb-2">
              {activeModal.category} · {new Date(activeModal.published_at).toLocaleString()}
            </div>

            <h2 className="font-display font-black text-3xl md:text-4xl leading-tight mb-4">
              {decodeHTMLEntities(activeModal.title)}
            </h2>

            {activeModal.image_url && (
              <img
                src={activeModal.image_url}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full aspect-video object-cover border-2 border-[var(--ink)] mb-6"
              />
            )}

            <div className="font-editorial text-lg md:text-xl leading-relaxed space-y-4">
              <p>{decodeHTMLEntities(activeModal.content)}</p>
            </div>

            <div className="mt-8 pt-6 border-t-2 border-[var(--ink)] flex items-center justify-between flex-wrap gap-4">
              <div className="meta-ink text-xs">Source: {activeModal.source}</div>

              <div className="flex items-center gap-3">
                <button
                  onClick={(e) => handleLike(activeModal.id, e)}
                  className="brutal-btn accent text-xs flex items-center gap-1.5"
                >
                  <Heart size={14} className="fill-current" />
                  <span>{activeModal.likes} Co-signs</span>
                </button>

                {activeModal.source_url && (
                  <a
                    href={activeModal.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="brutal-btn invert text-xs flex items-center gap-1.5"
                  >
                    <span>Read Original</span>
                    <ExternalLink size={14} />
                  </a>
                )}
              </div>
            </div>

            {/* Comment Section */}
            <div className="mt-8 pt-6 border-t-2 border-[var(--ink)]">
              <CommentSection targetType="lore" targetId={activeModal.id} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MusicNewsPage;

