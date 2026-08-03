import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Loader2, ArrowLeft, ThumbsUp, Edit3, Trash2, Save } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../components/ToastContext';
import { useConfirm } from '../components/ConfirmContext';
import { LoreEntry as ILoreEntry } from '../types';
import { CommentSection } from '../components/CommentSection';
import { ConsensusBar } from '../components/ConsensusBar';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';

export const LoreEntryPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showError, showSuccess, showSignal } = useToast();
  const confirm = useConfirm();
  const [entry, setEntry] = useState<ILoreEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [voted, setVoted] = useState(false);
  const [votes, setVotes] = useState(0);

  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const canEditOrDelete = useMemo(() => {
    if (!user || !entry) return false;
    if (['admin', 'super_admin', 'editor', 'moderator'].includes(user.role)) return true;
    const userHandle = user.handle?.toLowerCase();
    const authorHandle = (entry.author_handle || entry.author)?.toLowerCase();
    const userId = user.id;
    const authorId = entry.author_id;
    if (userHandle && authorHandle && userHandle === authorHandle) return true;
    if (userId && authorId && userId === authorId) return true;
    return false;
  }, [user, entry]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getLore(id)
      .then((data) => {
        setEntry(data);
        setVotes(data.votes || 0);
        setVoted(Boolean(data.is_cosigned));
        setTitle(data.title || '');
        setBody(data.body || data.excerpt || '');
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const handleVote = async () => {
    if (!entry) return;
    if (!user) {
      showSignal('Sign in to cosign lore entries.', 'info');
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    try {
      const res = await api.voteLore(entry.id);
      setVotes(res.votes);
      setVoted(res.is_cosigned);
      showSignal(res.is_cosigned ? 'Cosigned lore entry.' : 'Removed cosign from lore entry.', 'success');
    } catch (err: any) {
      console.error(err);
      showSignal(err.message || 'Failed to update cosign.', 'error');
    }
  };

  const handleSave = async () => {
    if (!entry) return;
    setBusy(true);
    try {
      const updated = await api.updateLore(entry.id, { title, body });
      setEntry(updated);
      setEditing(false);
    } catch (err) {
      console.error(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!entry || busy) return;
    const ok = await confirm({
      title: 'Delete Lore Entry?',
      message: `Are you sure you want to delete "${entry.title}"?`,
      confirmText: 'Delete Entry',
      isDangerous: true
    });
    if (!ok) return;

    setBusy(true);
    try {
      await api.deleteLore(entry.id);
      showSuccess('Lore entry deleted.');
      navigate('/lore');
    } catch (err: any) {
      console.error(err);
      showError(err.message || 'Failed to delete lore entry.');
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

  if (!entry) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center brutal-card-static p-10 my-12 bg-white">
        <p className="meta-ink text-sm uppercase tracking-widest mb-2">Lore Record Unmapped</p>
        <h2 className="text-h2 mb-4">Entry Not Found in Archive</h2>
        <p className="editorial-prose text-base mb-6 max-w-md mx-auto">
          The requested lore analysis could not be located or may have been pruned by editorial curators.
        </p>
        <Link to="/lore" className="brutal-btn accent font-bold">
          <span>Return to Lore Index</span>
        </Link>
      </div>
    );
  }

  return (
    <article className="max-w-3xl mx-auto px-6 py-12 prose-measure">
      <div className="flex items-center justify-between gap-4 mb-6">
        <Link to="/lore" className="brutal-btn brutal-btn-sm invert font-bold inline-flex">
          <ArrowLeft size={14} />
          <span>back to lore</span>
        </Link>

        {canEditOrDelete && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setEditing(!editing)}
              disabled={busy}
              className="brutal-btn brutal-btn-sm invert font-bold"
            >
              <Edit3 size={12} />
              <span>{editing ? 'Cancel Edit' : 'Edit Lore'}</span>
            </button>
            <button
              onClick={handleDelete}
              disabled={busy}
              className="brutal-btn brutal-btn-sm danger font-bold"
            >
              <Trash2 size={12} />
              <span>Delete Lore</span>
            </button>
          </div>
        )}
      </div>

      <div className="meta-ink mb-3 text-xs">
        lore entry / {entry.depth} read / by{' '}
        <Link to={`/c/${entry.author_handle}`} className="underline font-bold">
          @{entry.author_handle || entry.author}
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
            <label className="meta-ink text-xs block mb-1">Body Text</label>
            <textarea
              className="brutal-input min-h-[160px] text-base text-black bg-white font-editorial"
              value={body}
              onChange={(e) => setBody(e.target.value)}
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
        <h1 className="text-display-xl" data-testid="lore-title">
          {entry.title}
        </h1>
      )}

      <div className="flex flex-wrap items-center gap-3 mt-6">
        {entry.track_id && (
          <Link to={`/track/${entry.track_id}`} className="tag-chip hover:bg-[var(--acid)]">
            track / {entry.track_id}
          </Link>
        )}
        {entry.album_id && (
          <Link to={`/album/${entry.album_id}`} className="tag-chip hover:bg-[var(--acid)]">
            album / {entry.album_id}
          </Link>
        )}
        <button
          onClick={handleVote}
          className={`tag-chip cursor-pointer transition-colors ${voted ? 'bg-[var(--acid)] text-[var(--ink)] font-bold' : 'hover:bg-[var(--parchment-deep)]'}`}
        >
          <ThumbsUp size={12} className={voted ? 'fill-current' : ''} />
          <span>{voted ? '✓ Cosigned' : '+ Cosign Lore'} ({votes})</span>
        </button>
      </div>

      {/* Consensus Bar */}
      <ConsensusBar
        id={entry.id}
        type="lore"
        initialStats={entry.consensus_stats || { mind_blown: 14, verified: 42, disputed: 3 }}
        initialUserConsensus={entry.user_consensus}
        verificationStatus={entry.verification_status || (entry.depth === 'deep' ? 'canon_verified' : 'community_notes')}
      />

      <div className="mt-10 editorial-prose space-y-4" data-testid="lore-body">
        {(entry.body || entry.excerpt || '').split('\n\n').map((paragraph, idx) => (
          <p key={idx} className={idx === 0 ? 'dropcap' : ''}>
            {paragraph}
          </p>
        ))}
      </div>

      {/* Discussion Comments */}
      <CommentSection targetType="lore" targetId={entry.id} initialCount={entry.comments || 0} />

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
          <Link to="/theories" className="brutal-card p-4 block hover:translate-x-[2px] transition-transform space-y-1">
            <span className="meta text-[10px]">CITATION DEBATES</span>
            <h4 className="font-display font-bold text-sm uppercase">CONTESTED THEORIES</h4>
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

export default LoreEntryPage;
