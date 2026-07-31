import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Loader2, Edit3, Trash2, Save, BookOpen, Play, Share2, PlusCircle } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../components/ToastContext';
import { useConfirm } from '../components/ConfirmContext';
import { usePlayer } from '../lib/player';
import { Album, Artist, Track, LoreEntry, Theory, Transition } from '../types';
import { SaveButton } from '../components/SaveButton';
import { SpotifyForkModal } from '../components/SpotifyForkModal';
import { SpotifyOpenWebPlayer } from '../components/SpotifyOpenWebPlayer';
import { SubmitContributionModal } from '../components/SubmitContributionModal';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';

export const AlbumUniverse: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showError, showSuccess } = useToast();
  const { playTrack, currentTrack, isPlaying } = usePlayer();
  const confirm = useConfirm();
  const [isSpotifyModalOpen, setIsSpotifyModalOpen] = useState(false);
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
      <div className="dark-universe min-h-screen">
        <div className="max-w-[1480px] mx-auto px-6 py-14 space-y-8">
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
      </div>
    );
  }

  if (!data || !data.album) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <h2 className="font-display font-black text-3xl mb-2 text-[var(--ink)]">Album Not Found</h2>
        <p className="font-editorial italic text-[var(--ink-soft)] mb-6">
          The requested album universe could not be located in the catalog.
        </p>
        <Link to="/explore" className="brutal-btn bg-[var(--ink)] text-[var(--parchment)] px-6 py-2 inline-block">
          Return to Explore
        </Link>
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
    } catch (err) {
      console.error(err);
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
    <div className="dark-universe min-h-screen">
      <div className="max-w-[1480px] mx-auto px-6 py-14">
        {/* Header Grid */}
        <div className="grid lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7">
            <div className="meta mb-3" data-testid="album-universe-meta">
              universe · {album.year} · {artist?.name || album.artist_name}
            </div>

            <div className="mb-4 flex flex-wrap items-center gap-2">
              {user && (
                <SaveButton
                  type="album"
                  id={album.id}
                  isSaved={(user.saved_album_ids || []).includes(album.id)}
                />
              )}
              <button
                className="brutal-btn brutal-btn-sm invert font-bold"
                onClick={() => setEditing(!editing)}
                disabled={busy}
                data-testid="edit-album"
              >
                <Edit3 size={12} />
                <span>{editing ? 'Cancel Edit' : 'Edit Universe'}</span>
              </button>
              <button
                className="brutal-btn brutal-btn-sm danger font-bold"
                onClick={handleDelete}
                disabled={busy}
                data-testid="delete-album"
              >
                <Trash2 size={12} />
                <span>Delete Universe</span>
              </button>
            </div>

            {editing ? (
              <div className="space-y-3 bg-[#1a1a1a] p-4 border border-[var(--parchment)]/30">
                <div>
                  <label className="meta text-xs block mb-1">Title</label>
                  <input
                    className="brutal-input text-black"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="meta text-xs block mb-1">Universe Tagline</label>
                  <input
                    className="brutal-input text-black"
                    value={form.universe_tagline}
                    onChange={(e) => setForm({ ...form, universe_tagline: e.target.value })}
                  />
                </div>
                <button
                  className="brutal-btn acid text-xs !py-1.5"
                  onClick={handleSave}
                  disabled={busy}
                  data-testid="save-album"
                >
                  {busy ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  <span>Save Changes</span>
                </button>
              </div>
            ) : (
              <>
                <h1 className="font-display font-black text-6xl md:text-8xl tracking-tighter leading-[0.88]">
                  {album.title}
                </h1>
                <p className="font-editorial italic text-2xl md:text-3xl mt-5 opacity-90">
                  {album.universe_tagline}
                </p>
              </>
            )}

            <div className="flex flex-wrap gap-2 mt-6">
              {(album.motifs || []).map((m, idx) => (
                <span key={`motif-${idx}-${String(m)}`} className="tag-chip">
                  {m}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div
              className="aspect-square w-full relative brutal-border shadow-2xl overflow-hidden bg-black"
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
                <>
                  <div className="absolute inset-0 grain"></div>
                  <div className="absolute inset-6 border-2 border-[var(--ink)] flex flex-col justify-between p-6">
                    <span className="meta-ink font-bold mix-blend-multiply">cover · stylized universe</span>
                    <span className="font-display font-black text-5xl tracking-tighter text-[var(--ink)] mix-blend-multiply lowercase">
                      {album.title.toLowerCase()}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Tracklist */}
        <section className="mt-16">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <div className="meta mb-1">tracklist · the inhabitable world</div>
              <h2 className="font-display font-black text-3xl md:text-4xl tracking-tighter">
                walk through it.
              </h2>
            </div>

            <div className="flex items-center gap-3">
              {(tracks?.length || 0) > 0 && (
                <>
                  <button
                    onClick={() => playTrack(tracks[0], tracks)}
                    className="brutal-btn acid font-bold text-xs !py-2 !px-4 flex items-center gap-2"
                  >
                    <Play size={14} className="fill-current" />
                    <span>Play Entire Album</span>
                  </button>

                  <button
                    onClick={handleForkAlbumToMyWorld}
                    disabled={forking}
                    className="brutal-btn invert font-bold text-xs flex items-center gap-2"
                    title="Fork all album songs into a My World collection"
                  >
                    {forking ? <Loader2 size={14} className="animate-spin" /> : <PlusCircle size={14} />}
                    <span>Fork to My World ({tracks.length} tracks)</span>
                  </button>

                  <button
                    onClick={() => setIsSpotifyModalOpen(true)}
                    className="brutal-btn spotify font-bold text-xs flex items-center gap-2"
                  >
                    <Share2 size={14} />
                    <span>Export to Spotify</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {forkStatus && (
            <div className="mb-4 p-3 bg-[#CCFF00] text-[var(--ink)] font-mono text-xs font-bold border-2 border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] flex items-center justify-between">
              <span>{forkStatus}</span>
              <Link to="/my-world" className="underline hover:opacity-80">View in My World →</Link>
            </div>
          )}

          <SpotifyOpenWebPlayer
            title={album.title}
            artistName={artist?.name || album.artist_name || 'Artist'}
            type="album"
            compact={true}
          />

          <div className="border-2 border-[var(--parchment)] divide-y-2 divide-[var(--parchment)]">
            {(tracks || []).map((t, idx) => (
              <div
                key={t.id || `trk-${idx}`}
                className="flex items-center gap-4 px-5 py-4 hover:bg-white/10 transition-colors group"
              >
                <button
                  onClick={() => playTrack(t, tracks)}
                  className="p-1 bg-[#e2f952] text-black hover:scale-110 transition-transform flex items-center justify-center shrink-0"
                  title="Play Track"
                >
                  <Play size={12} className="fill-current" />
                </button>
                <span className="meta">{String(idx + 1).padStart(2, '0')}</span>
                <Link
                  to={`/track/${t.id}`}
                  className="font-display font-bold text-xl flex-1 hover:underline truncate"
                  data-testid={`album-track-${t.id}`}
                >
                  {t.title || `Track ${String(idx + 1).padStart(2, '0')}`}
                </Link>
                {t.key_line && (
                  <span className="meta hidden md:inline italic font-editorial !text-[var(--parchment)]/70 !text-sm normal-case tracking-normal max-w-md truncate">
                    "{t.key_line}"
                  </span>
                )}
                <span className="meta">{t.duration}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Transitions Culture */}
        {transitions && transitions.length > 0 && (
          <section className="mt-16">
            <div className="meta mb-3 !text-[var(--acid)]">transition culture</div>
            <h2 className="font-display font-black text-3xl tracking-tighter mb-4 text-white">
              the moments between songs.
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {transitions.map((tr, idx) => (
                <div key={tr.id || `tr-${idx}`} className="brutal-card-static p-5 bg-[#1a1a1a] border-2 border-[var(--parchment)] shadow-[4px_4px_0_0_var(--parchment)]" data-testid={`transition-${tr.id}`}>
                  <div className="meta-ink text-xs !text-[var(--acid)] font-mono">{tr.type}</div>
                  <div className="font-display font-bold text-xl mt-1 text-white">
                    {tr.from_track} → {tr.to_track}
                  </div>
                  <p className="font-editorial italic mt-2 text-[var(--parchment-deep)]/90 text-lg leading-relaxed">
                    {tr.notes}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Lore & Theories Grid */}
        <section className="mt-16">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-neutral-800">
            <div>
              <div className="meta !text-[var(--acid)]">In-Context Contribution</div>
              <h2 className="font-display font-black text-3xl tracking-tighter text-white mt-1">
                Lore & Fan Theories
              </h2>
            </div>
            <button
              onClick={() => setIsContribModalOpen(true)}
              className="brutal-btn acid text-xs font-bold flex items-center gap-2"
            >
              <PlusCircle size={14} />
              <span>Submit Lore or Theory</span>
            </button>
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            <div>
              <div className="meta mb-3 !text-[var(--acid)]">album lore</div>
              <h3 className="font-display font-black text-2xl tracking-tighter mb-4 text-white">
                what's been written.
              </h3>
              <div className="space-y-3">
                {(lore || []).map((l, idx) => (
                  <Link
                    key={l.id || `lore-${idx}`}
                    to={`/lore/${l.id}`}
                    className="brutal-card-static p-5 block bg-[#1a1a1a] border-2 border-[var(--parchment)] shadow-[4px_4px_0_0_var(--parchment)] hover:translate-x-[2px] transition-transform"
                    data-testid={`album-lore-${l.id}`}
                  >
                    <div className="meta-ink text-xs !text-[var(--acid)] font-mono">
                      by {l.author} · {l.depth}
                    </div>
                    <div className="font-display font-bold text-xl mt-1 text-white">
                      {l.title}
                    </div>
                    <p className="font-editorial italic mt-2 text-[var(--parchment-deep)]/90 text-lg leading-relaxed">
                      {l.excerpt}
                    </p>
                  </Link>
                ))}
                {(lore?.length || 0) === 0 && (
                  <p className="meta opacity-70">no lore yet — start writing it.</p>
                )}
              </div>
            </div>

            <div>
              <div className="meta mb-3 !text-[var(--acid)]">theories</div>
              <h3 className="font-display font-black text-2xl tracking-tighter mb-4 text-white">
                what's contested.
              </h3>
              <div className="space-y-3">
                {(theories || []).map((th, idx) => (
                  <Link
                    key={th.id || `theory-${idx}`}
                    to={`/theory/${th.id}`}
                    className="brutal-card-static p-5 block bg-[#1a1a1a] border-2 border-[var(--parchment)] shadow-[4px_4px_0_0_var(--parchment)] hover:translate-x-[2px] transition-transform"
                    data-testid={`album-theory-${th.id}`}
                  >
                    <div className="meta-ink text-xs !text-[var(--acid)] font-mono">
                      {th.stance} · by {th.author}
                    </div>
                    <div className="font-display font-bold text-xl mt-1 text-white">
                      {th.title}
                    </div>
                    <p className="font-editorial italic mt-2 text-[var(--parchment-deep)]/90 text-lg leading-relaxed">
                      {th.abstract}
                    </p>
                  </Link>
                ))}
                {(theories?.length || 0) === 0 && <p className="meta opacity-70">no theories yet.</p>}
              </div>
            </div>
          </div>
        </section>
      </div>

      <SubmitContributionModal
        isOpen={isContribModalOpen}
        onClose={() => setIsContribModalOpen(false)}
        albumId={album.id}
        defaultTitle={album.title}
        onSuccess={() => {
          api.getAlbum(album.id).then(setData).catch(console.error);
        }}
      />


      <SpotifyForkModal
        isOpen={isSpotifyModalOpen}
        onClose={() => setIsSpotifyModalOpen(false)}
        playlistTitle={`${album.title} (Album Universe)`}
        trackIds={(tracks || []).map((t) => t.id)}
        albumId={album.id}
      />
    </div>
  );
};

export default AlbumUniverse;
