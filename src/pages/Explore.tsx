import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { NoContent } from '../components/NoContent';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';
import {
  Loader2,
  Search,
  Play,
  Pause,
  PlusCircle,
  CheckCircle,
  Trash2,
  Edit3,
  BookOpen,
  X,
  Sparkles,
  ShieldCheck,
  Activity,
  RotateCcw,
  Sliders,
  EyeOff,
  Share2,
  Bookmark,
  Info,
  HelpCircle,
  Layers,
  SearchX
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../components/ToastContext';
import { useConfirm } from '../components/ConfirmContext';
import { PromptModal } from '../components/PromptModal';
import { usePlayer } from '../lib/player';
import { Album, Artist, Track, LoreEntry, Theory, PersonalizedFeedResponse, ExploreHealthReport, RecommendationCandidate, ExploreMemoryItem } from '../types';
import { ArtistWikiModal } from '../components/ArtistWikiModal';
import { useTrackEvent } from '../hooks/useTrackEvent';

export const Explore: React.FC = () => {
  const { trackEvent } = useTrackEvent();
  const { showToast, showError, showSuccess } = useToast();
  const confirm = useConfirm();
  const [activeTab, setActiveTab] = useState<'albums' | 'artists' | 'tracks' | 'lore'>('albums');

  const [promptState, setPromptState] = useState<{
    isOpen: boolean;
    title: string;
    message?: string;
    defaultValue?: string;
    placeholder?: string;
    confirmText?: string;
    onConfirm: (val: string) => void;
  }>({
    isOpen: false,
    title: '',
    onConfirm: () => {}
  });

  const [albums, setAlbums] = useState<Album[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loreList, setLoreList] = useState<LoreEntry[]>([]);
  const [theories, setTheories] = useState<Theory[]>([]);

  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { playTrack, currentTrack, isPlaying: globalIsPlaying, togglePlay } = usePlayer();
  const [busyId, setBusyId] = useState<string | null>(null);

  // Audio preview state
  const [playingPreview, setPlayingPreview] = useState<string | null>(null);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);

  // Wiki Modal state
  const [selectedWikiArtist, setSelectedWikiArtist] = useState<Artist | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [liveResults, setLiveResults] = useState<{ songs: any[]; albums: any[]; artists: any[] }>({
    songs: [],
    albums: [],
    artists: []
  });
  const [liveSearching, setLiveSearching] = useState(false);
  const [importedIds, setImportedIds] = useState<Record<string, boolean>>({});

  // Explore Subsystem Engine States
  const [exploreFeed, setExploreFeed] = useState<PersonalizedFeedResponse | null>(null);
  const [memoryInfo, setMemoryInfo] = useState<{ total_surfaced: number; suppressed_count: number } | null>(null);
  const [experimentInfo, setExperimentInfo] = useState<{ assigned_variant: string; description: string } | null>(null);
  const [healthReport, setHealthReport] = useState<ExploreHealthReport | null>(null);
  const [isHealthModalOpen, setIsHealthModalOpen] = useState(false);
  const [ratioMix, setRatioMix] = useState<{ editorial: number; personalized: number; serendipity: number }>({
    editorial: 30,
    personalized: 50,
    serendipity: 20
  });

  // Filter states
  const [verificationFilter, setVerificationFilter] = useState<'all' | 'verified_canon' | 'community_draft' | 'disputed_theory'>('all');
  const [eraFilter, setEraFilter] = useState<string>('all');
  const [genreFilter, setGenreFilter] = useState<string>('all');
  const [minConfidence, setMinConfidence] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const isAdmin = user?.role === 'admin';

  const loadExplorePlatformData = () => {
    api.getExploreFeed(ratioMix).then(setExploreFeed).catch(console.error);
    api.getExploreMemory().then((res) => setMemoryInfo({ total_surfaced: res.total_surfaced, suppressed_count: res.suppressed_count })).catch(console.error);
    api.getExploreExperiments().then(setExperimentInfo).catch(console.error);
    api.getExploreHealth().then(setHealthReport).catch(console.error);
  };

  useEffect(() => {
    loadExplorePlatformData();
  }, [ratioMix]);

  const handleFeedback = async (entityId: string, entityType: string, feedbackType: string) => {
    try {
      await api.sendExploreTelemetry(entityId, entityType, feedbackType);
      if (feedbackType === 'save') {
        if (entityType === 'album') await api.toggleSaveAlbum(entityId);
        else if (entityType === 'track') await api.toggleSaveTrack(entityId);
        setStatusMessage(`Saved item to your library!`);
      } else if (feedbackType === 'share') {
        navigator.clipboard.writeText(window.location.href);
        setStatusMessage(`Direct universe link copied to clipboard!`);
      }
      setTimeout(() => setStatusMessage(null), 3000);
      loadExplorePlatformData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSuppress = async (entityId: string, entityType: string) => {
    try {
      await api.suppressExploreItem(entityId, entityType);
      setStatusMessage(`Item hidden. Explore memory updated!`);
      setTimeout(() => setStatusMessage(null), 3000);
      loadExplorePlatformData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearMemory = async () => {
    try {
      await api.clearExploreMemory();
      setStatusMessage('Explore Memory cleared!');
      setTimeout(() => setStatusMessage(null), 3000);
      loadExplorePlatformData();
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.getAlbums(),
      api.getArtists(),
      api.getTracks(),
      api.getLoreList(),
      api.getTheories()
    ])
      .then(([alb, art, trk, lore, th]) => {
        setAlbums(Array.isArray(alb) ? alb : []);
        setArtists(Array.isArray(art) ? art : []);
        setTracks(Array.isArray(trk) ? trk : []);
        setLoreList(Array.isArray(lore) ? lore : []);
        setTheories(Array.isArray(th) ? th : []);
      })
      .catch((err) => {
        console.error(err);
        setAlbums([]);
        setArtists([]);
        setTracks([]);
        setLoreList([]);
        setTheories([]);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    return () => {
      if (audioElement) {
        audioElement.pause();
      }
    };
  }, [audioElement]);

  const liveAlbums = Array.isArray(liveResults?.albums) ? liveResults.albums : [];
  const liveSongs = Array.isArray(liveResults?.songs) ? liveResults.songs : [];
  const liveArtists = Array.isArray(liveResults?.artists) ? liveResults.artists : [];

  const executeSearch = (q: string) => {
    if (!q.trim()) {
      setLiveResults({ songs: [], albums: [], artists: [] });
      return;
    }
    trackEvent('page_view', 'album', q.trim());
    setLiveSearching(true);
    api
      .searchLiveMusic(q)
      .then((res) => {
        setLiveResults({
          songs: Array.isArray(res?.songs) ? res.songs : [],
          albums: Array.isArray(res?.albums) ? res.albums : [],
          artists: Array.isArray(res?.artists) ? res.artists : []
        });
      })
      .catch((err) => {
        console.error(err);
        setLiveResults({ songs: [], albums: [], artists: [] });
      })
      .finally(() => setLiveSearching(false));
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(searchQuery);
  };

  useEffect(() => {
    if (searchQuery.trim().length >= 3) {
      const timer = setTimeout(() => {
        executeSearch(searchQuery);
      }, 350);
      return () => clearTimeout(timer);
    } else if (!searchQuery.trim()) {
      setLiveResults({ songs: [], albums: [], artists: [] });
    }
  }, [searchQuery]);

  const toggleAudioPreview = (url: string) => {
    if (playingPreview === url) {
      if (audioElement) audioElement.pause();
      setPlayingPreview(null);
    } else {
      if (audioElement) audioElement.pause();
      const newAudio = new Audio(url);
      newAudio.play().catch(console.error);
      setAudioElement(newAudio);
      setPlayingPreview(url);
      newAudio.onended = () => setPlayingPreview(null);
    }
  };

  const handleImportTrack = async (item: any) => {
    setBusyId(item.id);
    try {
      await api.importLiveTrack({
        title: item.title,
        artist_name: item.artist_name,
        album_title: item.album_title,
        cover_art_url: item.cover_art_url,
        preview_url: item.preview_url,
        duration: item.duration,
        release_year: item.release_year,
        genre: item.genre
      });

      setImportedIds((prev) => ({ ...prev, [item.id]: true }));

      const [alb, art, trk] = await Promise.all([api.getAlbums(), api.getArtists(), api.getTracks()]);
      setAlbums(alb);
      setArtists(art);
      setTracks(trk);
    } catch (err) {
      console.error(err);
    } finally {
      setBusyId(null);
    }
  };

  // Filtered Local Items
  const filteredAlbums = useMemo(() => {
    const list = Array.isArray(albums) ? albums : [];
    if (!searchQuery.trim()) return list;
    const q = searchQuery.trim().toLowerCase();
    return list.filter(
      (a) =>
        a &&
        ((a.title && a.title.toLowerCase().includes(q)) ||
          (a.artist_name && a.artist_name.toLowerCase().includes(q)) ||
          (a.universe_tagline && a.universe_tagline.toLowerCase().includes(q)))
    );
  }, [albums, searchQuery]);

  const filteredArtists = useMemo(() => {
    const list = Array.isArray(artists) ? artists : [];
    if (!searchQuery.trim()) return list;
    const q = searchQuery.trim().toLowerCase();
    return list.filter(
      (a) =>
        a &&
        ((a.name && a.name.toLowerCase().includes(q)) ||
          (a.scene && a.scene.toLowerCase().includes(q)) ||
          (a.tagline && a.tagline.toLowerCase().includes(q)))
    );
  }, [artists, searchQuery]);

  const filteredTracks = useMemo(() => {
    const list = Array.isArray(tracks) ? tracks : [];
    if (!searchQuery.trim()) return list;
    const q = searchQuery.trim().toLowerCase();
    return list.filter(
      (t) =>
        t &&
        ((t.title && t.title.toLowerCase().includes(q)) ||
          (t.artist_name && t.artist_name.toLowerCase().includes(q)) ||
          (t.key_line && t.key_line.toLowerCase().includes(q)))
    );
  }, [tracks, searchQuery]);

  const filteredLore = useMemo(() => {
    const list = Array.isArray(loreList) ? loreList : [];
    if (!searchQuery.trim()) return list;
    const q = searchQuery.trim().toLowerCase();
    return list.filter((l) => l && ((l.title && l.title.toLowerCase().includes(q)) || (l.excerpt && l.excerpt.toLowerCase().includes(q))));
  }, [loreList, searchQuery]);

  const filteredTheories = useMemo(() => {
    const list = Array.isArray(theories) ? theories : [];
    if (!searchQuery.trim()) return list;
    const q = searchQuery.trim().toLowerCase();
    return list.filter(
      (t) =>
        t &&
        ((t.title && t.title.toLowerCase().includes(q)) ||
          (t.abstract && t.abstract.toLowerCase().includes(q)) ||
          (t.author && t.author.toLowerCase().includes(q)))
    );
  }, [theories, searchQuery]);

  // Edit & Delete handlers for all users
  const handleEditArtist = (a: Artist) => {
    setPromptState({
      isOpen: true,
      title: 'Edit Artist Name',
      defaultValue: a.name,
      placeholder: 'Enter artist name...',
      confirmText: 'Save Name',
      onConfirm: async (newName) => {
        if (!newName || newName === a.name) return;
        setBusyId(a.id);
        try {
          const updated = await api.updateArtist(a.id, { name: newName });
          setArtists((prev) => prev.map((art) => (art.id === a.id ? { ...art, name: updated.name } : art)));
          showSuccess('Artist updated successfully.');
        } catch (err: any) {
          console.error(err);
          showError(err?.message || 'Failed to update artist.');
        } finally {
          setBusyId(null);
        }
      }
    });
  };

  const handleDeleteArtist = async (id: string) => {
    const ok = await confirm({
      title: 'Remove Artist?',
      message: 'This will remove the artist from the archive listing.',
      confirmText: 'Remove',
      isDangerous: true
    });
    if (!ok) return;

    setBusyId(id);
    try {
      await api.deleteArtist(id);
      setArtists((prev) => prev.filter((a) => a.id !== id));
      showSuccess('Artist removed.');
    } catch (err: any) {
      console.error(err);
      showError(err?.message || 'Failed to delete artist.');
    } finally {
      setBusyId(null);
    }
  };

  const handleEditAlbum = (alb: Album) => {
    setPromptState({
      isOpen: true,
      title: 'Edit Album Title',
      defaultValue: alb.title,
      placeholder: 'Enter album title...',
      confirmText: 'Save Title',
      onConfirm: async (newTitle) => {
        if (!newTitle || newTitle === alb.title) return;
        setBusyId(alb.id);
        try {
          const updated = await api.updateAlbum(alb.id, { title: newTitle });
          setAlbums((prev) => prev.map((a) => (a.id === alb.id ? { ...a, title: updated.title } : a)));
          showSuccess('Album updated successfully.');
        } catch (err: any) {
          console.error(err);
          showError(err?.message || 'Failed to update album.');
        } finally {
          setBusyId(null);
        }
      }
    });
  };

  const handleDeleteAlbum = async (id: string) => {
    const ok = await confirm({
      title: 'Remove Album?',
      message: 'This will remove the album entry from the active catalog.',
      confirmText: 'Remove',
      isDangerous: true
    });
    if (!ok) return;

    setBusyId(id);
    try {
      await api.deleteAlbum(id);
      setAlbums((prev) => prev.filter((a) => a.id !== id));
      showSuccess('Album removed.');
    } catch (err: any) {
      console.error(err);
      showError(err?.message || 'Failed to delete album.');
    } finally {
      setBusyId(null);
    }
  };

  const handleEditTrack = (trk: Track) => {
    setPromptState({
      isOpen: true,
      title: 'Edit Track Title',
      defaultValue: trk.title,
      placeholder: 'Enter track title...',
      confirmText: 'Save Title',
      onConfirm: async (newTitle) => {
        if (!newTitle || newTitle === trk.title) return;
        setBusyId(trk.id);
        try {
          const updated = await api.updateTrack(trk.id, { title: newTitle });
          setTracks((prev) => prev.map((t) => (t.id === trk.id ? { ...t, title: updated.title } : t)));
          showSuccess('Track updated successfully.');
        } catch (err: any) {
          console.error(err);
          showError(err?.message || 'Failed to update track.');
        } finally {
          setBusyId(null);
        }
      }
    });
  };

  const handleDeleteTrack = async (id: string) => {
    const ok = await confirm({
      title: 'Remove Track?',
      message: 'This will remove the track from the catalog.',
      confirmText: 'Remove',
      isDangerous: true
    });
    if (!ok) return;

    setBusyId(id);
    try {
      await api.deleteTrack(id);
      setTracks((prev) => prev.filter((t) => t.id !== id));
      showSuccess('Track removed.');
    } catch (err: any) {
      console.error(err);
      showError(err?.message || 'Failed to delete track.');
    } finally {
      setBusyId(null);
    }
  };

  const canDeleteLore = (entry: LoreEntry) => {
    if (!user) return false;
    if (['admin', 'super_admin', 'editor', 'moderator'].includes(user.role)) return true;
    const userHandle = user.handle?.toLowerCase();
    const authorHandle = (entry.author_handle || entry.author)?.toLowerCase();
    const userId = user.id;
    const authorId = entry.author_id;
    if (userHandle && authorHandle && userHandle === authorHandle) return true;
    if (userId && authorId && userId === authorId) return true;
    return false;
  };

  const handleDeleteLore = async (id: string) => {
    setBusyId(id);
    try {
      await api.deleteLore(id);
      setLoreList((prev) => prev.filter((l) => l.id !== id));
    } catch (err) {
      console.error(err);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      {/* Page Header */}
      <div className="border-b-4 border-[var(--ink)] pb-6 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-black text-5xl md:text-6xl tracking-tighter text-[var(--ink)]">
            Explore
          </h1>
          <p className="font-editorial italic text-xl mt-2 text-[var(--ink-soft)]">
            Discover sonic universes, hidden lore, album connections, and community perspectives.
          </p>
        </div>
      </div>

      {statusMessage && (
        <div className="mb-6 p-3 bg-[var(--acid)] text-[var(--ink)] font-mono text-xs font-bold border-2 border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] flex items-center justify-between animate-fade-in">
          <span>{statusMessage}</span>
          <button onClick={() => setStatusMessage(null)} className="hover:opacity-70">
            <X size={14} />
          </button>
        </div>
      )}



      {/* Clean Search Input */}
      <form onSubmit={handleSearchSubmit} className="flex gap-3 mb-8">
        <div className="relative flex-1">
          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ink-mute)]"
            size={18}
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search albums, artists, songs, or lore..."
            aria-label="Search albums, artists, songs, or lore"
            className="w-full pl-11 pr-10 py-3 border-2 border-[var(--ink)] font-display text-base outline-none focus:bg-[var(--parchment)] transition-colors min-h-[46px]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setLiveResults({ songs: [], albums: [], artists: [] });
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--ink-mute)] hover:text-[var(--ink)]"
            >
              <X size={16} />
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={liveSearching}
          className="brutal-btn bg-[var(--ink)] text-[var(--parchment)] px-6 py-3 font-bold flex items-center justify-center gap-2 shrink-0 min-h-[46px]"
        >
          {liveSearching ? <Loader2 size={18} className="animate-spin" /> : 'Search'}
        </button>
      </form>

      {/* Category Tabs */}
      <div className="flex gap-2 border-b-2 border-[var(--ink)] pb-3 mb-8 overflow-x-auto">
        {[
          { id: 'albums', label: `Album Universes (${(filteredAlbums?.length || 0) + (liveAlbums?.length || 0)})` },
          { id: 'artists', label: `Artists (${(filteredArtists?.length || 0) + (liveArtists?.length || 0)})` },
          { id: 'tracks', label: `Tracks (${(filteredTracks?.length || 0) + (liveSongs?.length || 0)})` },
          { id: 'lore', label: `Lore & Theories (${(filteredLore?.length || 0) + (filteredTheories?.length || 0)})` }
        ].map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 font-display font-bold text-sm border-2 border-[var(--ink)] uppercase tracking-wider transition-colors min-h-[40px] whitespace-nowrap ${
                isSelected
                  ? 'bg-[var(--ink)] text-[var(--parchment)]'
                  : 'bg-white hover:bg-[var(--parchment-deep)] text-[var(--ink)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 py-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <BrutalSkeleton.Card key={i} mediaAspect="square" lines={2} />
          ))}
        </div>
      ) : (
        <>
          {/* ================= ALBUMS TAB ================= */}
          {activeTab === 'albums' && (
            <div className="space-y-12">
              {filteredAlbums.length > 0 ? (
                <div>
                  <div className="text-xs font-mono text-[var(--ink-mute)] uppercase mb-4 tracking-wider">
                    Archive Albums ({filteredAlbums.length})
                  </div>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredAlbums.map((album) => (
                      <div key={album.id} className="relative group">
                        <Link
                          to={`/album/${album.id}`}
                          className="brutal-card p-0 overflow-hidden block"
                        >
                          <div className="aspect-square relative overflow-hidden bg-black">
                            <img
                              src={album.cover_art_url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800'}
                              alt={album.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent p-5 flex flex-col justify-between">
                              <span className="meta-ink text-white/80 font-bold bg-black/60 px-2 py-1 self-start border border-white/20">
                                {album.year}
                              </span>
                              <div>
                                <span className="font-display font-black text-3xl text-white block">
                                  {album.title}
                                </span>
                                <span className="meta-ink text-white/90 text-xs block mt-1">
                                  {album.artist_name || album.artist_id}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="p-4 border-t-2 border-[var(--ink)] bg-white">
                            <p className="font-editorial italic text-sm text-[var(--ink-soft)] line-clamp-2">
                              "{album.universe_tagline}"
                            </p>
                          </div>
                        </Link>

                        {isAdmin && (
                          <div className="absolute top-3 right-3 z-10 flex gap-1 bg-white p-1 border-2 border-[var(--ink)] shadow-md">
                            <button
                              className="p-1 hover:bg-[var(--acid)] text-[var(--ink)]"
                              onClick={() => handleEditAlbum(album)}
                              title="Edit Album"
                              disabled={busyId === album.id}
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              className="p-1 hover:bg-red-500 hover:text-white text-[var(--ink)]"
                              onClick={() => handleDeleteAlbum(album.id)}
                              title="Delete Album"
                              disabled={busyId === album.id}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : liveAlbums.length === 0 ? (
                <NoContent
                  title="NO MATCHING ALBUMS FOUND"
                  description={searchQuery ? `No local or global albums match your search query "${searchQuery.trim()}".` : "No albums found in this selection."}
                  tag="ALBUM_VOID"
                  actionLabel="Reset Search Filters"
                  onAction={() => { setSearchQuery(''); setEraFilter('all'); setGenreFilter('all'); }}
                  icon={SearchX}
                  accentStyle="hyperpop"
                />
              ) : null}

              {liveAlbums.length > 0 && (
                <div className={filteredAlbums.length > 0 ? "pt-8 border-t-2 border-dashed border-[var(--ink)]" : ""}>
                  <div className="text-xs font-mono text-[var(--ink-mute)] uppercase mb-4 tracking-wider">
                    Global Search Results ({liveAlbums.length})
                  </div>
                  <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {liveAlbums.map((alb) => (
                      <Link
                        key={alb.id}
                        to={`/album/${alb.id}`}
                        className="border-2 border-[var(--ink)] bg-white p-4 flex gap-4 items-center brutal-shadow hover:translate-x-[2px] transition-transform block"
                      >
                        <img
                          src={alb.cover_art_url}
                          alt={alb.title}
                          className="w-16 h-16 object-cover border border-[var(--ink)] shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <span className="font-display font-bold text-base truncate block text-[var(--ink)]">
                            {alb.title}
                          </span>
                          <span className="meta-ink text-xs text-[var(--ink-soft)] truncate block">
                            {alb.artist_name}
                          </span>
                          <span className="meta-ink text-[10px] text-[var(--ink-mute)]">
                            {alb.year} · {alb.genre}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= ARTISTS TAB ================= */}
          {activeTab === 'artists' && (
            <div className="space-y-12">
              {filteredArtists.length > 0 ? (
                <div>
                  <div className="text-xs font-mono text-[var(--ink-mute)] uppercase mb-4 tracking-wider">
                    Archive Artists ({filteredArtists.length})
                  </div>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredArtists.map((artist) => (
                      <div
                        key={artist.id}
                        className="brutal-card-static p-0 overflow-hidden flex flex-col justify-between bg-white relative group"
                      >
                        <div
                          className="cursor-pointer"
                          onClick={() => setSelectedWikiArtist(artist)}
                        >
                          <div className="aspect-[4/3] relative overflow-hidden bg-black border-b-2 border-[var(--ink)]">
                            <img
                              src={artist.image_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800'}
                              alt={artist.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          </div>

                          <div className="p-5">
                            <div className="meta-ink text-xs text-[var(--hyperpop)]">{artist.scene}</div>
                            <div className="font-display font-black text-2xl tracking-tighter mt-1 text-[var(--ink)]">
                              {artist.name}
                            </div>
                            <p className="font-editorial italic text-sm mt-2 text-[var(--ink-soft)] line-clamp-2">
                              {artist.tagline || artist.bio}
                            </p>
                          </div>
                        </div>

                        <div className="p-4 bg-[var(--parchment-deep)] border-t-2 border-[var(--ink)] flex justify-between items-center">
                          <span className="meta-ink text-xs">{artist.era || 'Contemporary'}</span>
                          <div className="flex gap-2 items-center">
                            {isAdmin && (
                              <>
                                <button
                                  className="p-1 hover:bg-[var(--acid)] text-[var(--ink)]"
                                  onClick={() => handleEditArtist(artist)}
                                  title="Edit Artist"
                                >
                                  <Edit3 size={14} />
                                </button>
                                <button
                                  className="p-1 hover:bg-red-500 hover:text-white text-[var(--ink)]"
                                  onClick={() => handleDeleteArtist(artist.id)}
                                  title="Delete Artist"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </>
                            )}
                            <button
                              className="brutal-btn bg-[var(--ink)] text-[var(--parchment)] !py-1 !px-3 text-xs flex items-center gap-1"
                              onClick={() => setSelectedWikiArtist(artist)}
                            >
                              <BookOpen size={13} />
                              <span>Explore Wiki</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : liveArtists.length === 0 ? (
                <NoContent
                  title="NO MATCHING ARTISTS FOUND"
                  description={searchQuery ? `No artist entities match your search query "${searchQuery.trim()}".` : "No artist entries found in this selection."}
                  tag="ARTIST_VOID"
                  actionLabel="Reset Search Filters"
                  onAction={() => { setSearchQuery(''); setEraFilter('all'); setGenreFilter('all'); }}
                  icon={SearchX}
                  accentStyle="acid"
                />
              ) : null}

              {liveArtists.length > 0 && (
                <div className={filteredArtists.length > 0 ? "pt-8 border-t-2 border-dashed border-[var(--ink)]" : ""}>
                  <div className="text-xs font-mono text-[var(--ink-mute)] uppercase mb-4 tracking-wider">
                    Global Artist Matches ({liveArtists.length})
                  </div>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {liveArtists.map((art) => (
                      <div
                        key={art.id}
                        className="brutal-card-static p-0 overflow-hidden flex flex-col justify-between bg-white relative group"
                      >
                        <div
                          className="cursor-pointer"
                          onClick={() =>
                            setSelectedWikiArtist({
                              id: art.id,
                              name: art.name,
                              scene: art.scene || 'Global Artist',
                              image_url: art.image_url,
                              bio: art.tagline || art.bio,
                              tagline: art.tagline,
                              era: art.era || 'Contemporary'
                            })
                          }
                        >
                          <div className="aspect-[4/3] relative overflow-hidden bg-black border-b-2 border-[var(--ink)]">
                            <img
                              src={art.image_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800'}
                              alt={art.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          </div>

                          <div className="p-5">
                            <div className="meta-ink text-xs text-[var(--hyperpop)]">{art.scene}</div>
                            <div className="font-display font-black text-2xl tracking-tighter mt-1 text-[var(--ink)]">
                              {art.name}
                            </div>
                            <p className="font-editorial italic text-sm mt-2 text-[var(--ink-soft)] line-clamp-2">
                              {art.tagline || art.bio}
                            </p>
                          </div>
                        </div>

                        <div className="p-4 bg-[var(--parchment-deep)] border-t-2 border-[var(--ink)] flex justify-end">
                          <button
                            className="brutal-btn bg-[var(--ink)] text-[var(--parchment)] !py-1 !px-3 text-xs flex items-center gap-1"
                            onClick={() =>
                              setSelectedWikiArtist({
                                id: art.id,
                                name: art.name,
                                scene: art.scene || 'Global Artist',
                                image_url: art.image_url,
                                bio: art.tagline || art.bio,
                                tagline: art.tagline,
                                era: art.era || 'Contemporary'
                              })
                            }
                          >
                            <BookOpen size={13} />
                            <span>Explore Wiki</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= TRACKS TAB ================= */}
          {activeTab === 'tracks' && (
            <div className="space-y-10">
              {filteredTracks.length > 0 ? (
                <div>
                  <div className="text-xs font-mono text-[var(--ink-mute)] uppercase mb-4 tracking-wider">
                    Archive Tracks ({filteredTracks.length})
                  </div>
                  <div className="divide-y-2 divide-[var(--ink)] border-2 border-[var(--ink)] bg-white">
                    {filteredTracks.map((track) => {
                      const isCurrent = currentTrack?.id === track.id;
                      const isPlayingThis = isCurrent && globalIsPlaying;

                      return (
                        <div
                          key={track.id}
                          className="p-4 flex items-center justify-between gap-4 hover:bg-[var(--parchment)] transition-colors"
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <button
                              onClick={() => {
                                if (isCurrent) {
                                  togglePlay();
                                } else {
                                  playTrack(track);
                                }
                              }}
                              className="w-10 h-10 border-2 border-[var(--ink)] bg-[var(--ink)] text-[var(--parchment)] flex items-center justify-center shrink-0 hover:bg-[var(--hyperpop)] transition-colors"
                            >
                              {isPlayingThis ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
                            </button>

                            <div className="min-w-0">
                              <span className="font-display font-bold text-base text-[var(--ink)] truncate block">
                                {track.title}
                              </span>
                              <span className="meta-ink text-xs text-[var(--ink-soft)] truncate block">
                                {track.artist_name}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            {track.preview_url && (
                              <button
                                onClick={() => toggleAudioPreview(track.preview_url!)}
                                className="brutal-btn bg-white text-[var(--ink)] !py-1 !px-2.5 text-xs flex items-center gap-1"
                              >
                                {playingPreview === track.preview_url ? <Pause size={12} /> : <Play size={12} />}
                                <span>Preview Audio</span>
                              </button>
                            )}

                            <button
                              onClick={() => handleEditTrack(track)}
                              className="p-1 hover:bg-gray-200 text-[var(--ink)] border border-black rounded"
                              title="Edit Track Title"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteTrack(track.id)}
                              className="p-1 hover:bg-red-500 hover:text-white text-[var(--ink)] border border-black rounded"
                              title="Delete Track"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : liveSongs.length === 0 ? (
                <NoContent
                  title="NO MATCHING TRACKS FOUND"
                  description={searchQuery ? `No track entries match your search query "${searchQuery.trim()}".` : "No tracks found in this selection."}
                  tag="TRACK_VOID"
                  actionLabel="Reset Search Filters"
                  onAction={() => { setSearchQuery(''); setEraFilter('all'); setGenreFilter('all'); }}
                  icon={SearchX}
                  accentStyle="dark"
                />
              ) : null}

              {liveSongs.length > 0 && (
                <div className={filteredTracks.length > 0 ? "pt-8 border-t-2 border-dashed border-[var(--ink)]" : ""}>
                  <div className="text-xs font-mono text-[var(--ink-mute)] uppercase mb-4 tracking-wider">
                    Global Song Search Results ({liveSongs.length})
                  </div>
                  <div className="divide-y-2 divide-[var(--ink)] border-2 border-[var(--ink)] bg-white">
                    {liveSongs.map((song) => {
                      const isImported = importedIds[song.id];

                      return (
                        <div
                          key={song.id}
                          className="p-4 flex items-center justify-between gap-4 hover:bg-[var(--parchment)] transition-colors"
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <img
                              src={song.cover_art_url}
                              alt={song.title}
                              className="w-12 h-12 object-cover border border-[var(--ink)] shrink-0"
                            />
                            <div className="min-w-0">
                              <span className="font-display font-bold text-base text-[var(--ink)] truncate block">
                                {song.title}
                              </span>
                              <span className="meta-ink text-xs text-[var(--ink-soft)] truncate block">
                                {song.artist_name} · {song.album_title}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {song.preview_url && (
                              <button
                                onClick={() => toggleAudioPreview(song.preview_url)}
                                className="brutal-btn bg-white text-[var(--ink)] !py-1 !px-2.5 text-xs flex items-center gap-1"
                              >
                                {playingPreview === song.preview_url ? <Pause size={12} /> : <Play size={12} />}
                                <span>Preview</span>
                              </button>
                            )}

                            <button
                              disabled={isImported || busyId === song.id}
                              onClick={() => handleImportTrack(song)}
                              className={`brutal-btn !py-1 !px-2.5 text-xs flex items-center gap-1 ${
                                isImported
                                  ? 'bg-green-100 text-green-800 border-green-800 cursor-default'
                                  : 'bg-[var(--ink)] text-[var(--parchment)]'
                              }`}
                            >
                              {busyId === song.id ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : isImported ? (
                                <>
                                  <CheckCircle size={12} />
                                  <span>In Archive</span>
                                </>
                              ) : (
                                <>
                                  <PlusCircle size={12} />
                                  <span>Import Track</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= LORE TAB ================= */}
          {activeTab === 'lore' && (
            <div className="space-y-10">
              {filteredLore.length === 0 && filteredTheories.length === 0 ? (
                <NoContent
                  title="NO MATCHING LORE OR THEORIES"
                  description={searchQuery ? `No lore entries or theories match your query "${searchQuery.trim()}".` : "No lore entries or theories available."}
                  tag="LORE_VOID"
                  actionLabel="Reset Search Filters"
                  onAction={() => { setSearchQuery(''); setEraFilter('all'); setGenreFilter('all'); }}
                  icon={SearchX}
                  accentStyle="hyperpop"
                />
              ) : (
                <>
                  {filteredLore.length > 0 && (
                    <div>
                      <div className="text-xs font-mono text-[var(--ink-mute)] uppercase mb-4 tracking-wider">
                        Lore Archive Entries ({filteredLore.length})
                      </div>
                      <div className="grid md:grid-cols-2 gap-6">
                        {filteredLore.map((entry) => (
                          <div
                            key={entry.id}
                            className="border-2 border-[var(--ink)] bg-white p-6 brutal-shadow flex flex-col justify-between"
                          >
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <span className="meta-ink text-xs text-[var(--hyperpop)] uppercase">
                                  {entry.depth} Lore · By {entry.author}
                                </span>
                                {canDeleteLore(entry) && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      handleDeleteLore(entry.id);
                                    }}
                                    className="p-1 hover:bg-red-500 hover:text-white text-[var(--ink)] border border-black rounded"
                                    title="Delete Lore Entry"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                )}
                              </div>
                              <Link to={`/lore/${entry.id}`} className="font-display font-black text-2xl text-[var(--ink)] mb-2 block hover:underline">
                                {entry.title}
                              </Link>
                              <p className="font-editorial italic text-sm text-[var(--ink-soft)] line-clamp-3">
                                {entry.excerpt}
                              </p>
                            </div>
                            <div className="mt-4 pt-3 border-t border-[var(--ink)]/20 flex justify-end">
                              <Link to={`/lore/${entry.id}`} className="brutal-btn brutal-btn-sm invert font-bold text-xs">
                                Read Lore Entry →
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {filteredTheories.length > 0 && (
                    <div className={filteredLore.length > 0 ? "pt-8 border-t-2 border-dashed border-[var(--ink)]" : ""}>
                      <div className="text-xs font-mono text-[var(--ink-mute)] uppercase mb-4 tracking-wider">
                        Community Theories ({filteredTheories.length})
                      </div>
                      <div className="grid md:grid-cols-2 gap-6">
                        {filteredTheories.map((theory) => (
                          <Link
                            key={theory.id}
                            to={`/theory/${theory.id}`}
                            className="border-2 border-[var(--ink)] bg-white p-6 brutal-shadow hover:-translate-y-1 transition-transform block"
                          >
                            <div className="meta-ink text-xs text-[var(--ink-mute)] mb-2 uppercase">
                              {theory.stance || 'Perspective'} · By {theory.author}
                            </div>
                            <h3 className="font-display font-bold text-xl text-[var(--ink)] mb-2">
                              {theory.title}
                            </h3>
                            <p className="font-editorial italic text-sm text-[var(--ink-soft)] line-clamp-2">
                              {theory.summary || theory.abstract}
                            </p>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </>
      )}

      {/* Operational Health & SLA Auditor Modal */}
      {isHealthModalOpen && healthReport && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white border-4 border-[var(--ink)] p-6 max-w-2xl w-full brutal-shadow max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-4 mb-6">
              <div className="flex items-center gap-2">
                <Activity size={20} className="text-green-600" />
                <h3 className="font-display font-black text-2xl uppercase text-[var(--ink)]">
                  Explore Subsystem SLA & Health Report
                </h3>
              </div>
              <button
                onClick={() => setIsHealthModalOpen(false)}
                className="p-1 border border-[var(--ink)] hover:bg-[var(--acid)] text-[var(--ink)]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 mb-6">
              <div className="border-2 border-[var(--ink)] p-4 bg-[var(--parchment)]">
                <div className="text-xs font-mono uppercase text-[var(--ink-mute)]">System Status</div>
                <div className="text-lg font-mono font-bold text-green-700 uppercase flex items-center gap-1.5 mt-1">
                  <ShieldCheck size={18} />
                  <span>{healthReport.freshness_sla_met ? 'SLA MET (HEALTHY)' : 'SLA WARNING'}</span>
                </div>
              </div>

              <div className="border-2 border-[var(--ink)] p-4 bg-[var(--parchment)]">
                <div className="text-xs font-mono uppercase text-[var(--ink-mute)]">P95 Feed Latency</div>
                <div className="text-2xl font-mono font-black text-[var(--ink)] mt-1">
                  {healthReport.latency_p95_ms} ms
                </div>
              </div>

              <div className="border-2 border-[var(--ink)] p-4 bg-[var(--parchment)]">
                <div className="text-xs font-mono uppercase text-[var(--ink-mute)]">Search Relevance Quality</div>
                <div className="text-2xl font-mono font-black text-[var(--ink)] mt-1">
                  {healthReport.search_quality_score}%
                </div>
              </div>

              <div className="border-2 border-[var(--ink)] p-4 bg-[var(--parchment)]">
                <div className="text-xs font-mono uppercase text-[var(--ink-mute)]">Broken Artwork Defect Rate</div>
                <div className="text-2xl font-mono font-black text-green-600 mt-1">
                  {healthReport.broken_artwork_count} Defective Assets
                </div>
              </div>
            </div>

            <div className="border-2 border-[var(--ink)] p-4 bg-gray-50 mb-6 font-mono text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Active A/B Experiments Count:</span>
                <span className="font-bold text-blue-900">{healthReport.active_experiments_count} active variants</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Stale Metadata Threshold:</span>
                <span className="font-bold">{healthReport.stale_metadata_count} stale items</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Memory Cache Engine:</span>
                <span className="font-bold text-green-700">Firestore Dual-Store Synchronized</span>
              </div>
            </div>

            <div className="border-t-2 border-[var(--ink)] pt-4 flex justify-end">
              <button
                onClick={() => setIsHealthModalOpen(false)}
                className="brutal-btn bg-[var(--ink)] text-[var(--parchment)] px-6 py-2 font-bold text-sm"
              >
                Close Audit Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Prompt Modal for In-App System Input */}
      <PromptModal
        isOpen={promptState.isOpen}
        title={promptState.title}
        message={promptState.message}
        defaultValue={promptState.defaultValue}
        placeholder={promptState.placeholder}
        confirmText={promptState.confirmText}
        onConfirm={promptState.onConfirm}
        onClose={() => setPromptState((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Wiki Modal Integration */}
      {selectedWikiArtist && (
        <ArtistWikiModal
          artist={selectedWikiArtist}
          onClose={() => setSelectedWikiArtist(null)}
        />
      )}
    </div>
  );
};

export default Explore;

