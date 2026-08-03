import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Loader2, ArrowLeft, Check, ThumbsDown, Edit3, Trash2, Save } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../components/ToastContext';
import { useConfirm } from '../components/ConfirmContext';
import { Theory } from '../types';
import { CommentSection } from '../components/CommentSection';
import { ConsensusBar } from '../components/ConsensusBar';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';

export const TheoryPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showError, showSuccess, showSignal } = useToast();
  const confirm = useConfirm();
  const [theory, setTheory] = useState<Theory | null>(null);
  const [loading, setLoading] = useState(true);
  const [voted, setVoted] = useState<'support' | 'challenge' | null>(null);
  const [counts, setCounts] = useState({ supporters: 0, challengers: 0 });

  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState('');
  const [abstract, setAbstract] = useState('');

  const canEditOrDelete = useMemo(() => {
    if (!user || !theory) return false;
    if (['admin', 'super_admin', 'editor', 'moderator'].includes(user.role)) return true;
    const userHandle = user.handle?.toLowerCase();
    const authorHandle = (theory.author_handle || theory.author)?.toLowerCase();
    const userId = user.id;
    const authorId = theory.author_id;
    if (userHandle && authorHandle && userHandle === authorHandle) return true;
    if (userId && authorId && userId === authorId) return true;
    return false;
  }, [user, theory]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getTheory(id)
      .then((data) => {
        setTheory(data);
        setCounts({ supporters: data.supporters || 0, challengers: data.challengers || 0 });
        setVoted(data.user_vote || null);
        setTitle(data.title || '');
        setAbstract(data.abstract || '');
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const handleVote = async (type: 'support' | 'challenge') => {
    if (!theory) return;
    if (!user) {
      showSignal('Sign in to vote on theories.', 'info');
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    try {
      const res = await api.voteTheory(theory.id, type);
      setCounts({ supporters: res.supporters, challengers: res.challengers });
      setVoted(res.user_vote);
      showSignal(res.user_vote ? `Vote recorded: ${type}` : 'Vote removed.', 'success');
    } catch (err: any) {
      console.error(err);
      showSignal(err.message || 'Failed to submit vote.', 'error');
    }
  };

  const handleSave = async () => {
    if (!theory) return;
    setBusy(true);
    try {
      const updated = await api.updateTheory(theory.id, { title, abstract });
      setTheory(updated);
      setEditing(false);
    } catch (err) {
      console.error(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!theory || busy) return;
    const ok = await confirm({
      title: 'Delete Theory Analysis?',
      message: `Are you sure you want to delete "${theory.title}"?`,
      confirmText: 'Delete Theory',
      isDangerous: true
    });
    if (!ok) return;

    setBusy(true);
    try {
      await api.deleteTheory(theory.id);
      showSuccess('Theory deleted.');
      navigate('/theories');
    } catch (err: any) {
      console.error(err);
      showError(err.message || 'Failed to delete theory.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12 space-y-6">
        <BrutalSkeleton.Article />
      </div>
    );
  }

  if (!theory) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center brutal-card-static p-10 my-12 bg-white">
        <p className="meta-ink text-sm uppercase tracking-widest mb-2">Theory Unmapped</p>
        <h2 className="text-h2 mb-4">Theory Hypothesis Not Found</h2>
        <p className="editorial-prose text-base mb-6 max-w-md mx-auto">
          This community theory has either been archived, resolved into canon, or removed.
        </p>
        <Link to="/theories" className="brutal-btn acid font-bold">
          <span>Explore Theories Index</span>
        </Link>
      </div>
    );
  }

  return (
    <article className="max-w-3xl mx-auto px-6 py-12 prose-measure">
      <div className="flex items-center justify-between gap-4 mb-6">
        <Link to="/theories" className="brutal-btn brutal-btn-sm invert font-bold inline-flex">
          <ArrowLeft size={14} />
          <span>back to theories</span>
        </Link>

        {canEditOrDelete && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setEditing(!editing)}
              disabled={busy}
              className="brutal-btn brutal-btn-sm invert font-bold"
            >
              <Edit3 size={12} />
              <span>{editing ? 'Cancel Edit' : 'Edit Theory'}</span>
            </button>
            <button
              onClick={handleDelete}
              disabled={busy}
              className="brutal-btn brutal-btn-sm danger font-bold"
            >
              <Trash2 size={12} />
              <span>Delete Theory</span>
            </button>
          </div>
        )}
      </div>

      <div className="meta-ink mb-3 text-xs">
        contested theory / {theory.stance} / by{' '}
        <Link to={`/c/${theory.author_handle}`} className="underline font-bold">
          @{theory.author_handle || theory.author}
        </Link>
      </div>

      {editing ? (
        <div className="p-6 bg-white border-2 border-black space-y-4 mb-6">
          <div>
            <label className="meta-ink text-xs block mb-1">Title</label>
            <input
              className="brutal-input text-lg text-black bg-white"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="meta-ink text-xs block mb-1">Abstract</label>
            <textarea
              className="brutal-input min-h-[140px] text-base text-black bg-white font-editorial"
              value={abstract}
              onChange={(e) => setAbstract(e.target.value)}
            />
          </div>
          <button
            onClick={handleSave}
            disabled={busy}
            className="brutal-btn acid text-xs font-bold"
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            <span>Save Changes</span>
          </button>
        </div>
      ) : (
        <h1 className="text-display-xl">
          {theory.title}
        </h1>
      )}

      {/* Voting & Consensus Bar */}
      <ConsensusBar
        id={theory.id}
        type="theory"
        initialStats={theory.consensus_stats || { mind_blown: counts.supporters, verified: Math.max(10, counts.supporters * 2), disputed: counts.challengers }}
        initialUserConsensus={theory.user_consensus}
        verificationStatus={theory.verification_status || 'fan_speculation'}
      />

      <div className="mt-8 editorial-prose dropcap">
        <p>{theory.abstract}</p>
      </div>


      {/* Citations */}
      {theory.citations && theory.citations.length > 0 && (
        <section className="mt-10 brutal-card-static p-6 bg-[var(--parchment-deep)]">
          <div className="meta-ink mb-3">citations & audio evidence</div>
          <ul className="space-y-2 font-mono text-xs">
            {theory.citations.map((cite, idx) => (
              <li key={idx} className="flex items-center gap-2">
                <span className="w-5 h-5 bg-[var(--ink)] text-[var(--parchment)] flex items-center justify-center font-bold text-[10px]">
                  {idx + 1}
                </span>
                <span>{cite}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Discussion */}
      <CommentSection targetType="theory" targetId={theory.id} initialCount={theory.replies || 0} />

      {/* Discovery & Next Steps Section */}
      <section className="mt-12 pt-8 border-t-2 border-[var(--ink)] space-y-6">
        <div className="flex items-center justify-between">
          <span className="meta-ink font-bold">RABBIT HOLE TRAIL · WHERE TO EXPLORE NEXT</span>
          <span className="tag-chip bg-[var(--acid)] text-black font-bold text-[10px]">NO DEAD ENDS</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link to="/explore" className="brutal-card p-4 block hover:translate-x-[2px] transition-transform space-y-1">
            <span className="meta text-[10px]">CATALOG INDEX</span>
            <h4 className="font-display font-bold text-sm uppercase">BROWSE ALL ARTISTS</h4>
          </Link>
          <Link to="/lore" className="brutal-card p-4 block hover:translate-x-[2px] transition-transform space-y-1">
            <span className="meta text-[10px]">ARCHIVAL LORE</span>
            <h4 className="font-display font-bold text-sm uppercase">READ LORE DOSSIERS</h4>
          </Link>
          <Link to="/connections" className="brutal-card p-4 block hover:translate-x-[2px] transition-transform space-y-1">
            <span className="meta text-[10px]">KNOWLEDGE GRAPH</span>
            <h4 className="font-display font-bold text-sm uppercase">VISUALIZE CONNECTIONS</h4>
          </Link>
        </div>
      </section>
    </article>
  );
};

export default TheoryPage;
