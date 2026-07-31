import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Compass, Search, ArrowUpDown, Sparkles, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { api } from '../lib/api';
import { Theory } from '../types';
import { SubmitContributionModal } from '../components/SubmitContributionModal';
import { NoContent } from '../components/NoContent';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';

export const TheoriesIndex: React.FC = () => {
  const [theories, setTheories] = useState<Theory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [stanceFilter, setStanceFilter] = useState('');
  const [sortBy, setSortBy] = useState<'net_support' | 'newest' | 'challengers'>('net_support');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchTheories = () => {
    setLoading(true);
    api
      .getTheories()
      .then(setTheories)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTheories();
  }, []);

  const filteredTheories = useMemo(() => {
    let list = [...theories];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.abstract.toLowerCase().includes(q) ||
          t.author.toLowerCase().includes(q)
      );
    }

    if (stanceFilter) {
      list = list.filter((t) => t.stance?.toLowerCase() === stanceFilter.toLowerCase());
    }

    if (sortBy === 'newest') {
      list.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
    } else if (sortBy === 'challengers') {
      list.sort((a, b) => (b.challengers || 0) - (a.challengers || 0));
    } else {
      // Net support
      list.sort((a, b) => (b.supporters || 0) - (b.challengers || 0) - ((a.supporters || 0) - (a.challengers || 0)));
    }

    return list;
  }, [theories, searchQuery, stanceFilter, sortBy]);

  return (
    <div className="max-w-[1480px] mx-auto px-4 md:px-6 py-8 md:py-12">
      <div className="meta-ink mb-3">section 05 · contested terrain</div>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-black text-4xl sm:text-6xl lg:text-7xl tracking-tighter">
            Theories.
          </h1>
          <p className="font-editorial italic text-lg sm:text-xl md:text-2xl mt-3 max-w-2xl text-[var(--ink-soft)] leading-relaxed">
            arguments worth having, with citations. co-sign, push back, or open your own.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="brutal-btn acid self-start sm:self-auto shrink-0 min-h-[44px] font-bold flex items-center gap-2"
        >
          <Plus size={16} />
          <span>Propose Theory Hypothesis</span>
        </button>
      </div>

      {/* Controls Bar */}
      <div className="mt-8 space-y-4 border-b-2 border-black pb-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
            <input
              type="text"
              placeholder="Search theory titles, album references, or archivist handles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border-2 border-black bg-white font-mono text-xs focus:outline-none focus:ring-1 focus:ring-black"
            />
          </div>

          {/* Sort By */}
          <div className="flex items-center gap-2 font-mono text-xs">
            <ArrowUpDown size={14} className="text-neutral-600" />
            <span className="font-bold uppercase text-neutral-600">Sort By:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="p-1.5 border-2 border-black bg-white font-bold cursor-pointer"
            >
              <option value="net_support">Highest Consensus Support</option>
              <option value="challengers">Most Contested / Debated</option>
              <option value="newest">Recently Published</option>
            </select>
          </div>
        </div>

        {/* Stance Filter Chips */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="meta-ink mr-2">filter stance:</span>
          {[
            { id: '', label: 'all stances' },
            { id: 'close reading', label: 'close reading' },
            { id: 'deep read', label: 'deep read' },
            { id: 'perspective', label: 'perspective' },
            { id: 'counter-lore', label: 'counter-lore' }
          ].map((f) => {
            const isSelected = stanceFilter === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setStanceFilter(f.id)}
                className={`px-3 py-1.5 border-2 border-black uppercase font-bold transition-colors ${
                  isSelected ? 'bg-black text-white' : 'bg-white text-black hover:bg-neutral-100'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 md:mt-10">
          {[1, 2, 3, 4].map((i) => (
            <BrutalSkeleton.Card key={i} mediaAspect="none" lines={3} />
          ))}
        </div>
      ) : filteredTheories.length === 0 ? (
        <NoContent
          title="NO HYPOTHESES MATCHED"
          description={
            searchQuery
              ? `No theory hypothesis matched query "${searchQuery}".`
              : 'There are currently no active theories matching your stance filter.'
          }
          tag="THEORY_VOID"
          actionLabel="Post New Theory"
          onAction={() => setIsModalOpen(true)}
          icon={Compass}
          accentStyle="acid"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 md:mt-10">
          {filteredTheories.map((theory) => {
            const totalScore = (theory.supporters || 0) + (theory.challengers || 0);
            const ratio = totalScore > 0 ? Math.round(((theory.supporters || 0) / totalScore) * 100) : 50;

            return (
              <Link
                key={theory.id}
                to={`/theory/${theory.id}`}
                className="brutal-card p-6 md:p-7 block flex flex-col justify-between group bg-[#fffdf6]"
                data-testid={`theory-index-${theory.id}`}
              >
                <div>
                  <div className="meta-ink mb-2 flex items-center justify-between text-xs">
                    <span className="font-bold uppercase tracking-wider">{theory.stance || 'close reading'} · by @{theory.author_handle || theory.author}</span>
                    {ratio >= 75 ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold bg-[#e2f952] text-black px-2 py-0.5 border border-black">
                        <CheckCircle2 size={11} /> High Consensus ({ratio}%)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold bg-[#ff1493] text-white px-2 py-0.5 border border-black">
                        <AlertTriangle size={11} /> Contested ({100 - ratio}%)
                      </span>
                    )}
                  </div>
                  <h3 className="font-display font-bold text-xl sm:text-2xl group-hover:underline leading-snug">
                    {theory.title}
                  </h3>
                  <p className="font-editorial italic text-base sm:text-lg mt-3 text-[var(--ink-soft)] line-clamp-3 leading-relaxed">
                    {theory.abstract}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 mt-6 pt-4 border-t border-[var(--ink)]/20 font-mono text-xs">
                  <span className="tag-chip font-bold" style={{ background: 'var(--acid)' }}>
                    {theory.supporters || 0} co-signs
                  </span>
                  <span className="tag-chip font-bold" style={{ background: '#FFD479' }}>
                    {theory.challengers || 0} push backs
                  </span>
                  <span className="tag-chip font-bold">
                    {theory.replies || 0} replies
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <SubmitContributionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchTheories}
      />
    </div>
  );
};

export default TheoriesIndex;
