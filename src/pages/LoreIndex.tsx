import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, PlusCircle, SearchX, Search, Flame, ShieldCheck, FileText, ArrowUpDown } from 'lucide-react';
import { api } from '../lib/api';
import { LoreEntry } from '../types';
import { SubmitContributionModal } from '../components/SubmitContributionModal';
import { NoContent } from '../components/NoContent';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';

const DRAFT_STORAGE_KEY = 'editorial_cms_contribution_draft_v1';

export const LoreIndex: React.FC = () => {
  const [loreList, setLoreList] = useState<LoreEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [depthFilter, setDepthFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'votes' | 'newest' | 'consensus'>('consensus');
  const [isContribOpen, setIsContribOpen] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);

  const fetchLore = () => {
    setLoading(true);
    api
      .getLoreList(depthFilter ? { depth: depthFilter } : undefined)
      .then(setLoreList)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchLore();
  }, [depthFilter]);

  useEffect(() => {
    try {
      const draft = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (draft) {
        const parsed = JSON.parse(draft);
        if (parsed.title || parsed.body) {
          setHasDraft(true);
        }
      }
    } catch (e) {
      setHasDraft(false);
    }
  }, []);

  const filteredAndSortedList = useMemo(() => {
    let list = [...loreList];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.excerpt.toLowerCase().includes(q) ||
          e.author.toLowerCase().includes(q)
      );
    }

    if (sortBy === 'newest') {
      list.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
    } else if (sortBy === 'votes') {
      list.sort((a, b) => (b.votes || 0) - (a.votes || 0));
    } else if (sortBy === 'consensus') {
      list.sort((a, b) => {
        const aVerified = (a.consensus_stats?.verified || 0) + (a.consensus_stats?.mind_blown || 0);
        const bVerified = (b.consensus_stats?.verified || 0) + (b.consensus_stats?.mind_blown || 0);
        return bVerified - aVerified;
      });
    }

    return list;
  }, [loreList, searchQuery, sortBy]);

  return (
    <div className="max-w-[1480px] mx-auto px-4 md:px-6 py-8 md:py-12">
      {/* Draft Recovery Banner */}
      {hasDraft && (
        <div className="mb-6 p-3 bg-[#e2f952] border-2 border-black brutal-shadow flex items-center justify-between font-mono text-xs">
          <div className="flex items-center gap-2 font-bold text-black">
            <FileText size={16} />
            <span>Unpublished archival contribution draft saved in local browser storage.</span>
          </div>
          <button
            onClick={() => setIsContribOpen(true)}
            className="px-3 py-1 bg-black text-white hover:bg-[#ff1493] font-bold flex items-center gap-1 transition-colors"
          >
            <span>Resume Writing</span>
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-3">
        <div>
          <div className="meta-ink mb-2">section 04 · the deep archive</div>
          <h1 className="font-display font-black text-4xl sm:text-6xl lg:text-7xl tracking-tighter">
            Lore.
          </h1>
        </div>
        <button
          onClick={() => setIsContribOpen(true)}
          className="brutal-btn acid text-xs font-bold flex items-center gap-2 shrink-0"
        >
          <PlusCircle size={16} />
          <span>Submit Lore Analysis</span>
        </button>
      </div>
      <p className="font-editorial italic text-lg sm:text-xl md:text-2xl mt-1 max-w-2xl text-[var(--ink-soft)] leading-relaxed">
        the long footnotes. the second listen. the hidden context. read carefully.
      </p>

      {/* Controls Bar: Search, Filters, Sorting */}
      <div className="mt-8 space-y-4 border-b-2 border-[#111111] pb-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
            <input
              type="text"
              placeholder="Search sample breakdowns, album motifs, archivist handles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border-2 border-black bg-white font-mono text-xs focus:outline-none focus:ring-1 focus:ring-black"
            />
          </div>

          {/* Sorting */}
          <div className="flex items-center gap-2 font-mono text-xs">
            <ArrowUpDown size={14} className="text-neutral-600" />
            <span className="font-bold uppercase text-neutral-600">Sort By:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="p-1.5 border-2 border-black bg-white font-bold cursor-pointer"
            >
              <option value="consensus">Highest Consensus Confidence</option>
              <option value="votes">Most Cosigns / Votes</option>
              <option value="newest">Recently Logged</option>
            </select>
          </div>
        </div>

        {/* Depth Filter Chips */}
        <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Filter lore by depth">
          <span className="meta-ink mr-2 text-xs font-semibold">filter depth:</span>
          {[
            { id: '', label: 'all entries' },
            { id: 'casual', label: 'casual trivia' },
            { id: 'community', label: 'community breakdowns' },
            { id: 'deep', label: 'deep read master tapes' }
          ].map((f) => {
            const isSelected = depthFilter === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setDepthFilter(f.id)}
                aria-pressed={isSelected}
                className={`px-3 py-1.5 font-mono text-xs uppercase tracking-widest border-2 border-[var(--ink)] transition-colors min-h-[34px] flex items-center ${
                  isSelected
                    ? 'bg-[var(--ink)] text-[var(--parchment)] font-bold'
                    : 'bg-white hover:bg-[var(--parchment-deep)] text-[var(--ink)]'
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
            <BrutalSkeleton.Article key={i} />
          ))}
        </div>
      ) : filteredAndSortedList.length === 0 ? (
        <NoContent
          title="NO LORE ARCHIVES MATCHED"
          description={
            searchQuery
              ? `No entries match query "${searchQuery}".`
              : depthFilter
              ? `No lore entries found for depth level "${depthFilter}".`
              : 'The lore archive is currently empty.'
          }
          tag="LORE_VOID"
          actionLabel="Submit Lore Entry"
          onAction={() => setIsContribOpen(true)}
          icon={SearchX}
          accentStyle="hyperpop"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 md:mt-10">
          {filteredAndSortedList.map((entry, idx) => (
            <Link
              key={entry.id}
              to={`/lore/${entry.id}`}
              className="brutal-card p-6 md:p-7 block group flex flex-col justify-between bg-[#fffdf6]"
              data-testid={`lore-index-${entry.id}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="meta-ink">
                    entry · {String(idx + 1).padStart(3, '0')} · {entry.depth}
                  </span>
                  {entry.depth === 'deep' ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold bg-[#111111] text-[#e2f952] px-2 py-0.5 border border-black">
                      <ShieldCheck size={11} /> Canon Read
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold bg-[#e2f952] text-black px-2 py-0.5 border border-black">
                      <Flame size={11} /> Verified Notes
                    </span>
                  )}
                </div>

                <h3 className="font-display font-bold text-xl sm:text-2xl tracking-tight leading-snug group-hover:underline">
                  {entry.title}
                </h3>
                <p className="font-editorial italic text-base sm:text-lg mt-3 line-clamp-3 text-[var(--ink-soft)] leading-relaxed">
                  {entry.excerpt}
                </p>
              </div>

              <div className="flex items-center justify-between mt-6 pt-4 border-t border-[var(--ink)]/20">
                <span className="meta-ink text-xs">by @{entry.author_handle || entry.author}</span>
                <div className="flex items-center gap-2">
                  <span className="tag-chip font-bold bg-[#e2f952]">
                    {entry.consensus_stats ? entry.consensus_stats.verified + entry.consensus_stats.mind_blown : entry.votes} Verified
                  </span>
                  <span className="tag-chip">
                    {entry.comments || 0} replies
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <SubmitContributionModal
        isOpen={isContribOpen}
        onClose={() => setIsContribOpen(false)}
        onSuccess={fetchLore}
      />
    </div>
  );
};

export default LoreIndex;
