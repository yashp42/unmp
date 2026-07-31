import React, { useState } from 'react';
import { Flame, CheckCircle2, AlertTriangle, ShieldCheck, Sparkles, HelpCircle } from 'lucide-react';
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
          <div className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#111111] text-[#e2f952] border border-black font-mono text-[11px] font-bold uppercase tracking-wider">
            <ShieldCheck size={13} className="text-[#e2f952]" />
            <span>Canon Verified Archive</span>
          </div>
        );
      case 'fan_speculation':
        return (
          <div className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#ff1493] text-white border border-black font-mono text-[11px] font-bold uppercase tracking-wider">
            <Sparkles size={13} />
            <span>Fan Speculation</span>
          </div>
        );
      case 'under_review':
        return (
          <div className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#ebe7e0] text-[#111111] border border-black font-mono text-[11px] font-bold uppercase tracking-wider">
            <HelpCircle size={13} />
            <span>Under Editorial Audit</span>
          </div>
        );
      default:
        return (
          <div className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#e2f952] text-[#111111] border border-black font-mono text-[11px] font-bold uppercase tracking-wider">
            <CheckCircle2 size={13} />
            <span>Community Verified</span>
          </div>
        );
    }
  };

  return (
    <div className="brutal-card-static bg-[#fffdf6] p-5 my-6 border-2 border-[#111111] space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-black/10">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-black uppercase tracking-wider text-[#111111]">
            Archival Consensus Index
          </span>
          <span className="font-mono text-[10px] bg-black/5 px-2 py-0.5 border border-black/20 font-bold">
            {totalVotes} Peer Verifications
          </span>
        </div>

        <div>{getStatusBadge()}</div>
      </div>

      {/* Split Consensus Heat Visual Bar */}
      <div className="space-y-1.5">
        <div className="flex justify-between items-center text-[11px] font-mono font-bold">
          <span className="flex items-center gap-1 text-[#111111]">
            <CheckCircle2 size={13} className="text-emerald-600" />
            <span>{pctVerified}% Canon Confidence</span>
          </span>
          <span className="text-rose-600 flex items-center gap-1">
            <AlertTriangle size={13} />
            <span>{pctDisputed}% Disputed</span>
          </span>
        </div>

        {/* Multi-segment brutalist bar */}
        <div className="h-4 w-full bg-neutral-200 border-2 border-black flex overflow-hidden p-0.5 gap-0.5">
          <div
            className="h-full bg-[#111111] transition-all duration-300 relative group"
            style={{ width: `${pctMindBlown}%` }}
            title={`Mind-Blown Discovery: ${stats.mind_blown}`}
          />
          <div
            className="h-full bg-[#e2f952] transition-all duration-300 relative group"
            style={{ width: `${Math.max(0, pctVerified - pctMindBlown)}%` }}
            title={`Verified Evidence: ${stats.verified}`}
          />
          <div
            className="h-full bg-[#ff1493] transition-all duration-300 relative group"
            style={{ width: `${pctDisputed}%` }}
            title={`Disputed / Unproven: ${stats.disputed}`}
          />
        </div>
      </div>

      {/* Reaction Buttons */}
      <div className="grid grid-cols-3 gap-2 pt-1 font-mono text-xs">
        <button
          type="button"
          disabled={busy}
          onClick={() => handleConsensus('mind_blown')}
          className={`py-2 px-2 border-2 border-black font-bold uppercase flex items-center justify-center gap-1.5 transition-all brutal-btn-sm ${
            userVote === 'mind_blown'
              ? 'bg-[#111111] text-[#e2f952] shadow-[2px_2px_0_0_#e2f952]'
              : 'bg-white text-black hover:bg-neutral-100'
          }`}
        >
          <Flame size={14} className={userVote === 'mind_blown' ? 'text-[#e2f952]' : 'text-amber-500'} />
          <span className="truncate">Mind-Blown ({stats.mind_blown})</span>
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => handleConsensus('verified')}
          className={`py-2 px-2 border-2 border-black font-bold uppercase flex items-center justify-center gap-1.5 transition-all brutal-btn-sm ${
            userVote === 'verified'
              ? 'bg-[#e2f952] text-black shadow-[2px_2px_0_0_#111111]'
              : 'bg-white text-black hover:bg-neutral-100'
          }`}
        >
          <CheckCircle2 size={14} className={userVote === 'verified' ? 'text-black' : 'text-emerald-600'} />
          <span className="truncate">Verify Canon ({stats.verified})</span>
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => handleConsensus('disputed')}
          className={`py-2 px-2 border-2 border-black font-bold uppercase flex items-center justify-center gap-1.5 transition-all brutal-btn-sm ${
            userVote === 'disputed'
              ? 'bg-[#ff1493] text-white shadow-[2px_2px_0_0_#111111]'
              : 'bg-white text-black hover:bg-neutral-100'
          }`}
        >
          <AlertTriangle size={14} className={userVote === 'disputed' ? 'text-white' : 'text-rose-600'} />
          <span className="truncate">Dispute ({stats.disputed})</span>
        </button>
      </div>
    </div>
  );
};
