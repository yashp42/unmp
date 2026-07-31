import React, { useEffect, useState, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Plus, Trash2, Edit2, Loader2, Sparkles, User, Bookmark, FolderPlus, 
  FileText, Music, ExternalLink, Check, Share2, Upload, Download, Key, 
  ShieldCheck, Copy, Camera, Globe, X, Play, Pause, Heart, RefreshCw, AlertCircle,
  Activity, Shield, Sliders, PieChart, Smartphone, Lock, AlertTriangle, Cpu
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { usePlayer } from '../lib/player';
import { Collection, Album, Track, Artist, LoreEntry, TasteGraph, DeviceSession } from '../types';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';

export const MyWorld: React.FC = () => {
  const { user, refreshUser, logout } = useAuth();
  const { currentTrack, isPlaying, playTrack, togglePlay } = usePlayer();
  const location = useLocation();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'collections' | 'saves' | 'my-lore' | 'write' | 'spotify' | 'profile' | 'taste-graph' | 'security'>(
    (location.state as any)?.tab || 'collections'
  );

  const [collections, setCollections] = useState<Collection[]>([]);
  const [saves, setSaves] = useState<{ saved_albums: Album[]; saved_tracks: Track[] }>({
    saved_albums: [],
    saved_tracks: []
  });
  const [myLoreEntries, setMyLoreEntries] = useState<LoreEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Spotify state
  const [spotifyHandleInput, setSpotifyHandleInput] = useState('');
  const [connectingSpotify, setConnectingSpotify] = useState(false);
  const [forkingColId, setForkingColId] = useState<string | null>(null);

  // New & Edit Collection state
  const [colTitle, setColTitle] = useState('');
  const [colNote, setColNote] = useState('');
  const [creatingCol, setCreatingCol] = useState(false);
  const [editingCollection, setEditingCollection] = useState<Collection | null>(null);
  const [editColTitle, setEditColTitle] = useState('');
  const [editColNote, setEditColNote] = useState('');
  const [savingColEdit, setSavingColEdit] = useState(false);

  // Edit Profile state
  const [profileForm, setProfileForm] = useState({
    display_name: '',
    bio: '',
    avatar_url: '',
    favorite_genres: [] as string[],
    patron_album_id: ''
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [genreInput, setGenreInput] = useState('');
  const [copiedToken, setCopiedToken] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Personal Access Tokens state
  const [patTokens, setPatTokens] = useState<any[]>([]);
  const [newPatLabel, setNewPatLabel] = useState('');
  const [generatingPat, setGeneratingPat] = useState(false);
  const [copiedPatId, setCopiedPatId] = useState<string | null>(null);

  // Taste Graph & Intelligence state
  const [tasteGraph, setTasteGraph] = useState<TasteGraph | null>(user?.taste_graph || null);
  const [calibrationGenres, setCalibrationGenres] = useState<string[]>(user?.favorite_genres || ['Neo-Soul', 'Ambient', 'Experimental']);
  const [calibrationPatron, setCalibrationPatron] = useState<string>(user?.patron_album_id || 'blonde');
  const [calibrating, setCalibrating] = useState(false);

  // Security & Device Sessions state
  const [sessions, setSessions] = useState<DeviceSession[]>([]);
  const [pwdTestInput, setPwdTestInput] = useState('');
  const [pwdResult, setPwdResult] = useState<{ valid: boolean; score: number; errors: string[]; suggestions: string[] } | null>(null);
  const [purgingAccount, setPurgingAccount] = useState(false);
  const [confirmPurgeOpen, setConfirmPurgeOpen] = useState(false);

  // Write Lore state
  const [loreForm, setLoreForm] = useState({
    title: '',
    body: '',
    excerpt: '',
    depth: 'community' as 'casual' | 'community' | 'deep',
    album_id: '',
    track_id: ''
  });
  const [publishingLore, setPublishingLore] = useState(false);

  const fetchUserData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [cols, svs, allLore, tokens, tgRes, sessRes] = await Promise.all([
        api.getMyCollections(),
        api.getSaves(),
        api.getLoreList(),
        api.getPersonalTokens().catch(() => []),
        api.getTasteGraph().catch(() => null),
        api.getSessions().catch(() => ({ sessions: [] }))
      ]);

      setCollections(Array.isArray(cols) ? cols : []);
      setSaves({
        saved_albums: Array.isArray(svs?.saved_albums) ? svs.saved_albums : [],
        saved_tracks: Array.isArray(svs?.saved_tracks) ? svs.saved_tracks : []
      });
      setPatTokens(Array.isArray(tokens) ? tokens : []);
      if (tgRes?.taste_graph) setTasteGraph(tgRes.taste_graph);
      if (sessRes?.sessions && Array.isArray(sessRes.sessions)) setSessions(sessRes.sessions);

      // Filter lore written by current user
      const loreList = Array.isArray(allLore) ? allLore : [];
      const userLore = loreList.filter(
        (l) => l && (l.author?.toLowerCase() === user.handle?.toLowerCase() || l.author?.toLowerCase() === user.display_name?.toLowerCase())
      );
      setMyLoreEntries(userLore);
    } catch (e) {
      console.error('Failed to load user data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchUserData();
      setProfileForm({
        display_name: user.display_name || '',
        bio: user.bio || '',
        avatar_url: user.avatar_url || '',
        favorite_genres: user.favorite_genres || [],
        patron_album_id: user.patron_album_id || ''
      });
    }
  }, [user]);

  useEffect(() => {
    const handleOAuthMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost')) return;
      if (event.data?.type === 'SPOTIFY_AUTH_SUCCESS') {
        refreshUser();
      }
    };
    window.addEventListener('message', handleOAuthMessage);
    return () => window.removeEventListener('message', handleOAuthMessage);
  }, [refreshUser]);

  if (!user) return null;

  const showStatus = (type: 'success' | 'error', text: string) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg(null), 3500);
  };

  // --- AVATAR MANAGEMENT ---
  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showStatus('error', 'Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showStatus('error', 'File size exceeds 5MB limit.');
      return;
    }

    setUploadingAvatar(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        try {
          const res = await api.uploadAvatar(dataUrl);
          setProfileForm((prev) => ({ ...prev, avatar_url: res.avatar_url }));
          await refreshUser();
          showStatus('success', 'Profile photo updated successfully!');
        } catch (err) {
          console.error('Failed to upload avatar:', err);
          showStatus('error', 'Failed to upload photo file.');
        } finally {
          setUploadingAvatar(false);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = async () => {
    setUploadingAvatar(true);
    try {
      await api.removeAvatar();
      setProfileForm((prev) => ({ ...prev, avatar_url: '' }));
      await refreshUser();
      showStatus('success', 'Profile photo deleted. Generic creative curator artwork applied.');
    } catch (err) {
      console.error(err);
      showStatus('error', 'Failed to remove photo.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  // --- SAVED ITEMS DELETE HANDLERS ---
  const handleUnsaveAlbum = async (albumId: string) => {
    try {
      await api.toggleSaveAlbum(albumId);
      setSaves((prev) => ({
        ...prev,
        saved_albums: prev.saved_albums.filter((a) => a.id !== albumId)
      }));
      showStatus('success', 'Album removed from saved items.');
    } catch (err) {
      console.error(err);
      showStatus('error', 'Failed to unsave album.');
    }
  };

  const handleUnsaveTrack = async (trackId: string) => {
    try {
      await api.toggleSaveTrack(trackId);
      setSaves((prev) => ({
        ...prev,
        saved_tracks: prev.saved_tracks.filter((t) => t.id !== trackId)
      }));
      showStatus('success', 'Track removed from saved items.');
    } catch (err) {
      console.error(err);
      showStatus('error', 'Failed to unsave track.');
    }
  };

  // --- COLLECTION MANAGEMENT ---
  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!colTitle.trim() || creatingCol) return;
    setCreatingCol(true);
    try {
      const newCol = await api.createCollection({
        title: colTitle.trim(),
        note: colNote.trim()
      });
      setCollections((prev) => [newCol, ...prev]);
      setColTitle('');
      setColNote('');
      showStatus('success', 'Collection created successfully!');
    } catch (err) {
      console.error(err);
      showStatus('error', 'Failed to create collection.');
    } finally {
      setCreatingCol(false);
    }
  };

  const handleSaveCollectionEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCollection || !editColTitle.trim()) return;
    setSavingColEdit(true);
    try {
      const updated = await api.updateCollection(editingCollection.id, {
        title: editColTitle.trim(),
        note: editColNote.trim()
      });
      setCollections((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setEditingCollection(null);
      showStatus('success', 'Collection updated.');
    } catch (err) {
      console.error(err);
      showStatus('error', 'Failed to update collection.');
    } finally {
      setSavingColEdit(false);
    }
  };

  const handleDeleteCollection = async (id: string) => {
    try {
      await api.deleteCollection(id);
      setCollections((prev) => prev.filter((c) => c.id !== id));
      showStatus('success', 'Collection deleted.');
    } catch (err: any) {
      console.error(err);
      showStatus('error', err.message || 'Failed to delete collection.');
    }
  };

  const handleForkToSpotify = async (col: Collection) => {
    setForkingColId(col.id);
    try {
      const res = await api.exportSpotifyPlaylist({
        collection_id: col.id,
        title: col.title,
        item_ids: col.item_ids
      });
      const updatedCols = await api.getMyCollections();
      setCollections(updatedCols);
      showStatus('success', res.message || `Exported "${col.title}" to Spotify!`);
    } catch (err) {
      console.error(err);
      showStatus('error', 'Failed to export playlist to Spotify.');
    } finally {
      setForkingColId(null);
    }
  };

  // --- LORE MANAGEMENT ---
  const handlePublishLore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loreForm.title.trim() || !loreForm.body.trim() || publishingLore) return;
    setPublishingLore(true);
    try {
      const created = await api.createLore({
        title: loreForm.title.trim(),
        body: loreForm.body.trim(),
        excerpt: loreForm.excerpt.trim() || loreForm.body.slice(0, 140) + '...',
        depth: loreForm.depth,
        album_id: loreForm.album_id || undefined,
        track_id: loreForm.track_id || undefined
      });
      setMyLoreEntries((prev) => [created, ...prev]);
      setLoreForm({ title: '', body: '', excerpt: '', depth: 'community', album_id: '', track_id: '' });
      showStatus('success', 'Lore published to the archive graph!');
      navigate(`/lore/${created.id}`);
    } catch (err) {
      console.error(err);
      showStatus('error', 'Failed to publish lore.');
    } finally {
      setPublishingLore(false);
    }
  };

  const handleDeleteLore = async (id: string) => {
    try {
      await api.deleteLore(id);
      setMyLoreEntries((prev) => prev.filter((l) => l.id !== id));
      showStatus('success', 'Lore entry deleted.');
    } catch (err: any) {
      console.error(err);
      showStatus('error', err.message || 'Failed to delete lore entry.');
    }
  };

  // --- PROFILE SETTINGS & INTEGRATIONS ---
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.updateProfile(profileForm);
      await refreshUser();
      showStatus('success', 'Profile updated successfully!');
    } catch (err) {
      console.error(err);
      showStatus('error', 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleConnectSpotify = async (username?: string) => {
    setConnectingSpotify(true);
    try {
      if (username) {
        await api.connectSpotify(username);
        await refreshUser();
        showStatus('success', 'Spotify account linked!');
      } else {
        const { url } = await api.getSpotifyAuthUrl();
        const authPopup = window.open(url, 'spotify_oauth_popup', 'width=600,height=700');
        if (!authPopup) {
          showStatus('error', 'Please allow popups to connect Spotify.');
        }
      }
      setSpotifyHandleInput('');
    } catch (err) {
      console.error('Spotify OAuth connection error:', err);
      showStatus('error', 'Spotify connection failed.');
    } finally {
      setConnectingSpotify(false);
    }
  };

  const handleDisconnectSpotify = async () => {
    try {
      await api.disconnectSpotify();
      await refreshUser();
      showStatus('success', 'Spotify account unlinked.');
    } catch (err) {
      console.error(err);
    }
  };

  // --- PAT & BACKUP ---
  const handleGeneratePat = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneratingPat(true);
    try {
      const res = await api.createPersonalToken(newPatLabel || 'CLI Integration Token');
      setPatTokens((prev) => [...prev, res.token]);
      setNewPatLabel('');
      await refreshUser();
      showStatus('success', 'Personal API Bearer token created.');
    } catch (e) {
      console.error('Failed to generate PAT token:', e);
      showStatus('error', 'Failed to generate token.');
    } finally {
      setGeneratingPat(false);
    }
  };

  const handleRevokePat = async (id: string) => {
    try {
      await api.deletePersonalToken(id);
      setPatTokens((prev) => prev.filter((t) => t.id !== id));
      await refreshUser();
      showStatus('success', 'Token revoked.');
    } catch (e) {
      console.error('Failed to revoke PAT token:', e);
    }
  };

  const handleCopyPat = (token: string, id: string) => {
    navigator.clipboard.writeText(token);
    setCopiedPatId(id);
    setTimeout(() => setCopiedPatId(null), 2000);
  };

  const handleExportBackup = async () => {
    setExportingData(true);
    try {
      const data = await api.exportUserData();
      const jsonStr = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `unmapped_backup_${user?.handle || 'archive'}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showStatus('success', 'Archive backup downloaded.');
    } catch (err) {
      console.error('Export error:', err);
      showStatus('error', 'Export failed.');
    } finally {
      setExportingData(false);
    }
  };

  // --- TASTE CALIBRATION & SECURITY HANDLERS ---
  const handleCalibrate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCalibrating(true);
    try {
      const res = await api.calibrateTaste(calibrationGenres, ['art-frank-ocean', 'art-daft-punk'], calibrationPatron);
      if (res.taste_graph) setTasteGraph(res.taste_graph);
      await refreshUser();
      showStatus('success', 'Culture Graph calibrated successfully!');
    } catch (err) {
      console.error(err);
      showStatus('error', 'Taste calibration failed.');
    } finally {
      setCalibrating(false);
    }
  };

  const handleRevokeSession = async (sessId: string) => {
    try {
      await api.revokeSession(sessId);
      setSessions((prev) => prev.filter((s) => s.id !== sessId));
      showStatus('success', 'Session revoked.');
    } catch (err) {
      console.error(err);
      showStatus('error', 'Failed to revoke session.');
    }
  };

  const handleRevokeOtherSessions = async () => {
    try {
      await api.revokeOtherSessions();
      setSessions((prev) => prev.filter((s) => s.is_current));
      showStatus('success', 'All other active device sessions terminated.');
    } catch (err) {
      console.error(err);
      showStatus('error', 'Failed to revoke sessions.');
    }
  };

  const handleCheckPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwdTestInput) return;
    try {
      const res = await api.checkPasswordStrength(pwdTestInput);
      setPwdResult(res);
    } catch (err) {
      console.error(err);
    }
  };

  const handlePurgeAccount = async () => {
    setPurgingAccount(true);
    try {
      await api.deleteAccountPermanently();
      logout();
      navigate('/');
    } catch (err) {
      console.error(err);
      showStatus('error', 'Account deletion failed.');
      setPurgingAccount(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1480px] w-full mx-auto px-4 md:px-6 py-8 md:py-12 space-y-8">
        <BrutalSkeleton.Hero hasMedia={true} />
        <div className="grid lg:grid-cols-12 gap-8">
          <aside className="lg:col-span-4 space-y-4">
            <BrutalSkeleton.Card mediaAspect="square" lines={3} />
          </aside>
          <main className="lg:col-span-8 space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <BrutalSkeleton.Card mediaAspect="none" lines={2} />
              <BrutalSkeleton.Card mediaAspect="none" lines={2} />
            </div>
            <BrutalSkeleton.TableRow cols={4} />
            <BrutalSkeleton.TableRow cols={4} />
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1480px] w-full mx-auto px-4 md:px-6 py-8 md:py-12 overflow-hidden">
      
      {/* Toast Alert Banner */}
      {statusMsg && (
        <div 
          className={`fixed bottom-20 right-4 z-50 p-4 border-2 border-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)] font-mono text-xs flex items-center gap-2 max-w-sm animate-in fade-in-0 duration-200 ${
            statusMsg.type === 'success' ? 'bg-[#CCFF00] text-[var(--ink)] font-bold' : 'bg-[var(--hyperpop)] text-white font-bold'
          }`}
          role="alert"
        >
          {statusMsg.type === 'success' ? <Check size={16} /> : <AlertCircle size={16} />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Header Section */}
      <div className="meta-ink mb-2 text-xs font-semibold">your space in the archive</div>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-black text-4xl sm:text-6xl lg:text-7xl tracking-tighter">
            My World.
          </h1>
          <p className="font-editorial italic text-lg sm:text-xl md:text-2xl mt-2 max-w-2xl text-[var(--ink-soft)] leading-relaxed">
            curated collections, saved items, published lore, and curator settings.
          </p>
        </div>
        
        <Link
          to={`/c/${user.handle}`}
          className="brutal-btn invert self-start sm:self-auto shrink-0 min-h-[42px] text-xs font-bold flex items-center gap-2"
          data-testid="my-public-profile-top"
        >
          <Globe size={14} aria-hidden="true" />
          <span>view public profile →</span>
        </Link>
      </div>

      {/* Navigation Tabs Bar with Translucent Glass Styling */}
      <div className="flex flex-wrap gap-2 mt-8 border-b-2 border-[var(--ink)] pb-3" role="tablist" aria-label="My World Navigation">
        {[
          { id: 'collections', label: `collections (${collections.length})`, icon: FolderPlus },
          { id: 'saves', label: `saved items (${saves.saved_albums.length + saves.saved_tracks.length})`, icon: Bookmark },
          { id: 'taste-graph', label: 'culture graph & scores', icon: Activity },
          { id: 'my-lore', label: `my lore (${myLoreEntries.length})`, icon: FileText },
          { id: 'write', label: 'write lore', icon: Plus },
          { id: 'spotify', label: 'spotify sync', icon: Music },
          { id: 'security', label: 'security & sessions', icon: Shield },
          { id: 'profile', label: 'edit profile & photo', icon: User }
        ].map((t) => {
          const Icon = t.icon;
          const isSelected = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`px-4 py-2.5 font-display font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all min-h-[42px] border-2 border-[var(--ink)] ${
                isSelected 
                  ? 'bg-[var(--ink)] text-[var(--parchment)] shadow-[2px_2px_0_0_var(--ink)]' 
                  : 'bg-white/80 hover:bg-white text-[var(--ink)] backdrop-blur-sm'
              }`}
              onClick={() => setTab(t.id as any)}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-12 gap-8 mt-8">
        
        {/* User Profile Card Sidebar */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="brutal-card-static p-6 bg-white/80 backdrop-blur-md">
            <div className="flex items-start gap-4">
              <div className="relative group shrink-0">
                {user.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user.handle}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).onerror = null;
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80';
                    }}
                    className="w-20 h-20 object-cover border-2 border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]"
                  />
                ) : (
                  <div className="w-20 h-20 border-2 border-[var(--ink)] bg-[var(--ink)] text-[var(--acid)] flex flex-col items-center justify-center relative overflow-hidden shadow-[2px_2px_0_0_var(--ink)]">
                    <svg className="absolute inset-0 w-full h-full opacity-35" viewBox="0 0 100 100" fill="none" aria-hidden="true">
                      <circle cx="50" cy="50" r="42" stroke="#CCFF00" strokeWidth="2" strokeDasharray="4 2" />
                      <circle cx="50" cy="50" r="28" stroke="#FF1493" strokeWidth="1.5" />
                      <circle cx="50" cy="50" r="14" stroke="#CCFF00" strokeWidth="1" />
                    </svg>
                    <span className="font-display font-black text-3xl text-[var(--acid)] relative z-10 leading-none">
                      {(user.display_name || user.handle || '?')[0]?.toUpperCase()}
                    </span>
                    <span className="font-mono text-[7px] uppercase font-bold tracking-widest text-white/90 relative z-10 mt-0.5">
                      CURATOR
                    </span>
                  </div>
                )}

                {/* Change photo hover button overlay */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-mono font-bold"
                  title="Upload New Profile Photo"
                >
                  <Camera size={16} className="mb-0.5" />
                  <span>upload photo</span>
                </button>
              </div>

              <div className="flex-1 min-w-0">
                <div className="meta-ink text-xs truncate">@{user.handle}</div>
                <div className="font-display font-black text-2xl tracking-tight truncate">
                  {user.display_name || user.handle}
                </div>
                <div className="tag-chip mt-2 inline-block font-mono text-[10px] uppercase font-bold bg-[var(--acid)] text-[var(--ink)]">
                  {user.role} curator
                </div>
              </div>
            </div>

            <p className="font-editorial italic mt-4 text-base text-[var(--ink-soft)] leading-relaxed">
              {user.bio || 'no curator bio set yet.'}
            </p>

            <div className="flex flex-wrap gap-1.5 mt-4">
              {(user.favorite_genres || []).map((g, idx) => (
                <span key={idx} className="tag-chip text-[10px] font-bold bg-[var(--parchment-deep)] border border-[var(--ink)]">
                  {g}
                </span>
              ))}
            </div>

            {/* Photo Avatar Action Buttons */}
            <div className="mt-5 pt-4 border-t border-[var(--ink)]/20 space-y-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  className="brutal-btn brutal-btn-sm invert flex-1 justify-center font-bold"
                >
                  <Upload size={13} aria-hidden="true" />
                  <span>{uploadingAvatar ? 'uploading…' : 'upload photo'}</span>
                </button>

                {user.avatar_url && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    disabled={uploadingAvatar}
                    className="brutal-btn brutal-btn-sm danger"
                    title="Remove custom profile photo"
                    aria-label="Remove profile photo"
                  >
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                )}
              </div>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleAvatarFileChange}
                accept="image/*"
                className="hidden"
              />
            </div>

            {/* Spotify Status Pill */}
            <div className="mt-5 pt-4 border-t border-[var(--ink)]/20">
              {user.spotify_connected ? (
                <div className="brutal-card-static p-3 bg-white space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-5 h-5 bg-[#1DB954] border border-[var(--ink)] text-black flex items-center justify-center font-bold shrink-0">
                        <Music size={11} />
                      </div>
                      <div className="truncate">
                        <div className="font-display font-bold text-xs text-[var(--ink)]">Spotify Linked</div>
                        <div className="meta-ink text-[10px] truncate">@{user.spotify_username || user.handle}</div>
                      </div>
                    </div>
                    <span className="tag-chip bg-[#1DB954] text-black font-bold border border-[var(--ink)] !text-[9px] !py-0.5 !px-1.5 shrink-0">
                      Active
                    </span>
                  </div>
                  <button
                    onClick={handleDisconnectSpotify}
                    className="w-full brutal-btn brutal-btn-sm danger text-[11px] font-bold justify-center"
                  >
                    <span>Disconnect Spotify</span>
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => handleConnectSpotify()}
                  disabled={connectingSpotify}
                  className="w-full brutal-btn spotify text-xs justify-center py-2.5"
                >
                  <Music size={14} aria-hidden="true" />
                  <span>{connectingSpotify ? 'connecting…' : 'connect spotify account'}</span>
                </button>
              )}
            </div>

          </div>
        </aside>

        {/* Main Tab Content */}
        <div className="lg:col-span-8 min-w-0">
          
          {/* TAB: COLLECTIONS */}
          {tab === 'collections' && (
            <div className="space-y-8">
              <div className="brutal-card-static p-6 bg-white/90 backdrop-blur-md">
                <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter mb-3">
                  start a new collection.
                </h2>
                <form onSubmit={handleCreateCollection} className="space-y-3" data-testid="new-collection-form">
                  <input
                    className="brutal-input min-h-[44px]"
                    placeholder="Collection title (e.g., late night highway drives)"
                    value={colTitle}
                    onChange={(e) => setColTitle(e.target.value)}
                    required
                  />
                  <textarea
                    className="brutal-input font-editorial text-lg"
                    placeholder="A curator note or manifesto for this collection…"
                    value={colNote}
                    onChange={(e) => setColNote(e.target.value)}
                    rows={2}
                  />
                  <button
                    type="submit"
                    className="brutal-btn accent text-xs font-bold min-h-[42px] px-6"
                    disabled={creatingCol}
                  >
                    {creatingCol ? 'creating collection…' : 'create collection'}
                  </button>
                </form>
              </div>

              <div>
                <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter mb-4">
                  your collections ({collections.length}).
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {collections.map((col) => (
                    <div key={col.id} className="brutal-card-static p-5 flex flex-col justify-between bg-white/90 backdrop-blur-sm">
                      <div>
                        <div className="flex items-center justify-between text-[10px] meta-ink">
                          <span>{new Date(col.created_at).toLocaleDateString()}</span>
                          {col.spotify_playlist_url && (
                            <span className="text-[#1DB954] font-bold flex items-center gap-1">
                              <Check size={12} /> Synced to Spotify
                            </span>
                          )}
                        </div>
                        <div className="font-display font-bold text-xl mt-1 leading-snug">{col.title}</div>
                        <p className="font-editorial italic text-base mt-2 text-[var(--ink-soft)] leading-relaxed">
                          {col.note || '—'}
                        </p>
                      </div>

                      {/* Action buttons bar */}
                      <div className="mt-5 pt-3 border-t border-[var(--ink)]/20 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCollection(col);
                              setEditColTitle(col.title);
                              setEditColNote(col.note || '');
                            }}
                            className="brutal-btn brutal-btn-sm invert font-bold"
                            title="Edit collection details"
                          >
                            <Edit2 size={12} />
                            <span>edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteCollection(col.id)}
                            className="brutal-btn brutal-btn-sm danger font-bold"
                            title="Delete collection"
                            aria-label="Delete collection"
                          >
                            <Trash2 size={12} />
                            <span>delete</span>
                          </button>
                        </div>

                        {col.spotify_playlist_url ? (
                          <a
                            href={col.spotify_playlist_url}
                            target="_blank"
                            rel="noreferrer"
                            className="brutal-btn brutal-btn-sm spotify font-bold"
                          >
                            <ExternalLink size={12} />
                            <span>Spotify</span>
                          </a>
                        ) : (
                          <button
                            onClick={() => handleForkToSpotify(col)}
                            disabled={forkingColId === col.id}
                            className="brutal-btn brutal-btn-sm spotify font-bold"
                          >
                            <Music size={12} />
                            <span>{forkingColId === col.id ? 'forking…' : 'fork to spotify'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {collections.length === 0 && (
                    <div className="col-span-full p-8 text-center brutal-card-static bg-white border-2 border-[var(--ink)] space-y-4">
                      <p className="font-editorial italic text-xl text-[var(--ink-soft)]">
                        No collections created yet. Build custom mix archives, track lists, and sample maps.
                      </p>
                      <button
                        onClick={() => {
                          const input = document.querySelector('input[placeholder*="Collection title"]') as HTMLInputElement;
                          if (input) input.focus();
                        }}
                        className="brutal-btn acid text-xs font-bold inline-flex items-center gap-2"
                      >
                        <FolderPlus size={14} />
                        <span>Create Your First Collection</span>
                      </button>
                    </div>
                  )}

                </div>
              </div>

              {/* Edit Collection Modal */}
              {editingCollection && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                  <div className="brutal-card-static max-w-lg w-full p-6 bg-white space-y-4 animate-in zoom-in-95 duration-150">
                    <div className="flex items-center justify-between border-b border-[var(--ink)]/20 pb-3">
                      <h3 className="font-display font-bold text-xl">Edit Collection</h3>
                      <button
                        onClick={() => setEditingCollection(null)}
                        className="p-1 hover:bg-gray-100 rounded"
                        aria-label="Close modal"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    <form onSubmit={handleSaveCollectionEdit} className="space-y-3">
                      <div>
                        <label className="meta-ink block mb-1">Title</label>
                        <input
                          className="brutal-input min-h-[44px]"
                          value={editColTitle}
                          onChange={(e) => setEditColTitle(e.target.value)}
                          required
                        />
                      </div>

                      <div>
                        <label className="meta-ink block mb-1">Curator Note</label>
                        <textarea
                          className="brutal-input font-editorial text-lg"
                          rows={3}
                          value={editColNote}
                          onChange={(e) => setEditColNote(e.target.value)}
                        />
                      </div>

                      <div className="flex justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setEditingCollection(null)}
                          className="brutal-btn invert text-xs"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={savingColEdit}
                          className="brutal-btn accent text-xs font-bold"
                        >
                          {savingColEdit ? 'Saving…' : 'Save Changes'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB: SAVED ITEMS (ALBUMS & TRACKS) */}
          {tab === 'saves' && (
            <div className="space-y-8">
              
              {/* Saved Albums Section */}
              <div>
                <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter mb-4">
                  saved albums ({saves.saved_albums.length}).
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {saves.saved_albums.map((alb) => (
                    <div
                      key={alb.id}
                      className="brutal-card p-5 flex items-center justify-between gap-3 bg-white/90 backdrop-blur-sm"
                    >
                      <Link to={`/album/${alb.id}`} className="min-w-0 flex-1 group">
                        <div className="meta-ink text-xs">{alb.year} · {alb.artist_name || 'Artist'}</div>
                        <div className="font-display font-bold text-xl truncate group-hover:underline">{alb.title}</div>
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleUnsaveAlbum(alb.id)}
                        className="brutal-btn brutal-btn-sm danger font-bold shrink-0"
                        title="Remove from saved albums"
                        aria-label={`Unsave album ${alb.title}`}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                        <span>unsave</span>
                      </button>
                    </div>
                  ))}

                  {saves.saved_albums.length === 0 && (
                    <div className="col-span-full p-8 text-center brutal-card-static bg-white border-2 border-[var(--ink)] space-y-3">
                      <p className="font-editorial italic text-lg text-[var(--ink-soft)]">
                        No saved albums yet. Explore the archive to save your favorite releases.
                      </p>
                      <Link to="/explore" className="brutal-btn accent text-xs font-bold inline-flex items-center gap-2">
                        <span>Explore Albums & Universes →</span>
                      </Link>
                    </div>
                  )}

                </div>
              </div>

              {/* Saved Tracks Section */}
              <div>
                <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter mb-4">
                  saved tracks ({saves.saved_tracks.length}).
                </h2>

                <div className="divide-y-2 divide-[var(--ink)] border-2 border-[var(--ink)] bg-white/90 backdrop-blur-sm brutal-shadow">
                  {saves.saved_tracks.map((trk) => {
                    const isCurrentlyPlaying = currentTrack?.id === trk.id && isPlaying;
                    return (
                      <div
                        key={trk.id}
                        className="flex items-center justify-between p-4 hover:bg-[var(--parchment)] transition-colors gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (currentTrack?.id === trk.id) {
                                togglePlay();
                              } else {
                                playTrack(trk, saves.saved_tracks);
                              }
                            }}
                            className="p-2 border border-[var(--ink)] bg-[var(--acid)] text-[var(--ink)] hover:scale-105 transition-transform shrink-0"
                            aria-label={isCurrentlyPlaying ? 'Pause track' : 'Play track'}
                          >
                            {isCurrentlyPlaying ? <Pause size={14} /> : <Play size={14} />}
                          </button>

                          <Link to={`/track/${trk.id}`} className="min-w-0 flex-1 group">
                            <div className="font-display font-bold text-base sm:text-lg truncate group-hover:underline">
                              {trk.title}
                            </div>
                            <div className="meta-ink text-xs truncate">{trk.artist_name || 'Artist'}</div>
                          </Link>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="meta-ink text-xs font-mono">{trk.duration}</span>
                          <button
                            type="button"
                            onClick={() => handleUnsaveTrack(trk.id)}
                            className="brutal-btn brutal-btn-sm danger font-bold"
                            title="Remove from saved tracks"
                            aria-label={`Unsave track ${trk.title}`}
                          >
                            <Trash2 size={13} aria-hidden="true" />
                            <span>unsave</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {saves.saved_tracks.length === 0 && (
                    <p className="p-6 meta-ink font-editorial italic text-lg">
                      No saved tracks yet.
                    </p>
                  )}
                </div>
              </div>

            </div>
          )}

          {/* TAB: MY PUBLISHED LORE */}
          {tab === 'my-lore' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter">
                    my published lore ({myLoreEntries.length}).
                  </h2>
                  <p className="font-editorial italic text-base text-[var(--ink-soft)] mt-1">
                    close readings, essays, and notes you have contributed to the archive graph.
                  </p>
                </div>

                <button
                  onClick={() => setTab('write')}
                  className="brutal-btn acid text-xs font-bold shrink-0 flex items-center gap-1.5"
                >
                  <Plus size={14} />
                  <span>Write New Lore</span>
                </button>
              </div>

              <div className="space-y-4">
                {myLoreEntries.map((lore) => (
                  <div key={lore.id} className="brutal-card-static p-5 bg-white/90 backdrop-blur-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="meta-ink text-xs mb-1">
                        depth: {lore.depth} · {lore.votes || 0} votes
                      </div>
                      <Link to={`/lore/${lore.id}`} className="font-display font-bold text-xl hover:underline line-clamp-1">
                        {lore.title}
                      </Link>
                      <p className="font-editorial italic text-sm text-[var(--ink-soft)] mt-1 line-clamp-2">
                        {lore.excerpt}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        to={`/lore/${lore.id}`}
                        className="brutal-btn brutal-btn-sm invert font-bold"
                      >
                        view entry →
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleDeleteLore(lore.id)}
                        className="brutal-btn brutal-btn-sm danger font-bold"
                        title="Delete lore entry"
                        aria-label="Delete lore entry"
                      >
                        <Trash2 size={13} aria-hidden="true" />
                        <span>delete</span>
                      </button>
                    </div>
                  </div>
                ))}

                {myLoreEntries.length === 0 && (
                  <div className="p-8 text-center brutal-card-static bg-white/60">
                    <p className="font-editorial italic text-xl text-[var(--ink-soft)]">
                      You haven't published any lore entries yet.
                    </p>
                    <button
                      onClick={() => setTab('write')}
                      className="brutal-btn accent text-xs font-bold mt-4"
                    >
                      Write your first lore entry →
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: WRITE LORE */}
          {tab === 'write' && (
            <div>
              <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter mb-1">
                write lore for the archive.
              </h2>
              <p className="font-editorial italic text-lg text-[var(--ink-soft)] mb-6 max-w-xl">
                publish a song breakdown, historical footnote, or sonic analysis to the public graph.
              </p>

              <form onSubmit={handlePublishLore} className="brutal-card-static p-6 space-y-4 bg-white/90 backdrop-blur-md">
                <div>
                  <label className="meta-ink block mb-1 font-bold">Thesis / Title</label>
                  <input
                    className="brutal-input min-h-[44px]"
                    placeholder="e.g. Why the pitch shift in Nights represents a crucial divide"
                    value={loreForm.title}
                    onChange={(e) => setLoreForm({ ...loreForm, title: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label className="meta-ink block mb-1 font-bold">Body Text</label>
                  <textarea
                    className="brutal-input font-editorial text-lg min-h-[220px]"
                    placeholder="Write your close-reading analysis or historical footnote…"
                    value={loreForm.body}
                    onChange={(e) => setLoreForm({ ...loreForm, body: e.target.value })}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="meta-ink block mb-1 font-bold">Reading Depth</label>
                    <select
                      className="brutal-input min-h-[44px]"
                      value={loreForm.depth}
                      onChange={(e) => setLoreForm({ ...loreForm, depth: e.target.value as any })}
                    >
                      <option value="casual">casual read</option>
                      <option value="community">community note</option>
                      <option value="deep">deep read</option>
                    </select>
                  </div>
                  <div>
                    <label className="meta-ink block mb-1 font-bold">Link Album ID (Optional)</label>
                    <input
                      className="brutal-input min-h-[44px]"
                      placeholder="e.g. blonde"
                      value={loreForm.album_id}
                      onChange={(e) => setLoreForm({ ...loreForm, album_id: e.target.value })}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={publishingLore}
                  className="brutal-btn accent !w-full justify-center min-h-[46px] font-bold text-base"
                >
                  {publishingLore ? 'publishing lore…' : 'publish lore to the archive graph'}
                </button>
              </form>
            </div>
          )}

          {/* TAB: SPOTIFY SYNC */}
          {tab === 'spotify' && (
            <div className="space-y-8">
              <div className="brutal-card-static p-6 bg-white/90 backdrop-blur-md">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2.5 bg-[#1DB954] text-black border-2 border-[var(--ink)]">
                    <Music size={22} />
                  </div>
                  <div>
                    <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter">
                      Spotify Integration.
                    </h2>
                    <p className="meta-ink text-xs">
                      Sync custom Unmapped playlists to Spotify and stream full tracks.
                    </p>
                  </div>
                </div>

                {user.spotify_connected ? (
                  <div className="mt-6 p-4 border-2 border-[#1DB954] bg-[#1DB954]/10 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="tag-chip bg-[#1DB954] text-black font-bold text-[10px]">
                          ACTIVE SPOTIFY SYNC
                        </span>
                        <div className="font-display font-bold text-2xl mt-1">
                          @{user.spotify_username || user.handle}
                        </div>
                      </div>
                      <button
                        onClick={handleDisconnectSpotify}
                        className="brutal-btn invert text-xs font-bold"
                      >
                        Disconnect Account
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 space-y-4">
                    <div className="p-5 border-2 border-[var(--ink)] bg-[var(--parchment)] space-y-3">
                      <h3 className="font-display font-bold text-lg">Connect Spotify Account</h3>
                      <p className="font-editorial italic text-sm text-[var(--ink-soft)]">
                        Enter your Spotify handle to pair your account for 1-click playlist forking.
                      </p>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          className="brutal-input flex-1 min-h-[44px]"
                          placeholder="e.g. yash_patil or your spotify handle"
                          value={spotifyHandleInput}
                          onChange={(e) => setSpotifyHandleInput(e.target.value)}
                        />
                        <button
                          onClick={() => handleConnectSpotify(spotifyHandleInput.trim() || undefined)}
                          disabled={connectingSpotify}
                          className="brutal-btn bg-[#1DB954] text-black font-bold text-xs min-h-[44px] shrink-0"
                        >
                          {connectingSpotify ? 'linking…' : 'connect spotify'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: EDIT PROFILE & PHOTO */}
          {tab === 'profile' && (
            <div className="space-y-8">
              <div>
                <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter mb-1">
                  profile & curator settings.
                </h2>
                <p className="font-editorial italic text-base text-[var(--ink-soft)] max-w-xl">
                  manage your avatar photo, handle, curator manifesto, API tokens, and backup archives.
                </p>
              </div>

              {/* Photo Avatar Uploader & Main Profile Form */}
              <div className="brutal-card-static p-6 space-y-6 bg-white/90 backdrop-blur-md">
                
                {/* Avatar uploader header */}
                <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-[var(--ink)]/20">
                  <div className="relative group shrink-0 cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                    {profileForm.avatar_url || user.avatar_url ? (
                      <img
                        src={profileForm.avatar_url || user.avatar_url}
                        alt={user.handle}
                        referrerPolicy="no-referrer"
                        className="w-24 h-24 rounded-full border-2 border-[var(--ink)] object-cover shadow-[2px_2px_0_0_var(--ink)]"
                      />
                    ) : (
                      <div className="w-24 h-24 rounded-full border-2 border-[var(--ink)] bg-[var(--ink)] text-[var(--acid)] font-bold flex flex-col items-center justify-center relative overflow-hidden shadow-[2px_2px_0_0_var(--ink)]">
                        <svg className="absolute inset-0 w-full h-full opacity-35" viewBox="0 0 100 100" fill="none" aria-hidden="true">
                          <circle cx="50" cy="50" r="42" stroke="#CCFF00" strokeWidth="2" strokeDasharray="4 2" />
                          <circle cx="50" cy="50" r="28" stroke="#FF1493" strokeWidth="1.5" />
                          <circle cx="50" cy="50" r="14" stroke="#CCFF00" strokeWidth="1" />
                        </svg>
                        <span className="font-display font-black text-3xl text-[var(--acid)] relative z-10 leading-none">
                          {user.handle.slice(0, 2).toUpperCase()}
                        </span>
                        <span className="font-mono text-[7px] text-white/90 font-bold uppercase tracking-widest relative z-10 mt-0.5">
                          CURATOR
                        </span>
                      </div>
                    )}

                    <div className="absolute inset-0 rounded-full bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-xs font-mono">
                      <Camera size={20} className="mb-1" />
                      <span>{uploadingAvatar ? 'uploading…' : 'change photo'}</span>
                    </div>

                    {uploadingAvatar && (
                      <div className="absolute inset-0 rounded-full bg-black/80 flex items-center justify-center text-white text-xs">
                        <Loader2 size={24} className="animate-spin text-[var(--acid)]" />
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 text-center sm:text-left flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <h3 className="font-display font-bold text-xl">@{user.handle}</h3>
                      <span className="tag-chip bg-[#1DB954] text-black font-bold text-[10px] flex items-center gap-1">
                        <ShieldCheck size={12} />
                        <span>VERIFIED CURATOR</span>
                      </span>
                    </div>
                    <p className="meta-ink text-xs">
                      Upload a custom photo (PNG, JPG, WEBP up to 5MB) or manage profile details below.
                    </p>
                    <div className="flex flex-wrap gap-2 justify-center sm:justify-start pt-1">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadingAvatar}
                        className="brutal-btn invert text-xs py-1.5 px-3 inline-flex items-center gap-1.5 font-bold"
                      >
                        <Upload size={13} />
                        <span>{uploadingAvatar ? 'uploading…' : 'upload photo file'}</span>
                      </button>

                      {(Boolean(user.avatar_url) || Boolean(profileForm.avatar_url)) && (
                        <button
                          type="button"
                          onClick={handleRemoveAvatar}
                          disabled={uploadingAvatar}
                          className="brutal-btn invert text-xs py-1.5 px-3 inline-flex items-center gap-1.5 hover:bg-red-50 hover:text-red-600 transition-colors"
                        >
                          <Trash2 size={13} />
                          <span>remove photo</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="meta-ink block mb-1 font-bold">Display Name</label>
                      <input
                        className="brutal-input min-h-[44px]"
                        value={profileForm.display_name}
                        onChange={(e) => setProfileForm({ ...profileForm, display_name: e.target.value })}
                        placeholder="Your Curator Name"
                      />
                    </div>

                    <div>
                      <label className="meta-ink block mb-1 font-bold">Patron Album ID</label>
                      <input
                        className="brutal-input min-h-[44px]"
                        value={profileForm.patron_album_id}
                        onChange={(e) => setProfileForm({ ...profileForm, patron_album_id: e.target.value })}
                        placeholder="e.g. blonde"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="meta-ink block mb-1 font-bold">Bio / Curator Manifesto</label>
                    <textarea
                      className="brutal-input font-editorial text-lg"
                      rows={3}
                      value={profileForm.bio}
                      onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                      placeholder="Write your curator bio or sonic manifesto…"
                    />
                  </div>

                  <div>
                    <label className="meta-ink block mb-1 font-bold">Avatar Image URL (Optional Direct Link)</label>
                    <input
                      className="brutal-input font-mono text-xs min-h-[42px]"
                      placeholder="https://images.unsplash.com/…"
                      value={profileForm.avatar_url}
                      onChange={(e) => setProfileForm({ ...profileForm, avatar_url: e.target.value })}
                    />
                  </div>

                  {/* Favorite Genres Tag Manager */}
                  <div>
                    <label className="meta-ink block mb-1 font-bold">Favorite Genres / Scenes</label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {(profileForm.favorite_genres || []).map((genre) => (
                        <span key={genre} className="tag-chip bg-[var(--parchment-deep)] border border-[var(--ink)] text-xs flex items-center gap-1 font-bold">
                          <span>{genre}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setProfileForm({
                                ...profileForm,
                                favorite_genres: profileForm.favorite_genres.filter((g) => g !== genre)
                              })
                            }
                            className="hover:text-red-600 p-0.5"
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <input
                        className="brutal-input text-xs flex-1 min-h-[42px]"
                        placeholder="Add a genre (e.g. Ambient, Neo-Soul, Post-Rock)"
                        value={genreInput}
                        onChange={(e) => setGenreInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (genreInput.trim() && !profileForm.favorite_genres.includes(genreInput.trim())) {
                              setProfileForm({
                                ...profileForm,
                                favorite_genres: [...profileForm.favorite_genres, genreInput.trim()]
                              });
                              setGenreInput('');
                            }
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (genreInput.trim() && !profileForm.favorite_genres.includes(genreInput.trim())) {
                            setProfileForm({
                              ...profileForm,
                              favorite_genres: [...profileForm.favorite_genres, genreInput.trim()]
                            });
                            setGenreInput('');
                          }
                        }}
                        className="brutal-btn invert text-xs min-h-[42px] font-bold"
                      >
                        Add Tag
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="brutal-btn accent font-bold text-xs py-2.5 px-6 min-h-[44px]"
                  >
                    {savingProfile ? 'saving changes…' : 'save profile settings'}
                  </button>
                </form>
              </div>

              {/* Data Backup & API Tokens */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Export Data */}
                <div className="brutal-card-static p-6 space-y-3 bg-white/90 backdrop-blur-md">
                  <div className="flex items-center gap-2 font-display font-bold text-xl">
                    <Download size={20} />
                    <span>Archive Data Backup</span>
                  </div>
                  <p className="font-editorial italic text-sm text-[var(--ink-soft)]">
                    Download a complete JSON export of all your collections, saved tracks, written lore, and connected settings.
                  </p>
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    disabled={exportingData}
                    className="brutal-btn acid text-xs font-bold py-2.5 w-full justify-center flex items-center gap-2 min-h-[44px]"
                  >
                    <Download size={14} className={exportingData ? 'animate-bounce' : ''} />
                    <span>{exportingData ? 'preparing archive export…' : 'download backup archive (.json)'}</span>
                  </button>
                </div>

                {/* API Personal Access Tokens */}
                <div className="brutal-card-static p-6 space-y-4 bg-white/90 backdrop-blur-md">
                  <div className="flex items-center gap-2 font-display font-bold text-xl">
                    <Key size={20} />
                    <span>Personal API Bearer Tokens</span>
                  </div>
                  <p className="font-editorial italic text-sm text-[var(--ink-soft)]">
                    Generate personal bearer tokens to integrate Unmapped Culture Graph data with python scripts or custom RSS readers.
                  </p>

                  <form onSubmit={handleGeneratePat} className="flex gap-2 pt-2 border-t border-[var(--ink)]/20">
                    <input
                      className="brutal-input text-xs flex-1 min-h-[42px]"
                      placeholder="Token label (e.g. Python Scraper)"
                      value={newPatLabel}
                      onChange={(e) => setNewPatLabel(e.target.value)}
                    />
                    <button
                      type="submit"
                      disabled={generatingPat}
                      className="brutal-btn acid text-xs font-bold shrink-0 flex items-center gap-1 min-h-[42px]"
                    >
                      {generatingPat ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} />}
                      <span>{generatingPat ? 'Generating…' : 'Generate'}</span>
                    </button>
                  </form>

                  {/* List of PAT Tokens */}
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {patTokens.map((pat) => (
                      <div key={pat.id} className="p-2.5 bg-white border border-[var(--ink)] flex items-center justify-between text-xs font-mono">
                        <div className="truncate mr-2">
                          <div className="font-bold text-[11px] text-[var(--ink)] truncate">{pat.label}</div>
                          <div className="meta text-[var(--ink-mute)] truncate">{pat.token}</div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopyPat(pat.token, pat.id)}
                            className="px-2 py-1 bg-[var(--acid)] text-black hover:bg-black hover:text-[var(--acid)] text-[10px] uppercase font-bold flex items-center gap-1"
                          >
                            {copiedPatId === pat.id ? <Check size={10} /> : <Copy size={10} />}
                            <span>{copiedPatId === pat.id ? 'Copied' : 'Copy'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRevokePat(pat.id)}
                            className="p-1 text-red-600 hover:bg-red-100 rounded"
                            title="Revoke Token"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB: CULTURE GRAPH & SCORES */}
          {tab === 'taste-graph' && (
            <div className="space-y-8">
              <div>
                <div className="meta-ink mb-1">living user intelligence</div>
                <h2 className="font-display font-black text-2xl sm:text-4xl tracking-tighter">
                  Your Music Culture Graph.
                </h2>
                <p className="font-editorial italic text-base sm:text-lg text-[var(--ink-soft)] max-w-2xl mt-1">
                  Unmapped tracks your behavioral signals to build a living affinity graph. No static personas—your scores evolve with every listen, search, and deep lore read.
                </p>
              </div>

              {/* Intelligence Score Gauges */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {[
                  { label: 'Exploration Score', score: tasteGraph?.exploration_score || 72, desc: 'Willingness to enter unknown scenes', color: 'bg-[#CCFF00]' },
                  { label: 'Curiosity Score', score: tasteGraph?.curiosity_score || 85, desc: 'Depth of lore & theory engagement', color: 'bg-[#FF5500] text-white' },
                  { label: 'Diversity Score', score: tasteGraph?.diversity_score || 68, desc: 'Genre & acoustic variety across sessions', color: 'bg-[var(--ink)] text-[var(--parchment)]' },
                  { label: 'Loyalty Score', score: tasteGraph?.loyalty_score || 91, desc: 'Repeat listens within patron universes', color: 'bg-white' },
                  { label: 'Trend Adoption', score: tasteGraph?.trend_adoption_score || 64, desc: 'Velocity of adopting emerging sounds', color: 'bg-[#00E5FF] text-black' }
                ].map((m, idx) => (
                  <div key={idx} className={`brutal-card-static p-4 flex flex-col justify-between border-2 border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] ${m.color}`}>
                    <div>
                      <div className="meta-ink text-[10px] uppercase font-bold tracking-wider">{m.label}</div>
                      <div className="font-display font-black text-3xl sm:text-4xl mt-1">{m.score}<span className="text-xs font-mono font-normal">/100</span></div>
                    </div>
                    <div className="mt-3 text-[10px] font-mono leading-tight opacity-90">{m.desc}</div>
                  </div>
                ))}
              </div>

              {/* Affinities & Calibration Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Genre & Universe Affinities */}
                <div className="brutal-card-static p-6 bg-white/90 space-y-4">
                  <h3 className="font-display font-bold text-xl flex items-center gap-2">
                    <PieChart size={18} />
                    <span>Top Affinities</span>
                  </h3>

                  <div>
                    <label className="meta-ink text-xs block mb-2 font-bold">Genre Affinity Weights</label>
                    <div className="space-y-2">
                      {Object.entries(tasteGraph?.genre_affinities || { 'Neo-Soul': 0.95, 'Ambient': 0.88, 'Post-Rock': 0.74, 'Alternative Rap': 0.82 }).map(([g, val]) => (
                        <div key={g} className="space-y-1">
                          <div className="flex justify-between text-xs font-mono font-bold">
                            <span>{g}</span>
                            <span>{Math.round(val * 100)}%</span>
                          </div>
                          <div className="w-full bg-gray-100 h-2 border border-[var(--ink)] overflow-hidden">
                            <div className="bg-[var(--ink)] h-full" style={{ width: `${Math.round(val * 100)}%` }}></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[var(--ink)]/20">
                    <label className="meta-ink text-xs block mb-2 font-bold">Universe Affinities</label>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(tasteGraph?.universe_affinities || { blonde: 1.0, 'in-rainbows': 0.85, 'madvillainy': 0.78 }).map(([uId, val]) => (
                        <span key={uId} className="tag-chip bg-[var(--acid)] text-[var(--ink)] border border-[var(--ink)] font-bold text-xs">
                          {uId} · {Math.round(val * 100)}%
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Taste Calibration Wizard */}
                <div className="brutal-card-static p-6 bg-white/90 space-y-4">
                  <h3 className="font-display font-bold text-xl flex items-center gap-2">
                    <Sliders size={18} />
                    <span>Cold-Start Taste Calibration</span>
                  </h3>
                  <p className="font-editorial italic text-sm text-[var(--ink-soft)]">
                    Recalibrate your culture graph immediately by updating your foundational scene preferences.
                  </p>

                  <form onSubmit={handleCalibrate} className="space-y-4 pt-2">
                    <div>
                      <label className="meta-ink block mb-1 font-bold">Primary Scenes / Genres (comma separated)</label>
                      <input
                        className="brutal-input text-xs min-h-[42px]"
                        value={calibrationGenres.join(', ')}
                        onChange={(e) => setCalibrationGenres(e.target.value.split(',').map((s) => s.trim()).filter(Boolean))}
                        placeholder="e.g. Neo-Soul, Ambient, Post-Rock"
                      />
                    </div>

                    <div>
                      <label className="meta-ink block mb-1 font-bold">Patron Album Universe ID</label>
                      <input
                        className="brutal-input text-xs min-h-[42px]"
                        value={calibrationPatron}
                        onChange={(e) => setCalibrationPatron(e.target.value)}
                        placeholder="e.g. blonde"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={calibrating}
                      className="brutal-btn acid text-xs font-bold w-full justify-center min-h-[44px] flex items-center gap-2"
                    >
                      <RefreshCw size={14} className={calibrating ? 'animate-spin' : ''} />
                      <span>{calibrating ? 'Recalibrating Culture Graph…' : 'Recalibrate Culture Graph'}</span>
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* TAB: SECURITY & SESSIONS */}
          {tab === 'security' && (
            <div className="space-y-8">
              <div>
                <div className="meta-ink mb-1">security & identity platform</div>
                <h2 className="font-display font-black text-2xl sm:text-4xl tracking-tighter">
                  Security, Device Sessions & Privacy.
                </h2>
                <p className="font-editorial italic text-base sm:text-lg text-[var(--ink-soft)] max-w-2xl mt-1">
                  Manage active device sessions, audit credentials, run password strength policy checks, and execute GDPR privacy rights.
                </p>
              </div>

              {/* Active Device Sessions */}
              <div className="brutal-card-static p-6 bg-white/90 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--ink)]/20">
                  <div>
                    <h3 className="font-display font-bold text-xl flex items-center gap-2">
                      <Smartphone size={18} />
                      <span>Active Device Sessions ({sessions.length})</span>
                    </h3>
                    <p className="meta-ink text-xs mt-0.5">Revoke compromised logins across browsers and devices.</p>
                  </div>

                  <button
                    onClick={handleRevokeOtherSessions}
                    className="brutal-btn danger text-xs font-bold shrink-0"
                  >
                    Revoke All Other Sessions
                  </button>
                </div>

                <div className="space-y-3">
                  {sessions.map((s) => (
                    <div key={s.id} className="p-4 border-2 border-[var(--ink)] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 font-display font-bold text-sm">
                          <span>{s.device_name || 'Workstation'}</span>
                          {s.is_current && (
                            <span className="tag-chip bg-[var(--acid)] text-black border border-black text-[9px] font-bold">THIS DEVICE</span>
                          )}
                        </div>
                        <div className="meta-ink text-[11px] font-mono">
                          {s.browser} · {s.os} · IP: {s.ip_address}
                        </div>
                        <div className="meta text-[var(--ink-mute)]">
                          Last active: {new Date(s.last_active_at).toLocaleString()}
                        </div>
                      </div>

                      {!s.is_current && (
                        <button
                          onClick={() => handleRevokeSession(s.id)}
                          className="brutal-btn brutal-btn-sm danger font-bold self-start sm:self-auto"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Password Policy Checker & GDPR Account Purge */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Password Policy Inspector */}
                <div className="brutal-card-static p-6 bg-white/90 space-y-4">
                  <h3 className="font-display font-bold text-xl flex items-center gap-2">
                    <Lock size={18} />
                    <span>Password Policy Inspector</span>
                  </h3>
                  <p className="font-editorial italic text-sm text-[var(--ink-soft)]">
                    Evaluate passwords against Unmapped zero-trust policy requirements.
                  </p>

                  <form onSubmit={handleCheckPassword} className="space-y-3 pt-2">
                    <input
                      type="password"
                      className="brutal-input text-xs min-h-[42px]"
                      placeholder="Enter a test password…"
                      value={pwdTestInput}
                      onChange={(e) => setPwdTestInput(e.target.value)}
                    />
                    <button type="submit" className="brutal-btn invert text-xs font-bold min-h-[40px]">
                      Evaluate Policy Requirements
                    </button>
                  </form>

                  {pwdResult && (
                    <div className={`p-4 border-2 border-[var(--ink)] text-xs font-mono space-y-2 ${pwdResult.valid ? 'bg-green-100 border-green-800' : 'bg-red-50 border-red-800'}`}>
                      <div className="font-bold flex items-center justify-between">
                        <span>Status: {pwdResult.valid ? 'PASSED (COMPLIANT)' : 'FAILED'}</span>
                        <span>Score: {pwdResult.score}/100</span>
                      </div>
                      {pwdResult.errors.length > 0 && (
                        <div className="text-red-700">
                          <strong>Violations:</strong>
                          <ul className="list-disc pl-4 mt-1">
                            {pwdResult.errors.map((e, idx) => <li key={idx}>{e}</li>)}
                          </ul>
                        </div>
                      )}
                      {pwdResult.suggestions.length > 0 && (
                        <div className="meta-ink">
                          <strong>Suggestions:</strong>
                          <ul className="list-disc pl-4 mt-1">
                            {pwdResult.suggestions.map((s, idx) => <li key={idx}>{s}</li>)}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* GDPR Account Deletion (Right to be Forgotten) */}
                <div className="brutal-card-static p-6 bg-white/90 space-y-4 border-2 border-red-600">
                  <h3 className="font-display font-bold text-xl text-red-700 flex items-center gap-2">
                    <AlertTriangle size={18} />
                    <span>GDPR Account Deletion</span>
                  </h3>
                  <p className="font-editorial italic text-sm text-[var(--ink-soft)]">
                    Permanently purge your account, saved collections, lore entries, and behavioral logs from Unmapped servers. This action is irreversible.
                  </p>

                  <button
                    onClick={() => setConfirmPurgeOpen(true)}
                    className="brutal-btn danger text-xs font-bold w-full justify-center min-h-[44px] mt-4"
                  >
                    Delete Account Permanently
                  </button>
                </div>

              </div>

              {/* Account Purge Modal */}
              {confirmPurgeOpen && (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
                  <div className="brutal-card-static max-w-md w-full p-6 bg-white space-y-4 border-4 border-red-600 animate-in zoom-in-95 duration-150">
                    <div className="flex items-center gap-2 text-red-700 font-display font-black text-2xl">
                      <AlertTriangle size={24} />
                      <span>Confirm Permanent Purge</span>
                    </div>
                    <p className="font-editorial text-base text-[var(--ink)] leading-relaxed">
                      Are you completely sure you want to delete <strong>@{user.handle}</strong>? All collections, saved items, published lore, and taste graphs will be erased forever under GDPR guidelines.
                    </p>

                    <div className="flex justify-end gap-2 pt-4">
                      <button
                        type="button"
                        onClick={() => setConfirmPurgeOpen(false)}
                        className="brutal-btn invert text-xs font-bold"
                        disabled={purgingAccount}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handlePurgeAccount}
                        disabled={purgingAccount}
                        className="brutal-btn danger text-xs font-bold min-h-[42px]"
                      >
                        {purgingAccount ? 'Purging Everything…' : 'YES, PURGE MY ACCOUNT'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default MyWorld;
