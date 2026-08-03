import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Loader2, Send, Trash2, LogIn } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { useToast } from './ToastContext';
import { Comment } from '../types';

interface CommentSectionProps {
  targetType: 'lore' | 'theory' | 'track' | 'album';
  targetId: string;
  initialCount?: number;
}

export const CommentSection: React.FC<CommentSectionProps> = ({
  targetType,
  targetId,
  initialCount = 0
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { showError, showSuccess, showSignal } = useToast();
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  const loadComments = () => {
    setLoading(true);
    api
      .getComments(targetType, targetId)
      .then((data) => setComments(data))
      .catch(() => setComments([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadComments();
  }, [targetType, targetId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showSignal('Sign in to join the discussion.', 'info');
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    if (!text.trim() || posting) return;

    setPosting(true);
    try {
      const newComment = await api.postComment({
        target_type: targetType,
        target_id: targetId,
        body: text.trim()
      });
      setComments((prev) => [...prev, newComment]);
      setText('');
      showSuccess('Reply posted to discussion thread.');
    } catch (err: any) {
      console.error(err);
      showError(err.message || 'Failed to post reply.');
    } finally {
      setPosting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await api.deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      showSuccess('Comment deleted.');
    } catch (err: any) {
      console.error(err);
      showError(err.message || 'Failed to delete comment.');
    }
  };

  const canDeleteComment = (comment: Comment) => {
    if (!user) return false;
    if (['admin', 'super_admin', 'editor', 'moderator'].includes(user.role)) return true;
    return user.handle?.toLowerCase() === comment.author_handle?.toLowerCase();
  };

  const displayCount = Math.max(initialCount, comments.length);

  return (
    <section className="mt-12 border-t-2 border-[var(--ink)] pt-8" data-testid="comment-thread">
      <div className="meta-ink mb-2">discussion</div>
      <h2 className="text-h1">
        {displayCount} {displayCount === 1 ? 'reply' : 'replies'}
      </h2>

      <form onSubmit={handleSubmit} className="mt-6 brutal-card-static p-4 space-y-3 bg-white">
        <textarea
          className="brutal-input min-h-[90px] font-editorial text-body-lg text-black bg-white"
          placeholder="add to the circle…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          required
          data-testid="comment-input"
        />
        <button
          type="submit"
          className="brutal-btn accent text-xs !py-1.5 font-bold"
          disabled={posting}
        >
          {posting ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              <span>posting</span>
            </>
          ) : (
            <>
              <Send size={14} />
              <span>post comment</span>
            </>
          )}
        </button>
      </form>

      <div className="mt-8 space-y-4">
        {loading && <p className="meta-ink text-xs">loading comments…</p>}
        {!loading && comments.length === 0 && (
          <p className="meta-ink font-editorial italic text-base">
            no replies yet. be the first.
          </p>
        )}
        {comments.map((comment) => (
          <article
            key={comment.id}
            className="brutal-card-static p-4 flex gap-4 items-start bg-white"
            data-testid={`comment-${comment.id}`}
          >
            {comment.author_avatar_url ? (
              <img
                src={comment.author_avatar_url}
                alt=""
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).onerror = null;
                  (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80';
                }}
                className="w-10 h-10 object-cover border border-[var(--ink)] shrink-0"
              />
            ) : (
              <div className="w-10 h-10 border border-[var(--ink)] bg-[var(--acid)] flex items-center justify-center font-display font-black text-lg shrink-0">
                {(comment.author_display_name || comment.author_handle || '?')[0].toUpperCase()}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-2">
                  <Link
                    to={`/c/${comment.author_handle}`}
                    className="font-display font-bold hover:underline"
                  >
                    @{comment.author_handle}
                  </Link>
                  <span className="meta-ink text-[10px]">
                    {new Date(comment.created_at).toLocaleString()}
                  </span>
                </div>
                {canDeleteComment(comment) && (
                  <button
                    onClick={() => handleDeleteComment(comment.id)}
                    title="Delete Comment"
                    className="brutal-btn brutal-btn-sm danger font-bold"
                  >
                    <Trash2 size={12} />
                    <span>delete</span>
                  </button>
                )}
              </div>
              <p className="mt-2 font-editorial text-body-lg text-[var(--ink-soft)] leading-relaxed whitespace-pre-wrap">
                {comment.body}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
