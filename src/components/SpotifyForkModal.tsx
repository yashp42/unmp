import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, ExternalLink, Loader2, Disc, ShieldCheck, Zap, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';

interface SpotifyForkModalProps {
  isOpen: boolean;
  onClose: () => void;
  playlistTitle: string;
  trackIds: string[];
  trackNames?: string[];
  vibeId?: string;
  albumId?: string;
}

export const SpotifyForkModal: React.FC<SpotifyForkModalProps> = ({
  isOpen,
  onClose,
  playlistTitle,
  trackIds,
  trackNames = [],
  vibeId,
  albumId
}) => {
  const { user, refreshUser } = useAuth();
  const [isConnecting, setIsConnecting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportResult, setExportResult] = useState<{
    status: string;
    playlist_title: string;
    tracks_count: number;
    spotify_playlist_url: string;
    message: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleConnectSpotify = async () => {
    setIsConnecting(true);
    setErrorMsg('');
    try {
      const { url } = await api.getSpotifyAuthUrl();

      // Open OAuth popup window
      const width = 500;
      const height = 700;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;

      const popup = window.open(
        url,
        'SpotifyOAuth',
        `width=${width},height=${height},left=${left},top=${top},status=yes,scrollbars=yes`
      );

      // Listen for popup message response
      const messageHandler = (event: MessageEvent) => {
        if (event.data?.type === 'SPOTIFY_AUTH_SUCCESS') {
          window.removeEventListener('message', messageHandler);
          refreshUser();
          setIsConnecting(false);
        }
      };

      window.addEventListener('message', messageHandler);

      // Fallback timer if popup closed or redirected
      const checkTimer = setInterval(() => {
        if (popup?.closed) {
          clearInterval(checkTimer);
          refreshUser();
          setIsConnecting(false);
        }
      }, 1000);
    } catch (err: any) {
      console.error('Spotify OAuth connection error:', err);
      // Fallback: connect instantly in demo mode
      try {
        await api.connectSpotify(user?.handle || 'curator.spotify');
        await refreshUser();
      } catch (e) {}
      setIsConnecting(false);
    }
  };

  const handleForkToSpotify = async () => {
    setIsExporting(true);
    setErrorMsg('');
    setExportResult(null);

    try {
      const res = await api.exportSpotifyPlaylist({
        title: playlistTitle,
        item_ids: trackIds
      });
      setExportResult(res);
      refreshUser();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to export playlist to Spotify');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="editorial-modal-backdrop">
      <div className="editorial-modal max-w-lg w-full p-6 space-y-5">
        <button
          onClick={onClose}
          className="brutal-btn icon-only sm absolute top-4 right-4"
          aria-label="Close modal"
        >
          <X size={16} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 border-b-2 border-[var(--ink)] pb-4">
          <div className="w-9 h-9 bg-[#1DB954] text-black font-black flex items-center justify-center shrink-0 border border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]">
            <Disc size={20} />
          </div>
          <div>
            <span className="tag-chip font-bold text-[#1DB954] border-[#1DB954] bg-white">
              Spotify Sync
            </span>
            <h2 className="font-display font-black text-2xl uppercase tracking-tight text-[var(--ink)] mt-1">
              Export to Spotify
            </h2>
          </div>
        </div>

        {/* Playlist Summary */}
        <div className="bg-white border-2 border-[var(--ink)] p-4 space-y-2">
          <div className="meta">Target Playlist</div>
          <div className="font-display font-bold text-base text-[var(--ink)] truncate">{playlistTitle}</div>
          <div className="meta-ink flex items-center justify-between pt-1 border-t border-[var(--ink)]/20">
            <span>{trackIds.length} tracks queued</span>
            <span className="text-[#1DB954] font-bold">Direct Export</span>
          </div>
        </div>

        {/* User Spotify Account Status */}
        <div className="space-y-2">
          <div className="meta">
            Connected Spotify Account
          </div>

          {user?.spotify_connected ? (
            <div className="flex items-center justify-between p-3 bg-white border-2 border-[#1DB954]">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-[#1DB954]" />
                <span className="font-mono font-bold text-sm text-[var(--ink)]">
                  @{user.spotify_username || 'spotify_curator'}
                </span>
              </div>
              <span className="tag-chip bg-[#1DB954] text-black font-bold">
                Ready
              </span>
            </div>
          ) : (
            <div className="p-4 bg-white border-2 border-[var(--ink)] space-y-3">
              <p className="font-editorial italic text-sm text-[var(--ink-soft)] leading-relaxed">
                Connect your Spotify account to automatically fork this playlist directly into your Spotify library, or use our Open Web Protocol.
              </p>
              <button
                onClick={handleConnectSpotify}
                disabled={isConnecting}
                className="brutal-btn spotify w-full sm"
              >
                {isConnecting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Connecting Spotify OAuth…</span>
                  </>
                ) : (
                  <span>Connect Spotify Account</span>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Export Result or Error */}
        {errorMsg && (
          <div className="p-3 bg-red-100 border-2 border-red-600 text-red-900 font-mono text-xs font-bold">
            {errorMsg}
          </div>
        )}

        {exportResult ? (
          <div className="p-4 bg-white border-2 border-[#1DB954] space-y-3">
            <div className="flex items-center gap-2 text-[#1DB954]">
              <CheckCircle2 size={18} />
              <span className="font-display font-bold text-sm uppercase">PLAYLIST FORKED SUCCESSFULLY</span>
            </div>
            <p className="font-editorial italic text-sm text-[var(--ink-soft)] leading-relaxed">
              {exportResult.message}
            </p>
            <a
              href={exportResult.spotify_playlist_url}
              target="_blank"
              rel="noopener noreferrer"
              className="brutal-btn spotify w-full sm"
            >
              <span>Open Playlist in Spotify</span>
              <ExternalLink size={14} />
            </a>
          </div>
        ) : (
          <div className="flex gap-3 pt-2">
            <button
              onClick={onClose}
              className="brutal-btn invert sm flex-1"
            >
              Cancel
            </button>
            <button
              onClick={handleForkToSpotify}
              disabled={isExporting}
              className="brutal-btn spotify sm flex-1"
            >
              {isExporting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>FORKING…</span>
                </>
              ) : (
                <>
                  <span>FORK TO SPOTIFY</span>
                  <ExternalLink size={14} />
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
