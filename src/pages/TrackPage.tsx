import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../components/ToastContext';
import { useConfirm } from '../components/ConfirmContext';
import { Track, Album, Artist, Sample, LoreEntry, TimestampAnnotation } from '../types';
import { SaveButton } from '../components/SaveButton';
import { SubmitContributionModal } from '../components/SubmitContributionModal';
import { ModerationBadge } from '../components/ModerationBadge';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';
import { CitationEvidenceModal } from '../components/CitationEvidenceModal';
import { usePlayer } from '../lib/player';

export const TrackPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showError, showSuccess } = useToast();
  const { playTrack, currentTrack, isPlaying, togglePlay } = usePlayer();
  const confirm = useConfirm();

  const [isContribModalOpen, setIsContribModalOpen] = useState(false);
  const [isCitationModalOpen, setIsCitationModalOpen] = useState(false);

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
        setError('Track node could not be retrieved from the catalog.');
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
      <div id="track-page-skeleton" className="max-w-[1480px] mx-auto px-4 sm:px-6 py-12 space-y-12">
        <BrutalSkeleton.Hero hasMedia={true} />
        <div className="grid lg:grid-cols-12 gap-8 pt-4">
          <div className="lg:col-span-8 space-y-6">
            <BrutalSkeleton.Article />
          </div>
          <div className="lg:col-span-4 space-y-6">
            <BrutalSkeleton.Card mediaAspect="square" lines={3} />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div id="track-not-found" className="max-w-[1480px] mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="brutal-card-static p-12 bg-white max-w-xl mx-auto space-y-4">
          <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold">UNMAPPED RECORD</span>
          <h2 className="font-display font-black text-3xl uppercase text-[var(--ink)]">Track Node Not Located</h2>
          <p className="font-editorial italic text-lg text-[var(--ink-soft)]">
            The requested audio entry could not be located in the archival catalog.
          </p>
          <div className="pt-4 flex justify-center gap-3">
            <Link to="/explore" className="brutal-btn invert">
              <span>RETURN TO EXPLORE</span>
            </Link>
            <Link to="/connections" className="brutal-btn acid">
              <span>GRAPH MAP</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const track = (data?.track || {
    id: id || 'unknown',
    title: 'Track',
    artist_name: 'Artist',
    duration: '03:30',
    album_id: 'alb-1',
    artist_id: 'art-1',
    duration_seconds: 210,
    lore_count: 0
  }) as Track;

  const album = data?.album || null;
  const artist = data?.artist || null;
  const samples = Array.isArray(data?.samples) ? data.samples : [];
  const lore = Array.isArray(data?.lore) ? data.lore : [];
  const connected_tracks = Array.isArray(data?.connected_tracks) ? data.connected_tracks : [];
  const trackIndex = album?.tracks ? album.tracks.indexOf(track.id) : -1;

  const isThisPlaying = isPlaying && currentTrack?.id === track.id;

  const handleSaveTitle = async () => {
    setBusy(true);
    try {
      const updated = await api.updateTrack(track.id, { title: editTitle });
      setData((prev) => (prev ? { ...prev, track: updated } : null));
      setEditing(false);
      showSuccess('Track title updated.');
    } catch (err) {
      console.error(err);
      showError('Failed to update track title.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (busy) return;
    const ok = await confirm({
      title: 'Delete Track Entry?',
      message: `Are you sure you want to delete "${track.title}"? This action cannot be undone.`,
      confirmText: 'Delete Track',
      isDangerous: true
    });
    if (!ok) return;

    setBusy(true);
    try {
      await api.deleteTrack(track.id);
      showSuccess('Track deleted.');
      if (album) {
        navigate(`/album/${album.id}`);
      } else {
        navigate('/explore');
      }
    } catch (err: any) {
      console.error(err);
      showError(err.message || 'Failed to delete track.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div id="track-page-container" className="max-w-[1480px] mx-auto px-4 sm:px-6 py-8 space-y-12 pb-24">
      {/* Top Archival Breadcrumbs */}
      <div id="track-breadcrumbs" className="flex items-center gap-2 font-mono text-xs text-[var(--ink-mute)] border-b-2 border-[var(--ink)] pb-3">
        <Link to="/explore" className="hover:underline uppercase font-bold text-[var(--ink)]">
          ARCHIVE INDEX
        </Link>
        <span>/</span>
        {artist && (
          <>
            <Link to={`/artist/${artist.id}`} className="hover:underline uppercase text-[var(--ink)]">
              {artist.name}
            </Link>
            <span>/</span>
          </>
        )}
        {album && (
          <>
            <Link to={`/album/${album.id}`} className="hover:underline uppercase text-[var(--ink)]">
              {album.title}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="uppercase text-[var(--hyperpop)] font-bold">{track.title}</span>
      </div>

      {/* Main Track Master Hero Section */}
      <section id="track-hero" className="brutal-card-static p-6 sm:p-10 bg-white relative overflow-hidden grain">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="flex flex-wrap items-center gap-2" data-testid="track-page-meta">
              <span className="tag-chip bg-[var(--acid)] text-black font-bold uppercase">
                CANONICAL TRACK RECORD · {trackIndex >= 0 ? `TRACK ${String(trackIndex + 1).padStart(2, '0')}` : 'SINGLE'}
              </span>
              {track.genre && (
                <span className="tag-chip bg-[var(--parchment-deep)] text-[var(--ink)] font-mono text-xs uppercase font-bold">
                  GENRE: {track.genre}
                </span>
              )}
              <span className="meta-ink text-xs">
                AUDIO MASTER ID: {track.id}
              </span>
            </div>

            <div className="space-y-2">
              <h1 className="font-display font-black text-4xl sm:text-6xl md:text-7xl uppercase tracking-tighter leading-none text-[var(--ink)]">
                {track.title}
              </h1>

              <div className="flex flex-wrap items-center gap-3 pt-2 text-base sm:text-xl font-editorial italic text-[var(--ink-soft)]">
                {artist && (
                  <Link to={`/artist/${artist.id}`} className="font-bold text-[var(--ink)] hover:underline uppercase not-italic font-display">
                    {artist.name}
                  </Link>
                )}
                {album && (
                  <>
                    <span>·</span>
                    <Link to={`/album/${album.id}`} className="hover:underline text-[var(--hyperpop)]">
                      {album.title} ({album.year || 'CANON'})
                    </Link>
                  </>
                )}
                <span>·</span>
                <span className="font-mono text-xs font-bold not-italic text-[var(--ink-mute)]">
                  {track.duration || '03:45'}
                </span>
              </div>
            </div>

            {/* Controls Bar */}
            <div className="flex flex-wrap items-center gap-3 pt-4 border-t-2 border-[var(--ink)]/20">
              <button
                onClick={() => {
                  if (isThisPlaying) {
                    togglePlay();
                  } else {
                    playTrack(track, [track, ...connected_tracks]);
                  }
                }}
                className="brutal-btn acid font-mono font-bold text-xs uppercase"
              >
                <span>{isThisPlaying ? 'PAUSE AUDIO' : 'PLAY MASTER TRACK'}</span>
              </button>

              {user && (
                <SaveButton
                  type="track"
                  id={track.id}
                  isSaved={(user.saved_track_ids || []).includes(track.id)}
                />
              )}

              <button
                className="brutal-btn sm invert font-mono font-bold text-xs uppercase"
                onClick={() => setEditing(!editing)}
                disabled={busy}
                data-testid="edit-track"
              >
                <span>{editing ? 'CANCEL EDIT' : 'EDIT RECORD'}</span>
              </button>

              <button
                className="brutal-btn sm danger font-mono font-bold text-xs uppercase"
                onClick={handleDelete}
                disabled={busy}
                data-testid="delete-track"
              >
                <span>DELETE RECORD</span>
              </button>
            </div>

            {editing && (
              <div className="space-y-3 bg-[var(--parchment-deep)] p-5 border-2 border-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)]">
                <div>
                  <label className="meta-ink text-xs block mb-1 font-bold">TRACK TITLE</label>
                  <input
                    className="brutal-input text-black uppercase"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                  />
                </div>
                <button
                  className="brutal-btn acid text-xs uppercase font-mono font-bold"
                  onClick={handleSaveTitle}
                  disabled={busy}
                >
                  <span>{busy ? 'SAVING...' : 'SAVE TITLE'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Right Album / Track Artwork Box */}
          <div className="lg:col-span-4 flex justify-center lg:justify-end">
            <div className="w-full max-w-sm aspect-square border-2 border-[var(--ink)] shadow-[6px_6px_0px_0px_var(--ink)] overflow-hidden bg-[var(--parchment-deep)] relative">
              {track.cover_art_url || album?.cover_art_url ? (
                <img
                  src={track.cover_art_url || album?.cover_art_url}
                  alt={track.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col justify-between p-6 bg-[var(--ink)] text-[var(--parchment)]">
                  <span className="meta font-bold text-[var(--acid)] uppercase">ARCHIVAL TRACK STEM</span>
                  <span className="font-display font-black text-3xl uppercase tracking-tighter text-white">
                    {track.title}
                  </span>
                  <span className="meta-ink text-xs text-[var(--parchment-deep)] uppercase">
                    {artist?.name || track.artist_name}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Key Lyric / Editorial Context Banner */}
      {track.key_line && (
        <section id="track-key-line" className="brutal-card-static p-6 sm:p-8 bg-[var(--acid)] text-[var(--ink)] space-y-3">
          <span className="tag-chip bg-[var(--ink)] text-[var(--acid)] font-bold text-[10px] uppercase">
            KEY LYRIC & EDITORIAL THESIS
          </span>
          <p className="font-editorial italic text-2xl sm:text-4xl leading-tight font-black">
            "{track.key_line}"
          </p>
          <div className="flex items-center justify-between pt-2 border-t border-[var(--ink)]/30 text-xs font-mono font-bold">
            <span>KEY LINE FROM CANON RECORDING</span>
            <span>{artist?.name || track.artist_name}</span>
          </div>
        </section>
      )}

      {/* Production, Studio & Gear Dossier */}
      <section id="track-production-dossier" className="brutal-card-static p-6 sm:p-8 bg-white space-y-6">
        <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
          <div>
            <div className="meta-ink mb-1">ARCHIVAL PRODUCTION CREDITS</div>
            <h2 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight">
              STUDIO ARCHITECTURE & GEAR
            </h2>
          </div>
          <button
            onClick={() => setIsCitationModalOpen(true)}
            className="brutal-btn invert text-xs font-mono font-bold uppercase shrink-0"
          >
            <span>PRIMARY SOURCES</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 font-mono text-xs">
          <div className="p-4 bg-[var(--parchment-deep)] border-2 border-[var(--ink)] space-y-2">
            <span className="meta-ink font-bold block text-[10px]">PRIMARY PRODUCERS</span>
            <p className="font-display font-bold text-base uppercase text-[var(--ink)]">
              {(track as any).producers || artist?.name || track.artist_name}
            </p>
            <span className="text-[10px] text-[var(--ink-mute)]">CREDITED IN MASTER LOGS</span>
          </div>

          <div className="p-4 bg-[var(--parchment-deep)] border-2 border-[var(--ink)] space-y-2">
            <span className="meta-ink font-bold block text-[10px]">RECORDING STUDIO</span>
            <p className="font-display font-bold text-base uppercase text-[var(--ink)]">
              {(track as any).studio || 'CANONICAL STUDIO SESSION'}
            </p>
            <span className="text-[10px] text-[var(--ink-mute)]">ANALOG MULTI-TRACK</span>
          </div>

          <div className="p-4 bg-[var(--parchment-deep)] border-2 border-[var(--ink)] space-y-2">
            <span className="meta-ink font-bold block text-[10px]">EQUIPMENT & SAMPLERS</span>
            <p className="font-display font-bold text-base uppercase text-[var(--ink)]">
              {(track as any).equipment || 'MPC2000XL · SP-1200 · REEL-TO-REEL'}
            </p>
            <span className="text-[10px] text-[var(--ink-mute)]">HARDWARE SAMPLING CHAIN</span>
          </div>

          <div className="p-4 bg-[var(--parchment-deep)] border-2 border-[var(--ink)] space-y-2">
            <span className="meta-ink font-bold block text-[10px]">KEY SIGNATURE & TEMPO</span>
            <p className="font-display font-bold text-base uppercase text-[var(--ink)]">
              {(track as any).bpm ? `${(track as any).bpm} BPM` : '92 BPM'} · {(track as any).key_signature || 'C MINOR'}
            </p>
            <span className="text-[10px] text-[var(--ink-mute)]">SONIC CHARACTERISTICS</span>
          </div>
        </div>
      </section>

      {/* Close Reading Stems & Timestamp Annotations */}
      <section id="track-close-reading" className="brutal-card-static p-6 sm:p-8 bg-white space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b-2 border-[var(--ink)] pb-3">
          <div>
            <div className="meta-ink mb-1">CLOSE READING & STEM BREAKDOWN</div>
            <h2 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight">
              TIMESTAMPED ANNOTATIONS & STEMS
            </h2>
          </div>

          <button
            onClick={handleGenerateStems}
            disabled={loadingStems}
            className="brutal-btn acid text-xs font-mono font-bold uppercase shrink-0"
          >
            <span>{loadingStems ? 'ANALYZING STEMS...' : 'RUN CLOSE READING ANALYSIS'}</span>
          </button>
        </div>

        {stemsData?.stems_summary && (
          <div className="p-5 bg-[var(--parchment)] border-2 border-[var(--ink)] space-y-2">
            <span className="meta-ink text-xs font-bold block">MUSICOLOGICAL CLOSE READING SUMMARY:</span>
            <p className="font-editorial italic text-lg leading-relaxed text-[var(--ink-soft)]">
              {stemsData.stems_summary}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(stemsData?.timestamps || []).map((ts) => (
            <div
              key={ts.id}
              className="brutal-card p-4 space-y-2 bg-white cursor-pointer group hover:translate-x-[2px] transition-transform"
            >
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="tag-chip font-bold bg-[var(--ink)] text-[var(--acid)] text-[10px]">
                  {ts.timestamp}
                </span>
                <span className="tag-chip text-[9px] bg-[var(--parchment-deep)] uppercase">{ts.category || 'ANALYSIS'}</span>
              </div>
              <h3 className="font-display font-bold text-base text-[var(--ink)] uppercase group-hover:underline">
                {ts.title}
              </h3>
              <p className="font-editorial italic text-sm text-[var(--ink-soft)] line-clamp-3">
                {ts.annotation}
              </p>
            </div>
          ))}
          {(!stemsData?.timestamps || stemsData.timestamps.length === 0) && (
            <div className="col-span-full p-6 text-center bg-[var(--parchment-deep)] border-2 border-[var(--ink)]">
              <p className="font-editorial italic text-base text-[var(--ink-soft)]">
                No stem timestamp annotations recorded yet. Click "Run Close Reading Analysis" above to generate musicological breakdown.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Main Grid: Sample DNA & Lore / Depth Tabs */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Depth Toggles & Lore Entries */}
        <div className="lg:col-span-8 space-y-8">
          {/* Depth Toggles Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
            <div>
              <div className="meta-ink mb-1">EDITORIAL CRITICISM & CITATIONS</div>
              <h2 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight">
                READING DEPTH DOSSIERS
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {(['casual', 'community', 'deep'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setDepth(d)}
                  data-testid={`depth-${d}`}
                  className={`px-4 py-2 font-mono text-xs uppercase font-bold border-2 transition-all ${
                    depth === d
                      ? 'bg-[var(--ink)] text-white border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]'
                      : 'bg-white text-[var(--ink)] border-[var(--ink)] hover:bg-[var(--parchment-deep)]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Depth Views */}
          {depth === 'casual' && (
            <div className="brutal-card-static p-6 bg-white space-y-4">
              <span className="tag-chip bg-[var(--acid)] text-black font-bold text-xs uppercase">
                OVERVIEW READING
              </span>
              <p className="font-editorial text-xl sm:text-2xl leading-relaxed text-[var(--ink)] dropcap">
                "{track.title}" represents a landmark recording in {artist?.name || track.artist_name}'s canon. cataloged with {track.lore_count || lore.length} community and expert dossiers, this composition connects deep sample lineage with precision vocal performance and analog mixing history.
              </p>
            </div>
          )}

          {depth === 'community' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-2">
                <span className="meta-ink font-bold text-xs uppercase">COMMUNITY CITATIONS & OBSERVATIONS</span>
                <span className="tag-chip bg-[var(--parchment-deep)] text-xs font-mono font-bold">
                  {lore.filter((l) => l.depth === 'community').length} DOSSIERS
                </span>
              </div>

              {lore
                .filter((l) => l.depth === 'community')
                .map((l) => (
                  <Link
                    key={l.id}
                    to={`/lore/${l.id}`}
                    className="brutal-card p-6 block bg-white group hover:translate-x-[2px] transition-transform space-y-3"
                    data-testid={`lore-community-${l.id}`}
                  >
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="meta-ink">BY @{(l.author_handle || l.author || 'ARCHIVIST').toUpperCase()}</span>
                      <ModerationBadge role={l.author_role || 'Community Contributor'} size="sm" />
                    </div>
                    <h3 className="font-display font-black text-xl uppercase group-hover:underline text-[var(--ink)]">
                      {l.title}
                    </h3>
                    <p className="font-editorial italic text-base text-[var(--ink-soft)] leading-relaxed line-clamp-3">
                      {l.excerpt}
                    </p>
                  </Link>
                ))}

              {lore.filter((l) => l.depth === 'community').length === 0 && (
                <div className="brutal-card-static p-6 text-center bg-white space-y-2">
                  <p className="font-editorial italic text-base text-[var(--ink-soft)]">
                    No community notes recorded yet for this track. Be the first archivist to submit.
                  </p>
                </div>
              )}
            </div>
          )}

          {depth === 'deep' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-2">
                <span className="meta-ink font-bold text-xs uppercase">MUSICOLOGICAL DEEP READINGS</span>
                <span className="tag-chip bg-[var(--hyperpop)] text-white text-xs font-mono font-bold">
                  {lore.filter((l) => l.depth === 'deep').length} EXPERT DOSSIERS
                </span>
              </div>

              {lore
                .filter((l) => l.depth === 'deep')
                .map((l) => (
                  <Link
                    key={l.id}
                    to={`/lore/${l.id}`}
                    className="brutal-card p-6 block bg-[var(--parchment-deep)] group hover:translate-x-[2px] transition-transform space-y-3"
                    data-testid={`lore-deep-${l.id}`}
                  >
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="meta-ink">BY @{(l.author_handle || l.author || 'ARCHIVIST').toUpperCase()} · DEEP</span>
                      <ModerationBadge role={l.author_role || 'Verified Musicologist'} size="sm" />
                    </div>
                    <h3 className="font-display font-black text-xl uppercase group-hover:underline text-[var(--ink)]">
                      {l.title}
                    </h3>
                    <p className="font-editorial italic text-lg text-[var(--ink-soft)] leading-relaxed">
                      {l.excerpt}
                    </p>
                  </Link>
                ))}

              {lore.filter((l) => l.depth === 'deep').length === 0 && (
                <div className="brutal-card-static p-6 text-center bg-white">
                  <p className="font-editorial italic text-base text-[var(--ink-soft)]">
                    No musicological deep readings recorded yet for this track.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Action to Submit Lore */}
          <div className="pt-2">
            <button
              onClick={() => setIsContribModalOpen(true)}
              className="brutal-btn acid font-mono font-bold text-xs uppercase w-full py-3"
            >
              <span>SUBMIT TRACK LORE OR CONTESTED THEORY</span>
            </button>
          </div>
        </div>

        {/* Right Column: Sample Genealogy & Connected Audio Nodes */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Sample DNA Box */}
          <div className="brutal-card-static p-6 bg-white space-y-4">
            <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-2">
              <span className="meta-ink font-bold text-xs uppercase">SAMPLE DNA & GENEALOGY</span>
              <span className="tag-chip bg-[var(--acid)] text-black font-bold text-[9px]">
                {samples.length} SAMPLES
              </span>
            </div>

            {samples.length > 0 ? (
              <div className="space-y-4">
                {samples.map((s) => (
                  <div key={s.id} className="p-3 bg-[var(--parchment-deep)] border-2 border-[var(--ink)] space-y-1">
                    <span className="tag-chip text-[9px] bg-[var(--ink)] text-white font-bold uppercase">
                      SAMPLE SOURCE
                    </span>
                    <h4 className="font-display font-bold text-base text-[var(--ink)] uppercase">
                      {s.source_track}
                    </h4>
                    <p className="font-editorial italic text-sm text-[var(--ink-soft)]">
                      {s.source_artist} · {s.year || 'CANON'}
                    </p>
                    {s.notes && (
                      <p className="font-mono text-[11px] text-[var(--ink-mute)] pt-1 border-t border-[var(--ink)]/15">
                        {s.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="font-editorial italic text-sm text-[var(--ink-soft)]">
                No direct sample chops cataloged for this recording yet.
              </p>
            )}

            <Link
              to={`/connections?track=${track.id}`}
              className="brutal-btn invert w-full text-center block text-xs font-mono font-bold uppercase"
              data-testid="open-map-track"
            >
              <span>EXPLORE SAMPLE GRAPH MAP</span>
            </Link>
          </div>

          {/* Connected Audio Nodes / Rabbit Hole */}
          <div className="brutal-card-static p-6 bg-white space-y-4">
            <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-2">
              <span className="meta-ink font-bold text-xs uppercase">RABBIT HOLE CONNECTIONS</span>
              <span className="tag-chip bg-[var(--hyperpop)] text-white text-[9px] font-bold">
                AUDIO NODES
              </span>
            </div>

            <div className="space-y-3">
              {connected_tracks.map((ct) => (
                <Link
                  key={ct.id}
                  to={`/track/${ct.id}`}
                  className="flex items-center gap-3 p-3 border-2 border-[var(--ink)] bg-white hover:bg-[var(--acid)] transition-colors group"
                  data-testid={`connected-${ct.id}`}
                >
                  {ct.cover_art_url ? (
                    <img
                      src={ct.cover_art_url}
                      alt={ct.title}
                      className="w-10 h-10 border-2 border-[var(--ink)] object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 bg-[var(--parchment-deep)] border-2 border-[var(--ink)] flex items-center justify-center font-mono font-bold text-xs shrink-0">
                      [TRK]
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h5 className="font-display font-bold text-sm uppercase truncate text-[var(--ink)]">
                      {ct.title}
                    </h5>
                    <span className="meta-ink text-[10px] block truncate">
                      {ct.artist_name}
                    </span>
                  </div>
                  <span className="font-mono text-sm font-bold text-[var(--ink)] shrink-0">→</span>
                </Link>
              ))}

              {connected_tracks.length === 0 && (
                <p className="font-editorial italic text-sm text-[var(--ink-soft)]">
                  No public connections linked yet.
                </p>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Story Paths & Related Exploration - Zero Dead Ends */}
      <section id="track-story-paths" className="brutal-card-static p-8 bg-white space-y-6">
        <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
          <div>
            <div className="meta-ink mb-1">ARCHIVAL STORY PATHS</div>
            <h3 className="font-display font-black text-2xl uppercase">CONTINUE EXPLORATION</h3>
          </div>
          <span className="tag-chip bg-[var(--acid)] text-black font-bold text-xs">NO DEAD ENDS</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {artist && (
            <Link
              to={`/artist/${artist.id}`}
              className="brutal-card p-5 block hover:translate-x-[2px] transition-transform space-y-2 bg-white"
            >
              <span className="tag-chip bg-[var(--parchment-deep)] text-[9px] uppercase font-bold">ARTIST UNIVERSE</span>
              <h4 className="font-display font-black text-lg uppercase">{artist.name}</h4>
              <p className="font-editorial italic text-xs text-[var(--ink-soft)]">Explore full discography and biographical canon.</p>
            </Link>
          )}

          {album && (
            <Link
              to={`/album/${album.id}`}
              className="brutal-card p-5 block hover:translate-x-[2px] transition-transform space-y-2 bg-white"
            >
              <span className="tag-chip bg-[var(--hyperpop)] text-white text-[9px] uppercase font-bold">ALBUM UNIVERSE</span>
              <h4 className="font-display font-black text-lg uppercase">{album.title}</h4>
              <p className="font-editorial italic text-xs text-[var(--ink-soft)]">Return to the complete album master exhibition.</p>
            </Link>
          )}

          <Link
            to={`/connections?track=${track.id}`}
            className="brutal-card p-5 block hover:translate-x-[2px] transition-transform space-y-2 bg-white"
          >
            <span className="tag-chip bg-[var(--acid)] text-black text-[9px] uppercase font-bold">KNOWLEDGE GRAPH</span>
            <h4 className="font-display font-black text-lg uppercase">SAMPLE LINEAGE MAP</h4>
            <p className="font-editorial italic text-xs text-[var(--ink-soft)]">Visualize sample chops and producer connections.</p>
          </Link>
        </div>
      </section>

      {/* Modals */}
      <CitationEvidenceModal
        entityType="track"
        entityId={track.id}
        isOpen={isCitationModalOpen}
        onClose={() => setIsCitationModalOpen(false)}
        title={`Primary Evidence for ${track.title}`}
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
