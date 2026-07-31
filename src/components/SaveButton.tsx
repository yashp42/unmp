import React, { useState } from 'react';
import { Bookmark, Loader2 } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { useToast } from './ToastContext';

interface SaveButtonProps {
  type: 'album' | 'track';
  id: string;
  isSaved?: boolean;
  onToggle?: (saved: boolean) => void;
}

export const SaveButton: React.FC<SaveButtonProps> = ({ type, id, isSaved = false, onToggle }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { showSignal } = useToast();
  const [saved, setSaved] = useState(isSaved);
  const [loading, setLoading] = useState(false);

  const handleToggle = async () => {
    if (!user) {
      showSignal('Sign in to save items to your crate.', 'info');
      navigate('/login', { state: { from: location.pathname } });
      return;
    }

    setLoading(true);
    try {
      const fn = type === 'album' ? api.toggleSaveAlbum : api.toggleSaveTrack;
      const res = await fn(id);
      setSaved(res.saved);
      if (onToggle) onToggle(res.saved);
      showSignal(res.saved ? `Saved ${type} to crate` : `Removed ${type} from crate`, 'success');
    } catch (err: any) {
      console.error(err);
      showSignal(err.message || 'Failed to update save status', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      className={`brutal-btn brutal-btn-sm ${saved ? 'accent' : 'invert'} font-bold`}
      onClick={handleToggle}
      disabled={loading}
      data-testid={`save-${type}-${id}`}
    >
      {loading ? (
        <Loader2 size={12} className="animate-spin" />
      ) : (
        <Bookmark size={12} fill={saved ? 'currentColor' : 'none'} />
      )}
      <span>{saved ? 'saved' : 'save'}</span>
    </button>
  );
};
