import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../components/ToastContext';
import { useConfirm } from '../components/ConfirmContext';
import { usePlayer } from '../lib/player';
import { Album, Artist, Track, LoreEntry, Theory, Transition } from '../types';
import { SaveButton } from '../components/SaveButton';
import { SubmitContributionModal } from '../components/SubmitContributionModal';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';

export const AlbumUniverse: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showError, showSuccess } = useToast();
  const { playTrack, currentTrack, isPlaying, togglePlay } = usePlayer();
  const confirm = useConfirm();
  const [isContribModalOpen, setIsContribModalOpen] = useState(false);

  const [data, setData] = useState<{
    album: Album;
    artist: Artist;
    tracks: Track[];
    lore: LoreEntry[];
    theories: Theory[];
    transitions: Transition[];
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ title: '', universe_tagline: '' });
  const [forkStatus, setForkStatus] = useState<string | null>(null);
  const [forking, setForking] = useState(false);

  const handleForkAlbumToMyWorld = async () => {
    if (!data || !data.tracks || data.tracks.length === 0) return;
    setForking(true);
    try {
      await api.createCollection({
        title: `${data.album.title} (Forked)`,
        note: `Forked album universe by ${data.artist?.name || data.album.artist_name || 'artist'} with ${data.tracks.length} tracks`,
        item_ids: data.tracks.map((t) => t.id)
      });
      setForkStatus(`Successfully forked ${data.tracks.length} songs to My World!`);
      setTimeout(() => setForkStatus(null), 4000);
    } catch (err) {
      console.error(err);
      setForkStatus('Failed to fork album songs.');
      setTimeout(() => setForkStatus(null), 4000);
    } finally {
      setForking(false);
    }
  };

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getAlbum(id)
      .then((res) => {
        if (!res) {
          setData(null);
          return;
        }
        const albumObj = res.album || (res.title ? res : null);
        if (!albumObj) {
          setData(null);
          return;
        }
        const artistObj = res.artist || {
          id: albumObj.artist_id || 'art-unknown',
          name: albumObj.artist_name || 'Unknown Artist',
          scene: 'Global Music',
          era: 'Contemporary',
          tagline: '',
          bio: '',
          image_url: albumObj.cover_art_url
        };
        setData({
          album: albumObj,
          artist: artistObj,
          tracks: Array.isArray(res.tracks) ? res.tracks : [],
          lore: Array.isArray(res.lore) ? res.lore : [],
          theories: Array.isArray(res.theories) ? res.theories : [],
          transitions: Array.isArray(res.transitions) ? res.transitions : []
        });
        setForm({
          title: albumObj.title || '',
          universe_tagline: albumObj.universe_tagline || ''
        });
      })
      .catch((err) => {
        console.error(err);
        setData(null);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div id="album-universe-skeleton" className="max-w-[1480px] mx-auto px-4 sm:px-6 py-12 space-y-12">
        <BrutalSkeleton.Hero hasMedia={true} />
        <div className="grid lg:grid-cols-12 gap-8 pt-4">
          <div className="lg:col-span-7 space-y-3">
            <BrutalSkeleton.Block className="h-6 w-32 mb-4" />
            <BrutalSkeleton.TableRow cols={4} />
            <BrutalSkeleton.TableRow cols={4} />
            <BrutalSkeleton.TableRow cols={4} />
          </div>
          <div className="lg:col-span-5 space-y-4">
            <BrutalSkeleton.Block className="h-6 w-32 mb-4" />
            <BrutalSkeleton.Card mediaAspect="none" lines={2} />
            <BrutalSkeleton.Card mediaAspect="none" lines={2} />
          </div>
        </div>
      </div>
    );
  }

  if (!data || !data.album) {
    return (
      <div id="album-not-found" className="max-w-[1480px] mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="brutal-card-static p-12 bg-white max-w-xl mx-auto space-y-4">
          <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold">UNMAPPED RECORD</span>
          <h2 className="font-display font-black text-3xl uppercase text-[var(--ink)]">Album Universe Not Located</h2>
          <p className="font-editorial italic text-lg text-[var(--ink-soft)]">
            The requested album universe could not be located in our institutional catalog database.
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

  const { album, artist, tracks, lore, theories, transitions } = data;

  const handleSave = async () => {
    setBusy(true);
    try {
      const updated = await api.updateAlbum(album.id, form);
      setData((prev) => (prev ? { ...prev, album: updated } : null));
      setEditing(false);
      showSuccess('Album details updated.');
    } catch (err) {
      console.error(err);
      showError('Failed to update album.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (busy) return;
    const ok = await confirm({
      title: 'Delete Album Universe?',
      message: `Are you sure you want to delete "${album.title}"? This action cannot be undone.`,
      confirmText: 'Delete Album',
      isDangerous: true
    });
    if (!ok) return;

    setBusy(true);
    try {
      await api.deleteAlbum(album.id);
      showSuccess('Album deleted.');
      navigate('/explore');
    } catch (err: any) {
      console.error(err);
      showError(err.message || 'Failed to delete album.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div id="album-universe-container" className="max-w-[1480px] mx-auto px-4 sm:px-6 py-8 space-y-12 pb-16">
      {/* Top Archival Breadcrumbs */}
      <div id="album-breadcrumbs" className="flex items-center gap-2 font-mono text-xs text-[var(--ink-mute)] border-b-2 border-[var(--ink)] pb-3">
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
        <span className="uppercase text-[var(--hyperpop)] font-bold">{album.title}</span>
      </div>

      {/* Main Exhibition Hero Section */}
      <section id="album-hero" className="brutal-card-static p-6 sm:p-10 bg-white relative overflow-hidden grain">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left Metadata & Title Column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-center gap-2" data-testid="album-universe-meta">
              <span className="tag-chip bg-[var(--acid)] text-black font-bold uppercase">
                EXHIBITION RECORD · {album.year || 'CANON'}
              </span>
              {artist && (
                <Link
                  to={`/artist/${artist.id}`}
                  className="tag-chip bg-[var(--parchment-deep)] text-[var(--ink)] font-mono text-xs uppercase font-bold hover:bg-[var(--ink)] hover:text-white transition-colors"
                >
                  ARTIST: {artist.name}
                </Link>
              )}
              <span className="meta-ink text-xs">
                MASTER RECORD ID: {album.id}
              </span>
            </div>

            {/* Quick Action Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {user && (
                <SaveButton
                  type="album"
                  id={album.id}
                  isSaved={(user.saved_album_ids || []).includes(album.id)}
                />
              )}
              <button
                className="brutal-btn sm invert font-mono font-bold text-xs uppercase"
                onClick={() => setEditing(!editing)}
                disabled={busy}
                data-testid="edit-album"
              >
                <span>{editing ? 'CANCEL EDIT' : 'EDIT RECORD'}</span>
              </button>
              <button
                className="brutal-btn sm danger font-mono font-bold text-xs uppercase"
                onClick={handleDelete}
                disabled={busy}
                data-testid="delete-album"
              >
                <span>DELETE RECORD</span>
              </button>
            </div>

            {editing ? (
              <div className="space-y-3 bg-[var(--parchment-deep)] p-5 border-2 border-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)]">
                <div>
                  <label className="meta-ink text-xs block mb-1 font-bold">ALBUM TITLE</label>
                  <input
                    className="brutal-input text-black uppercase"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="meta-ink text-xs block mb-1 font-bold">UNIVERSE TAGLINE</label>
                  <input
                    className="brutal-input text-black"
                    value={form.universe_tagline}
                    onChange={(e) => setForm({ ...form, universe_tagline: e.target.value })}
                  />
                </div>
                <button
                  className="brutal-btn acid text-xs uppercase font-mono font-bold"
                  onClick={handleSave}
                  disabled={busy}
                  data-testid="save-album"
                >
                  <span>{busy ? 'SAVING...' : 'SAVE CHANGES'}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <h1 className="font-display font-black text-4xl sm:text-6xl md:text-7xl uppercase tracking-tighter leading-none text-[var(--ink)]">
                  {album.title}
                </h1>
                {album.universe_tagline && (
                  <p className="font-editorial italic text-2xl sm:text-3xl text-[var(--hyperpop)] max-w-2xl leading-snug">
                    "{album.universe_tagline}"
                  </p>
                )}
              </div>
            )}

            {/* Motifs & Cultural Flags */}
            {album.motifs && album.motifs.length > 0 && (
              <div className="space-y-2 pt-2 border-t-2 border-[var(--ink)]/15">
                <span className="meta-ink font-bold text-xs">SONIC & CONCEPTUAL MOTIFS:</span>
                <div className="flex flex-wrap gap-2">
                  {album.motifs.map((motif, idx) => (
                    <span key={`motif-${idx}`} className="tag-chip bg-[var(--parchment-deep)] text-xs font-mono font-bold uppercase">
                      {motif}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Navigation & Knowledge Graph Links */}
            <div className="flex flex-wrap gap-3 pt-4 border-t-2 border-[var(--ink)]/20">
              <Link
                to={`/connections?album=${album.id}`}
                className="brutal-btn acid font-mono font-bold text-xs uppercase"
              >
                <span>EXPLORE SAMPLE GRAPH MAP</span>
              </Link>
              <button
                onClick={() => setIsContribModalOpen(true)}
                className="brutal-btn invert font-mono font-bold text-xs uppercase"
              >
                <span>SUBMIT LORE / THEORY</span>
              </button>
            </div>
          </div>

          {/* Right Album Artwork Display Frame */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div
              className="w-full max-w-md aspect-square relative border-2 border-[var(--ink)] shadow-[6px_6px_0px_0px_var(--ink)] overflow-hidden bg-[var(--parchment-deep)]"
              style={{ background: album.color || '#111' }}
            >
              {album.cover_art_url ? (
                <img
                  src={album.cover_art_url}
                  alt={album.title}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col justify-between p-8 text-[var(--parchment)]">
                  <span className="meta font-bold text-[var(--acid)] uppercase">ARCHIVAL MASTER RECORD</span>
                  <span className="font-display font-black text-4xl uppercase tracking-tighter text-white">
                    {album.title}
                  </span>
                  <span className="meta-ink text-xs text-[var(--parchment-deep)] uppercase">
                    {artist?.name || album.artist_name || 'UNKNOWN ARTIST'} · {album.year}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Cultural Context & Exhibition Note */}
      <section id="album-exhibition-note" className="brutal-card-static p-6 sm:p-8 bg-white space-y-4">
        <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
          <span className="meta-ink font-bold">CULTURAL & HISTORICAL EXHIBITION STATEMENT</span>
          <span className="tag-chip bg-[var(--acid)] text-black font-bold text-xs">
            CANONICAL RECORD
          </span>
        </div>
        <p className="editorial-prose font-editorial text-xl sm:text-2xl leading-relaxed text-[var(--ink)] dropcap">
          {album.title} stands as a pivotal monument within {artist?.name || album.artist_name || 'the catalog'}'s discography. Released in {album.year || 'canon'}, this work established a distinct visual and sonic language that influenced contemporary production techniques, sample chopping practices, and narrative storytelling across the underground landscape.
        </p>
      </section>

      {/* Tracklist Section - The Explorable Archive */}
      <section id="album-tracklist" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <div>
            <div className="meta-ink mb-1">INHABITABLE WORLD · TRACKLIST ARCHIVE</div>
            <h2 className="font-display font-black text-3xl sm:text-4xl uppercase tracking-tight">
              AUDIO CANON ({tracks.length} TRACKS)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {tracks.length > 0 && (
              <>
                <button
                  onClick={() => playTrack(tracks[0], tracks)}
                  className="brutal-btn acid font-mono font-bold text-xs uppercase"
                >
                  <span>PLAY ENTIRE ALBUM</span>
                </button>

                <button
                  onClick={handleForkAlbumToMyWorld}
                  disabled={forking}
                  className="brutal-btn invert font-mono font-bold text-xs uppercase"
                  title="Fork all album songs into a My World collection"
                >
                  <span>{forking ? 'FORKING...' : `FORK TO MY WORLD (${tracks.length})`}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {forkStatus && (
          <div className="p-3 bg-[var(--acid)] text-[var(--ink)] font-mono text-xs font-bold border-2 border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] flex items-center justify-between">
            <span>{forkStatus}</span>
            <Link to="/my-world" className="underline hover:opacity-80 uppercase">VIEW IN MY WORLD →</Link>
          </div>
        )}

        <div className="brutal-card-static divide-y-2 divide-[var(--ink)] overflow-hidden bg-white">
          {(tracks || [])
            .filter((t) => {
              if (!t || !t.title) return false;
              const titleLower = t.title.toLowerCase();
              const NOISE_KEYWORDS = ['lofi beats', 'soundscape', 'sleep sounds', 'white noise', 'rain sounds', 'relaxing sounds', 'lullaby'];
              return !NOISE_KEYWORDS.some((kw) => titleLower.includes(kw));
            })
            .map((t, idx) => {
              const isThisPlaying = isPlaying && currentTrack?.id === t.id;
              const isGenericKeyLine =
                !t.key_line ||
                ['hip-hop/rap', 'pop', 'live track', 'track from album', 'single / release', 'rock', 'r&b', 'indie', 'jazz'].includes(
                  t.key_line.toLowerCase()
                );

              return (
                <div
                  key={t.id || `trk-${idx}`}
                  className="flex items-center justify-between p-4 hover:bg-[var(--parchment)] transition-colors gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <button
                      onClick={() => {
                        if (currentTrack?.id === t.id) {
                          togglePlay();
                        } else {
                          playTrack(t, tracks);
                        }
                      }}
                      className="brutal-btn sm acid font-mono font-bold text-xs shrink-0"
                      title="Play Track"
                    >
                      <span>{isThisPlaying ? 'PAUSE' : 'PLAY'}</span>
                    </button>

                    <span className="font-mono text-xs font-bold text-[var(--ink-mute)] w-6 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>

                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/track/${t.id}`}
                        className="font-display font-bold text-lg text-[var(--ink)] uppercase truncate hover:underline block"
                        data-testid={`album-track-${t.id}`}
                      >
                        {t.title || `Track ${String(idx + 1).padStart(2, '0')}`}
                      </Link>
                      {!isGenericKeyLine && (
                        <p className="font-editorial italic text-xs text-[var(--ink-soft)] truncate">
                          "{t.key_line}"
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono text-xs text-[var(--ink-mute)] hidden sm:inline">
                      {t.duration || '03:45'}
                    </span>
                    <Link
                      to={`/track/${t.id}`}
                      className="brutal-btn sm invert font-mono text-xs"
                    >
                      <span>STEMS & SAMPLES →</span>
                    </Link>
                  </div>
                </div>
              );
            })}
        </div>
      </section>

      {/* Transition Culture */}
      {transitions && transitions.length > 0 && (
        <section id="album-transitions" className="space-y-6">
          <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
            <div>
              <div className="meta-ink mb-1">TRANSITION CULTURE</div>
              <h2 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight">
                THE MOMENTS BETWEEN SONGS
              </h2>
            </div>
            <span className="tag-chip bg-[var(--acid)] text-black font-bold text-xs">
              SONIC BEAT CROSSFADES
            </span>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {transitions.map((tr, idx) => (
              <div
                key={tr.id || `tr-${idx}`}
                className="brutal-card p-6 bg-white space-y-3"
                data-testid={`transition-${tr.id}`}
              >
                <div className="flex items-center justify-between">
                  <span className="tag-chip bg-[var(--parchment-deep)] font-bold text-[9px] uppercase">
                    {tr.type || 'KEY SHIFT'}
                  </span>
                  <span className="meta-ink text-xs">SONIC TRANSITION #{idx + 1}</span>
                </div>
                <div className="font-display font-black text-xl text-[var(--ink)] uppercase">
                  {tr.from_track} → {tr.to_track}
                </div>
                <p className="font-editorial italic text-base text-[var(--ink-soft)] leading-relaxed">
                  {tr.notes}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Lore & Theories Grid */}
      <section id="album-lore-theories" className="space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <div>
            <div className="meta-ink mb-1">IN-CONTEXT ARCHIVAL CONTRIBUTIONS</div>
            <h2 className="font-display font-black text-3xl sm:text-4xl uppercase tracking-tight">
              LORE DOSSIERS & CONTESTED THEORIES
            </h2>
          </div>
          <button
            onClick={() => setIsContribModalOpen(true)}
            className="brutal-btn acid text-xs font-mono font-bold uppercase shrink-0"
          >
            <span>SUBMIT LORE OR THEORY</span>
          </button>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Lore Column */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-2">
              <h3 className="font-display font-black text-xl uppercase tracking-tight text-[var(--ink)]">
                ALBUM LORE ({lore.length})
              </h3>
              <span className="meta-ink text-xs font-bold">WHAT'S BEEN WRITTEN</span>
            </div>

            <div className="space-y-4">
              {(lore || []).map((l, idx) => (
                <Link
                  key={l.id || `lore-${idx}`}
                  to={`/lore/${l.id}`}
                  className="brutal-card p-5 block bg-white group hover:translate-x-[2px] transition-transform space-y-2"
                  data-testid={`album-lore-${l.id}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="tag-chip bg-[var(--acid)] text-black font-bold text-[9px]">
                      [LORE DOSSIER]
                    </span>
                    <span className="meta-ink text-xs uppercase">{l.depth || 'PRIMARY'} READ</span>
                  </div>
                  <h4 className="font-display font-bold text-lg uppercase group-hover:underline text-[var(--ink)]">
                    {l.title}
                  </h4>
                  <p className="font-editorial italic text-base line-clamp-2 text-[var(--ink-soft)]">
                    {l.excerpt}
                  </p>
                  <div className="pt-2 border-t border-[var(--ink)]/15 flex items-center justify-between text-xs font-mono">
                    <span className="meta-ink">BY @{(l.author_handle || l.author || 'ARCHIVIST').toUpperCase()}</span>
                    <span className="text-[var(--chrome)] font-bold">READ DOSSIER →</span>
                  </div>
                </Link>
              ))}
              {(lore?.length || 0) === 0 && (
                <div className="brutal-card p-6 bg-white space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="tag-chip bg-[var(--parchment-deep)] font-bold text-[9px]">UNMAPPED DOSSIER</span>
                    <span className="meta-ink text-xs">OPEN ARCHIVE</span>
                  </div>
                  <h4 className="font-display font-bold text-base uppercase text-[var(--ink)]">
                    BE THE FIRST TO DOCUMENT LORE FOR THIS ALBUM
                  </h4>
                  <p className="font-editorial italic text-sm text-[var(--ink-soft)]">
                    Uncover studio tape logs, hidden samples, or cultural history for {album.title}.
                  </p>
                  <button
                    onClick={() => setIsContribModalOpen(true)}
                    className="brutal-btn sm invert text-xs font-mono uppercase font-bold w-full"
                  >
                    <span>+ WRITE LORE DOSSIER</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Theories Column */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-2">
              <h3 className="font-display font-black text-xl uppercase tracking-tight text-[var(--ink)]">
                CONTESTED THEORIES ({theories.length})
              </h3>
              <span className="meta-ink text-xs font-bold">DEBATED HYPOTHESES</span>
            </div>

            <div className="space-y-4">
              {(theories || []).map((th, idx) => (
                <Link
                  key={th.id || `theory-${idx}`}
                  to={`/theory/${th.id}`}
                  className="brutal-card p-5 block bg-white group hover:translate-x-[2px] transition-transform space-y-2"
                  data-testid={`album-theory-${th.id}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold text-[9px]">
                      [THEORY]
                    </span>
                    <span className="meta-ink text-xs uppercase">{th.stance || 'HYPOTHESIS'}</span>
                  </div>
                  <h4 className="font-display font-bold text-lg uppercase group-hover:underline text-[var(--ink)]">
                    {th.title}
                  </h4>
                  <p className="font-editorial italic text-base line-clamp-2 text-[var(--ink-soft)]">
                    {th.abstract}
                  </p>
                  <div className="pt-2 border-t border-[var(--ink)]/15 flex items-center justify-between text-xs font-mono">
                    <span className="meta-ink">BY @{(th.author || 'ARCHIVIST').toUpperCase()}</span>
                    <span className="text-[var(--chrome)] font-bold">VIEW DEBATE →</span>
                  </div>
                </Link>
              ))}
              {(theories?.length || 0) === 0 && (
                <div className="brutal-card p-6 bg-white space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="tag-chip bg-[var(--hyperpop)] text-white font-bold text-[9px]">CONTESTED THEORY</span>
                    <span className="meta-ink text-xs">OPEN DEBATE</span>
                  </div>
                  <h4 className="font-display font-bold text-base uppercase text-[var(--ink)]">
                    PROPOSE A MUSICOLOGICAL THEORY FOR {album.title.toUpperCase()}
                  </h4>
                  <p className="font-editorial italic text-sm text-[var(--ink-soft)]">
                    Debate alternative sample chops, studio equipment setups, or track ordering theories.
                  </p>
                  <button
                    onClick={() => setIsContribModalOpen(true)}
                    className="brutal-btn sm accent text-xs font-mono uppercase font-bold w-full"
                  >
                    <span>+ PROPOSE THEORY</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Story Paths & Related Exploration */}
      <section id="album-story-paths" className="brutal-card-static p-8 bg-white space-y-6">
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
              className="brutal-card p-5 block hover:translate-x-[2px] transition-transform space-y-2"
            >
              <span className="tag-chip bg-[var(--parchment-deep)] text-[9px] uppercase font-bold">ARTIST UNIVERSE</span>
              <h4 className="font-display font-black text-lg uppercase">{artist.name}</h4>
              <p className="font-editorial italic text-xs text-[var(--ink-soft)]">Explore full discography and biographical canon.</p>
            </Link>
          )}

          <Link
            to={`/connections?album=${album.id}`}
            className="brutal-card p-5 block hover:translate-x-[2px] transition-transform space-y-2"
          >
            <span className="tag-chip bg-[var(--acid)] text-black text-[9px] uppercase font-bold">KNOWLEDGE GRAPH</span>
            <h4 className="font-display font-black text-lg uppercase">SAMPLE LINEAGE MAP</h4>
            <p className="font-editorial italic text-xs text-[var(--ink-soft)]">Visualize sample chops and producer connections.</p>
          </Link>

          <Link
            to="/lore"
            className="brutal-card p-5 block hover:translate-x-[2px] transition-transform space-y-2"
          >
            <span className="tag-chip bg-[var(--hyperpop)] text-white text-[9px] uppercase font-bold">ARCHIVE INDEX</span>
            <h4 className="font-display font-black text-lg uppercase">ALL LORE DOSSIERS</h4>
            <p className="font-editorial italic text-xs text-[var(--ink-soft)]">Browse verified community citations and lore.</p>
          </Link>
        </div>
      </section>

      <SubmitContributionModal
        isOpen={isContribModalOpen}
        onClose={() => setIsContribModalOpen(false)}
        albumId={album.id}
        defaultTitle={album.title}
        onSuccess={() => {
          api.getAlbum(album.id).then(setData).catch(console.error);
        }}
      />
    </div>
  );
};

export default AlbumUniverse;
