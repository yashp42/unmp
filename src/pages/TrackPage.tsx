import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Loader2, Quote, ArrowRight, Sparkles, Edit3, Trash2, Save, Play, Radio, Info, Layers, Share2, PlusCircle } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../components/ToastContext';
import { useConfirm } from '../components/ConfirmContext';
import { Track, Album, Artist, Sample, LoreEntry, TimestampAnnotation } from '../types';
import { SaveButton } from '../components/SaveButton';
import { AudioPlayerBar } from '../components/AudioPlayerBar';
import { SpotifyForkModal } from '../components/SpotifyForkModal';
import { SpotifyOpenWebPlayer } from '../components/SpotifyOpenWebPlayer';
import { SubmitContributionModal } from '../components/SubmitContributionModal';
import { ModerationBadge } from '../components/ModerationBadge';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';

import { usePlayer } from '../lib/player';

export const TrackPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showError, showSuccess } = useToast();
  const { playTrack, currentTrack, isPlaying } = usePlayer();
  const confirm = useConfirm();
  const [isSpotifyModalOpen, setIsSpotifyModalOpen] = useState(false);
  const [isContribModalOpen, setIsContribModalOpen] = useState(false);


  const [data, setData] = useState<{
    track: Track;
    album: Album;
    artist: Artist;
    samples: Sample[];
    lore: LoreEntry[];
    connected_tracks: Track[];
  } | null>(null);

  const [stemsData, setStemsData] = useState<{
    stems_summary?: string;
    timestamps?: TimestampAnnotation[];
    lyrics?: string[];
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadingStems, setLoadingStems] = useState(false);
  const [depth, setDepth] = useState<'casual' | 'community' | 'deep'>('casual');
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    api
      .getTrack(id)
      .then((res) => {
        setData(res);
        setEditTitle(res.track.title || '');
      })
      .catch((err) => {
        console.error(err);
        setError('Track lore not found or failed to load.');
      })
      .finally(() => setLoading(false));

    // Fetch close reading stems & timestamps
    api
      .getStemsLore(id)
      .then((stems) => setStemsData(stems))
      .catch(console.error);
  }, [id]);

  const handleGenerateStems = async () => {
    if (!id) return;
    setLoadingStems(true);
    try {
      const res = await api.generateStemsLore(id);
      setStemsData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingStems(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1480px] mx-auto px-6 py-12 space-y-8">
        <BrutalSkeleton.Hero hasMedia={true} />
        <div className="space-y-6 pt-2">
          <BrutalSkeleton.Article />
          <BrutalSkeleton.Article />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center">
        <h2 className="font-display font-black text-3xl mb-4 text-[var(--ink)] uppercase">Track Not Found</h2>
        <p className="font-editorial italic text-lg text-[var(--ink-soft)] mb-6">
          The requested track entry could not be located in the culture archive graph.
        </p>
        <Link to="/explore" className="brutal-btn acid">
          Return to Explore
        </Link>
      </div>
    );
  }

  const track = (data?.track || { id: id || 'unknown', title: 'Track', artist_name: 'Artist', duration: '3:30', album_id: 'alb-1', artist_id: 'art-1', duration_seconds: 210, lore_count: 0 }) as Track;
  const album = data?.album || null;
  const artist = data?.artist || null;
  const samples = Array.isArray(data?.samples) ? data.samples : [];
  const lore = Array.isArray(data?.lore) ? data.lore : [];
  const connected_tracks = Array.isArray(data?.connected_tracks) ? data.connected_tracks : [];
  const trackIndex = (album?.tracks || []).indexOf(track?.id || '');

  const handleSaveTitle = async () => {
    setBusy(true);
    try {
      const updated = await api.updateTrack(track.id, { title: editTitle });
      setData((prev) => (prev ? { ...prev, track: updated } : null));
      setEditing(false);
    } catch (err) {
      console.error(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (busy) return;
    const ok = await confirm({
      title: 'Delete Track?',
      message: `Are you sure you want to delete "${track.title}"?`,
      confirmText: 'Delete Track',
      isDangerous: true
    });
    if (!ok) return;

    setBusy(true);
    try {
      await api.deleteTrack(track.id);
      showSuccess('Track deleted.');
      navigate(`/album/${album.id}`);
    } catch (err: any) {
      console.error(err);
      showError(err.message || 'Failed to delete track.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[1480px] mx-auto px-6 py-12 pb-32">
      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8">
          <div className="meta-ink mb-2">
            track · {String((trackIndex >= 0 ? trackIndex : 0) + 1).padStart(2, '0')} / {(album?.tracks || []).length || 1}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-display-xl text-[#111111]">
              {track.title}
            </h1>

            <div className="flex items-center gap-2">
              <button
                onClick={() => playTrack(track, [track, ...connected_tracks])}
                className="brutal-btn acid text-xs font-bold uppercase tracking-wider"
              >
                <Play size={14} className="fill-current" />
                <span>{currentTrack?.id === track.id && isPlaying ? 'Playing Track' : 'Play Track'}</span>
              </button>

              <button
                onClick={() => setIsSpotifyModalOpen(true)}
                className="brutal-btn spotify text-xs font-bold uppercase tracking-wider"
              >
                <Share2 size={14} />
                <span>Export to Spotify</span>
              </button>
            </div>
          </div>

          <div className="mt-4">
            <SpotifyOpenWebPlayer
              title={track.title}
              artistName={track.artist_name}
              type="track"
              compact={true}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {user && (
              <SaveButton
                type="track"
                id={track.id}
                isSaved={(user.saved_track_ids || []).includes(track.id)}
              />
            )}
            <button
              className="brutal-btn brutal-btn-sm invert font-bold"
              onClick={() => setEditing(!editing)}
              disabled={busy}
              data-testid="edit-track"
            >
              <Edit3 size={12} />
              <span>{editing ? 'Cancel Edit' : 'Edit Track'}</span>
            </button>
            <button
              className="brutal-btn brutal-btn-sm danger font-bold"
              onClick={handleDelete}
              disabled={busy}
              data-testid="delete-track"
            >
              <Trash2 size={12} />
              <span>Delete Track</span>
            </button>
          </div>

          {editing && (
            <div className="mt-3 p-4 bg-white border-2 border-black space-y-3">
              <div>
                <label className="meta-ink text-xs block mb-1">Track Title</label>
                <input
                  className="brutal-input text-base text-black bg-white"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Track Title"
                />
              </div>
              <button
                className="brutal-btn acid text-xs font-bold"
                onClick={handleSaveTitle}
                disabled={busy}
              >
                {busy ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                <span>Save Changes</span>
              </button>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-3">
            {album && (
              <Link
                to={`/album/${album.id}`}
                className="font-editorial italic text-body-lg underline underline-offset-4 hover:text-[var(--hyperpop)] text-[#111111]"
              >
                {album.title}
              </Link>
            )}
            <span className="meta-ink">/</span>
            <span className="font-display font-bold text-xl text-[#111111]">{artist?.name}</span>
            <span className="meta-ink">· {track.duration}</span>
          </div>

          {/* Key Line Banner */}
          {track.key_line && (
            <div className="mt-8 brutal-card-static p-6 bg-[var(--acid)] border-2 border-[#111111]">
              <Quote size={20} className="mb-2 text-[var(--ink)]" />
              <p className="font-editorial italic text-2xl md:text-3xl leading-tight text-[var(--ink)]">
                "{track.key_line}"
              </p>
            </div>
          )}

          {/* Close Reading Timestamps & Stems Breakdown Section */}
          <div className="mt-10 brutal-card-static p-6 bg-[#fffdf6] border-2 border-[#111111]">
            <div className="flex items-center justify-between flex-wrap gap-2 mb-4 pb-2 border-b border-neutral-300">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#111111]">
                <span>Stem & Timestamp Close Reading</span>
              </div>

              <button
                onClick={handleGenerateStems}
                disabled={loadingStems}
                className="text-xs font-mono font-bold underline flex items-center gap-1.5 text-[#111111] hover:text-[#ff1493]"
              >
                {loadingStems && <Loader2 size={12} className="animate-spin" />}
                <span>Stem Analysis</span>
              </button>
            </div>

            {stemsData?.stems_summary && (
              <p className="font-editorial italic text-base leading-relaxed text-[var(--ink-soft)] mb-6 bg-[var(--parchment)] p-3 border-2 border-[var(--ink)]">
                {stemsData.stems_summary}
              </p>
            )}

            {/* Timestamps Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(stemsData?.timestamps || []).map((ts) => (
                <div
                  key={ts.id}
                  onClick={() => setIsPlayingAudio(true)}
                  className="brutal-card p-3 space-y-2 cursor-pointer group"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="tag-chip font-bold bg-[var(--ink)] text-[var(--acid)]">
                      {ts.timestamp}
                    </span>
                    <span className="tag-chip text-[9px]">{ts.category || 'lore'}</span>
                  </div>
                  <h5 className="font-display font-bold text-sm text-[var(--ink)] group-hover:underline">
                    {ts.title}
                  </h5>
                  <p className="font-editorial italic text-xs text-[var(--ink-soft)] line-clamp-3">
                    {ts.annotation}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Depth Toggles & Contribution Button */}
          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[var(--ink)] pb-3">
            <div className="flex items-center gap-2">
              <span className="meta-ink mr-2 text-xs">read depth →</span>
              {(['casual', 'community', 'deep'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setDepth(d)}
                  data-testid={`depth-${d}`}
                  className={`px-3 py-1 font-mono text-xs uppercase tracking-widest border-2 border-[var(--ink)] transition-colors ${
                    depth === d
                      ? 'bg-[var(--ink)] text-[var(--parchment)]'
                      : 'bg-white hover:bg-[var(--parchment-deep)]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            <button
              onClick={() => setIsContribModalOpen(true)}
              className="brutal-btn acid text-xs font-bold flex items-center gap-1.5"
            >
              <PlusCircle size={14} />
              <span>Submit Track Lore or Theory</span>
            </button>
          </div>

          {/* Depth Content */}
          {depth === 'casual' && (
            <div className="mt-6 font-editorial text-xl leading-relaxed text-[var(--ink-soft)]">
              <p>
                A song that's haunted a generation. {track.lore_count} pieces of lore have been written about it. You can listen and like — but if you stay, you'll learn things that change how you hear it forever.
              </p>
            </div>
          )}

          {depth === 'community' && (
            <div className="mt-6 space-y-4">
              <p className="font-editorial italic text-xl text-[#111111]">notes the community keeps coming back to:</p>
              {lore
                .filter((l) => l.depth === 'community')
                .map((l) => (
                  <Link
                    key={l.id}
                    to={`/lore/${l.id}`}
                    className="brutal-card p-5 block"
                    data-testid={`lore-community-${l.id}`}
                  >
                    <div className="flex items-center justify-between text-xs font-mono mb-1">
                      <span className="meta-ink">by {l.author}</span>
                      <ModerationBadge role={l.author_role || 'Community Contributor'} size="sm" />
                    </div>
                    <div className="font-display font-bold text-lg mt-1">{l.title}</div>
                    <p className="font-editorial italic mt-2 text-[var(--ink-soft)]">{l.excerpt}</p>
                  </Link>
                ))}
              {lore.filter((l) => l.depth === 'community').length === 0 && (
                <p className="meta-ink font-editorial italic">no community notes yet. be the first.</p>
              )}
            </div>
          )}

          {depth === 'deep' && (
            <div className="mt-6 space-y-4">
              <p className="font-editorial italic text-xl text-[#111111]">deep readings · for the second and third listens:</p>
              {lore
                .filter((l) => l.depth === 'deep')
                .map((l) => (
                  <Link
                    key={l.id}
                    to={`/lore/${l.id}`}
                    className="brutal-card p-5 block bg-[var(--parchment-deep)]"
                    data-testid={`lore-deep-${l.id}`}
                  >
                    <div className="flex items-center justify-between text-xs font-mono mb-1">
                      <span className="meta-ink">by {l.author} · DEEP</span>
                      <ModerationBadge role={l.author_role || 'Verified Musicologist'} size="sm" />
                    </div>
                    <div className="font-display font-bold text-xl mt-1">{l.title}</div>
                    <p className="font-editorial italic text-lg mt-2 text-[var(--ink-soft)]">{l.excerpt}</p>
                  </Link>
                ))}
              {lore.filter((l) => l.depth === 'deep').length === 0 && (
                <p className="meta-ink font-editorial italic">no deep entries yet.</p>
              )}
            </div>
          )}

        </div>

        {/* Sidebar: Sample Genealogy & Connected Tracks */}
        <aside className="lg:col-span-4 space-y-6">
          {samples && samples.length > 0 && (
            <div className="brutal-card-static p-5">
              <div className="meta-ink mb-3">sample genealogy</div>
              <div className="space-y-3">
                {samples.map((s) => (
                  <div key={s.id} className="border-l-2 border-[var(--ink)] pl-3">
                    <div className="font-display font-bold text-base">{s.source_artist}</div>
                    <div className="font-editorial italic text-base">
                      {s.source_track} · {s.year}
                    </div>
                    <div className="meta-ink text-[11px] mt-1 text-[var(--ink-mute)]">{s.notes}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="brutal-card-static p-5">
            <div className="meta-ink mb-3 flex items-center gap-2">
              <span>rabbit hole →</span>
              <span className="font-display font-bold text-sm normal-case">connected tracks</span>
            </div>

            <div className="space-y-2">
              {connected_tracks.map((ct) => (
                <Link
                  key={ct.id}
                  to={`/track/${ct.id}`}
                  className="flex items-center gap-3 px-3 py-2 border-2 border-[var(--ink)] hover:bg-[var(--acid)] transition-colors"
                  data-testid={`connected-${ct.id}`}
                >
                  {ct.cover_art_url && (
                    <img
                      src={ct.cover_art_url}
                      alt={ct.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                      className="w-8 h-8 object-cover border border-black shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="font-display font-bold text-sm truncate">{ct.title}</div>
                    <div className="meta-ink text-[10px] truncate">{ct.artist_name}</div>
                  </div>
                  <ArrowRight size={14} className="shrink-0" />
                </Link>
              ))}
              {connected_tracks.length === 0 && (
                <p className="meta-ink text-xs">no public connections yet.</p>
              )}
            </div>

            <Link
              to={`/connections?track=${track.id}`}
              className="brutal-btn !w-full mt-5 justify-center text-xs"
              data-testid="open-map-track"
            >
              open in connection map
            </Link>
          </div>
        </aside>
      </div>

      <SpotifyForkModal
        isOpen={isSpotifyModalOpen}
        onClose={() => setIsSpotifyModalOpen(false)}
        playlistTitle={`Track: ${track.title} - ${artist?.name || track.artist_name}`}
        trackIds={[track.id]}
      />

      <SubmitContributionModal
        isOpen={isContribModalOpen}
        onClose={() => setIsContribModalOpen(false)}
        trackId={track.id}
        defaultTitle={`${track.title} - ${artist?.name || track.artist_name}`}
        onSuccess={() => {
          api.getTrack(track.id).then(setData).catch(console.error);
        }}
      />
    </div>
  );
};


export default TrackPage;
