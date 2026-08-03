import React, { useState } from 'react';
import { api } from '../lib/api';

interface ConsensusBarProps {
  id: string;
  type: 'lore' | 'theory';
  initialStats?: { mind_blown: number; verified: number; disputed: number };
  initialUserConsensus?: 'mind_blown' | 'verified' | 'disputed' | null;
  verificationStatus?: 'canon_verified' | 'community_notes' | 'fan_speculation' | 'under_review';
  onUpdate?: (newStats: { mind_blown: number; verified: number; disputed: number }, userChoice: 'mind_blown' | 'verified' | 'disputed' | null) => void;
}

export const ConsensusBar: React.FC<ConsensusBarProps> = ({
  id,
  type,
  initialStats = { mind_blown: 12, verified: 48, disputed: 4 },
  initialUserConsensus = null,
  verificationStatus = 'community_notes',
  onUpdate
}) => {
  const [stats, setStats] = useState(initialStats);
  const [userVote, setUserVote] = useState<'mind_blown' | 'verified' | 'disputed' | null>(initialUserConsensus);
  const [busy, setBusy] = useState(false);

  const totalVotes = stats.mind_blown + stats.verified + stats.disputed || 1;
  const pctVerified = Math.round(((stats.verified + stats.mind_blown) / totalVotes) * 100);
  const pctMindBlown = Math.round((stats.mind_blown / totalVotes) * 100);
  const pctDisputed = Math.round((stats.disputed / totalVotes) * 100);

  const handleConsensus = async (reaction: 'mind_blown' | 'verified' | 'disputed') => {
    if (busy) return;
    setBusy(true);

    const prevVote = userVote;
    const newVote = prevVote === reaction ? null : reaction;

    const newStats = { ...stats };
    if (prevVote) {
      newStats[prevVote] = Math.max(0, newStats[prevVote] - 1);
    }
    if (newVote) {
      newStats[newVote] = (newStats[newVote] || 0) + 1;
    }

    setUserVote(newVote);
    setStats(newStats);

    try {
      if (type === 'lore') {
        await api.consensusLore(id, reaction);
      } else {
        await api.consensusTheory(id, reaction);
      }
      if (onUpdate) onUpdate(newStats, newVote);
    } catch (err) {
      console.error(err);
      // rollback on error
      setUserVote(prevVote);
      setStats(initialStats);
    } finally {
      setBusy(false);
    }
  };

  const getStatusBadge = () => {
    switch (verificationStatus) {
      case 'canon_verified':
        return (
          <span className="tag-chip font-bold bg-[var(--ink)] text-[var(--parchment)]">
            CANON VERIFIED ARCHIVE
          </span>
        );
      case 'fan_speculation':
        return (
          <span className="tag-chip font-bold bg-[var(--hyperpop)] text-white">
            FAN SPECULATION
          </span>
        );
      case 'under_review':
        return (
          <span className="tag-chip font-bold bg-[var(--parchment-deep)] text-[var(--ink)]">
            UNDER EDITORIAL AUDIT
          </span>
        );
      default:
        return (
          <span className="tag-chip font-bold bg-[var(--acid)] text-[var(--ink)]">
            COMMUNITY VERIFIED
          </span>
        );
    }
  };

  return (
    <div className="brutal-card-static bg-white p-5 my-6 space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-[var(--ink)]">
        <div className="flex items-center gap-2.5">
          <h3 className="font-display font-black text-sm uppercase tracking-wider text-[var(--ink)]">
            Archival Consensus Index
          </h3>
          <span className="tag-chip font-bold text-[11px] bg-[var(--parchment-deep)] border-[var(--ink)]">
            {totalVotes} Peer Verifications
          </span>
        </div>

        <div>{getStatusBadge()}</div>
      </div>

      {/* Split Consensus Heat Visual Bar */}
      <div className="space-y-2">
        <div className="flex justify-between items-center meta-ink font-bold text-xs">
          <span className="text-[var(--ink)]">
            {pctVerified}% Canon Confidence
          </span>
          <span className="text-[var(--hyperpop)]">
            {pctDisputed}% Disputed
          </span>
        </div>

        {/* Multi-segment brutalist bar */}
        <div className="h-4 w-full bg-[var(--parchment-deep)] border-2 border-[var(--ink)] flex overflow-hidden p-0.5 gap-0.5 shadow-[2px_2px_0_0_var(--ink)]">
          <div
            className="h-full bg-[var(--ink)] transition-all duration-300 relative"
            style={{ width: `${pctMindBlown}%` }}
            title={`Mind-Blown Discovery: ${stats.mind_blown}`}
          />
          <div
            className="h-full bg-[var(--acid)] transition-all duration-300 relative"
            style={{ width: `${Math.max(0, pctVerified - pctMindBlown)}%` }}
            title={`Verified Evidence: ${stats.verified}`}
          />
          <div
            className="h-full bg-[var(--hyperpop)] transition-all duration-300 relative"
            style={{ width: `${pctDisputed}%` }}
            title={`Disputed / Unproven: ${stats.disputed}`}
          />
        </div>
      </div>

      {/* Reaction Buttons without Decorative Icons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 font-mono text-xs">
        <button
          type="button"
          disabled={busy}
          onClick={() => handleConsensus('mind_blown')}
          className={`brutal-btn sm justify-center font-bold uppercase transition-all ${
            userVote === 'mind_blown' ? 'invert' : ''
          }`}
        >
          <span>MIND-BLOWN ({stats.mind_blown})</span>
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => handleConsensus('verified')}
          className={`brutal-btn sm justify-center font-bold uppercase transition-all ${
            userVote === 'verified' ? 'acid' : ''
          }`}
        >
          <span>VERIFY CANON ({stats.verified})</span>
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => handleConsensus('disputed')}
          className={`brutal-btn sm justify-center font-bold uppercase transition-all ${
            userVote === 'disputed' ? 'accent' : ''
          }`}
        >
          <span>DISPUTE ({stats.disputed})</span>
        </button>
      </div>
    </div>
  );
};

