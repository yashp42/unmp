import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Loader2, ArrowLeft, Heart, CheckCircle2, FolderX, FileQuestion } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Curator, LoreEntry, Theory, Album, Track, Badge } from '../types';
import { NoContent } from '../components/NoContent';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';

export const ContributorProfile: React.FC = () => {
  const { handle } = useParams<{ handle: string }>();
  const { user } = useAuth();

  const [profileData, setProfileData] = useState<{
    type: 'curator' | 'member';
    profile: Curator;
    lore: LoreEntry[];
    theories: Theory[];
    is_owner: boolean;
    saved_albums: Album[];
    saved_tracks: Track[];
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [cosigning, setCosigning] = useState(false);
  const [hasCosigned, setHasCosigned] = useState(false);

  useEffect(() => {
    if (!handle) return;
    setLoading(true);
    api
      .getProfile(handle)
      .then((data) => {
        setProfileData(data);
        if (data) {
          setHasCosigned(Boolean(data.is_cosigned || data.profile?.is_cosigned));
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [handle]);

  if (loading || !profileData) {
    return (
      <div className="max-w-[1480px] mx-auto px-6 py-12 space-y-8">
        <BrutalSkeleton.Hero hasMedia={true} />
        <div className="grid lg:grid-cols-12 gap-8">
          <aside className="lg:col-span-4 space-y-4">
            <BrutalSkeleton.Card mediaAspect="square" lines={3} />
          </aside>
          <main className="lg:col-span-8 space-y-6">
            <BrutalSkeleton.Article />
            <BrutalSkeleton.Article />
          </main>
        </div>
      </div>
    );
  }

  const profile = (profileData.profile || { handle: 'unknown', name: 'Curator', bio: '', role: 'Contributor' }) as Curator;
  const lore = Array.isArray(profileData.lore) ? profileData.lore : [];
  const theories = Array.isArray(profileData.theories) ? profileData.theories : [];
  const is_owner = Boolean(profileData.is_owner);
  const saved_albums = Array.isArray(profileData.saved_albums) ? profileData.saved_albums : [];
  const saved_tracks = Array.isArray(profileData.saved_tracks) ? profileData.saved_tracks : [];

  const handleCosign = async () => {
    if (!profile || cosigning) return;
    setCosigning(true);
    try {
      const res = await api.cosignContributor(profile.id || profile.handle);
      setProfileData((prev) =>
        prev
          ? {
              ...prev,
              profile: {
                ...prev.profile,
                cosigns_count: res.cosigns_count,
                followers_count: res.followers_count,
                following_count: res.following_count,
                depth_score: res.depth_score,
                is_cosigned: res.is_cosigned
              }
            }
          : null
      );
      setHasCosigned(res.is_cosigned);
    } catch (err) {
      console.error(err);
    } finally {
      setCosigning(false);
    }
  };

  return (
    <div className="max-w-[1480px] mx-auto px-6 py-12">
      <Link to="/contributors" className="brutal-btn invert text-xs !py-1 !px-3 mb-8 inline-flex">
        <ArrowLeft size={14} />
        <span>back to curators</span>
      </Link>

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Profile Info Sidebar */}
        <aside className="lg:col-span-4">
          <div className="brutal-card-static p-7 bg-[#fffdf6]">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt=""
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).onerror = null;
                  (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80';
                }}
                className="w-24 h-24 object-cover border-2 border-[var(--ink)] shadow-md"
              />
            ) : (
              <div className="w-24 h-24 border-2 border-[var(--ink)] bg-[var(--ink)] text-[var(--acid)] font-bold flex flex-col items-center justify-center relative overflow-hidden shadow-[2px_2px_0_0_var(--ink)] shrink-0">
                <svg className="absolute inset-0 w-full h-full opacity-35" viewBox="0 0 100 100" fill="none" aria-hidden="true">
                  <circle cx="50" cy="50" r="42" stroke="#CCFF00" strokeWidth="2" strokeDasharray="4 2" />
                  <circle cx="50" cy="50" r="28" stroke="#FF1493" strokeWidth="1.5" />
                  <circle cx="50" cy="50" r="14" stroke="#CCFF00" strokeWidth="1" />
                </svg>
                <span className="font-display font-black text-3xl text-[var(--acid)] relative z-10 leading-none">
                  {profile.name?.[0]?.toUpperCase() || profile.handle?.[0]?.toUpperCase() || '?'}
                </span>
                <span className="font-mono text-[7px] text-white/90 font-bold uppercase tracking-widest relative z-10 mt-0.5">
                  CURATOR
                </span>
              </div>
            )}

            <div className="meta-ink mt-5">
              curator · depth score {profile.depth_score || 85}
            </div>

            <h1 className="font-display font-black text-3xl md:text-4xl tracking-tighter mt-1 text-[#111111]">
              @{profile.handle}
            </h1>
            {profile.name && profile.name !== profile.handle && (
              <div className="font-display font-bold text-xl text-[var(--ink-soft)] mt-0.5">
                {profile.name}
              </div>
            )}

            <p className="font-editorial italic text-xl mt-4 leading-relaxed text-[var(--ink-soft)]">
              {profile.bio}
            </p>

            {/* Cosign Action Button */}
            {!is_owner && user && (
              <div className="mt-5">
                <button
                  onClick={handleCosign}
                  disabled={cosigning}
                  className={`w-full py-2.5 px-4 font-mono text-xs font-bold uppercase tracking-wider border-2 border-[var(--ink)] flex items-center justify-center gap-2 transition-all ${
                    hasCosigned
                      ? 'bg-[var(--acid)] text-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] hover:bg-[var(--hyperpop)] hover:text-white'
                      : 'bg-[var(--ink)] text-[var(--parchment)] hover:bg-[var(--hyperpop)] hover:text-white shadow-[2px_2px_0_0_var(--ink)]'
                  }`}
                >
                  {cosigning ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : hasCosigned ? (
                    <>
                      <CheckCircle2 size={14} />
                      <span>✓ Cosigned (Following) · {profile.followers_count ?? profile.cosigns_count ?? 0}</span>
                    </>
                  ) : (
                    <>
                      <Heart size={14} className="fill-current" />
                      <span>+ Cosign Curator (Follow) · {profile.followers_count ?? profile.cosigns_count ?? 0}</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Badges Shelf */}
            <div className="mt-6 pt-5 border-t-2 border-neutral-200">
              <div className="flex items-center gap-1.5 text-xs font-mono font-bold uppercase mb-3 text-[#111111]">
                <span>Curator Badges ({profile.badges?.length || 0})</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(profile.badges || [
                  { id: 'b1', name: 'Archivist Prime', icon: 'award', description: 'Published 5+ deep lore essays', category: 'lore' },
                  { id: 'b2', name: 'Sample Detective', icon: 'search', description: 'Traced sample genealogies', category: 'curation' }
                ]).map((badge) => (
                  <div
                    key={badge.id}
                    className="p-2 border border-black bg-white flex items-center gap-2 shadow-sm group relative"
                    title={badge.description}
                  >
                    <div className="w-2 h-2 rounded-full bg-[var(--hyperpop)] shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold font-display text-xs truncate text-[#111111]">{badge.name}</div>
                      <div className="text-[9px] font-mono uppercase text-neutral-500">{badge.category}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mt-5">
              {(profile.scenes || []).map((scene, idx) => (
                <span key={idx} className="tag-chip">
                  {scene}
                </span>
              ))}
            </div>

            <div className="mt-6 grid grid-cols-4 gap-1.5 text-center">
              <div className="border-2 border-[var(--ink)] p-2 bg-white">
                <div className="meta-ink text-[8px] uppercase font-bold">lore</div>
                <div className="font-display font-black text-lg mt-0.5">{lore.length}</div>
              </div>
              <div className="border-2 border-[var(--ink)] p-2 bg-[var(--acid)]">
                <div className="meta-ink text-[8px] uppercase font-bold">theories</div>
                <div className="font-display font-black text-lg mt-0.5">{theories.length}</div>
              </div>
              <div className="border-2 border-[var(--ink)] p-2 bg-[var(--hyperpop)] text-white">
                <div className="text-[8px] font-mono font-bold uppercase text-white">followers</div>
                <div className="font-display font-black text-lg mt-0.5 text-white">{profile.followers_count ?? profile.cosigns_count ?? 0}</div>
              </div>
              <div className="border-2 border-[var(--ink)] p-2 bg-[var(--parchment-deep)]">
                <div className="meta-ink text-[8px] uppercase font-bold">following</div>
                <div className="font-display font-black text-lg mt-0.5">{profile.following_count ?? 0}</div>
              </div>
            </div>

            {profile.patron_album_id && (
              <div className="mt-6">
                <div className="meta-ink text-xs mb-1">patron album</div>
                <Link
                  to={`/album/${profile.patron_album_id}`}
                  className="brutal-btn invert !w-full justify-center text-xs"
                >
                  {profile.patron_album_id}
                </Link>
              </div>
            )}

            {is_owner && (
              <Link
                to="/my-world"
                className="brutal-btn accent !w-full justify-center mt-6 text-xs"
              >
                edit profile in my world
              </Link>
            )}
          </div>
        </aside>

        {/* Contributions & Saved */}
        <div className="lg:col-span-8 space-y-10">
          {/* Lore Section */}
          <section>
            <div className="meta-ink mb-2">curator body of work</div>
            <h2 className="font-display font-black text-3xl md:text-4xl tracking-tighter">
              published lore ({lore.length})
            </h2>

            <div className="mt-6 space-y-4">
              {lore.map((l) => (
                <Link
                  key={l.id}
                  to={`/lore/${l.id}`}
                  className="brutal-card-static p-6 block hover:translate-x-[2px] transition-transform"
                >
                  <div className="meta-ink text-xs">{l.depth} read · {l.votes} votes</div>
                  <h3 className="font-display font-bold text-2xl mt-1 text-[#111111]">{l.title}</h3>
                  <p className="font-editorial italic mt-2 text-[var(--ink-soft)] text-lg">
                    {l.excerpt}
                  </p>
                </Link>
              ))}
              {lore.length === 0 && (
                <NoContent
                  title="NO PUBLISHED LORE"
                  description="This curator has not published any deep lore entries to the archive yet."
                  tag="LORE_VOID"
                  actionLabel={is_owner ? "Publish Lore Entry" : "Explore Archive Lore"}
                  actionLink={is_owner ? "/lore" : "/lore"}
                  icon={FileQuestion}
                  accentStyle="hyperpop"
                />
              )}
            </div>
          </section>

          {/* Theories Section */}
          <section>
            <div className="meta-ink mb-2">contested terrain</div>
            <h2 className="font-display font-black text-3xl md:text-4xl tracking-tighter">
              theories ({theories.length})
            </h2>

            <div className="mt-6 space-y-4">
              {theories.map((t) => (
                <Link
                  key={t.id}
                  to={`/theory/${t.id}`}
                  className="brutal-card-static p-6 block bg-[var(--parchment-deep)] hover:translate-x-[2px] transition-transform"
                >
                  <div className="meta-ink text-xs">{t.stance}</div>
                  <h3 className="font-display font-bold text-2xl mt-1 text-[#111111]">{t.title}</h3>
                  <p className="font-editorial italic mt-2 text-[var(--ink-soft)] text-lg">
                    {t.abstract}
                  </p>
                </Link>
              ))}
              {theories.length === 0 && (
                <NoContent
                  title="NO PUBLISHED THEORIES"
                  description="No research hypotheses or theories posted by this curator yet."
                  tag="THEORY_VOID"
                  actionLabel={is_owner ? "Post New Theory" : "Browse Theories"}
                  actionLink={is_owner ? "/theories" : "/theories"}
                  icon={FolderX}
                  accentStyle="acid"
                />
              )}
            </div>
          </section>

          {/* Saved Items for Owner */}
          {is_owner && (saved_albums.length > 0 || saved_tracks.length > 0) && (
            <section className="pt-8 border-t-2 border-[var(--ink)]">
              <div className="meta-ink mb-2">private · visible only to you</div>
              <h2 className="font-display font-black text-3xl tracking-tighter">
                saved in your world
              </h2>

              <div className="grid md:grid-cols-2 gap-4 mt-6">
                {saved_albums.map((alb) => (
                  <Link
                    key={alb.id}
                    to={`/album/${alb.id}`}
                    className="brutal-card-static p-4 block hover:bg-[var(--acid)]/30"
                  >
                    <div className="meta-ink text-[10px]">album · {alb.year}</div>
                    <div className="font-display font-bold text-lg text-[#111111]">{alb.title}</div>
                  </Link>
                ))}
                {saved_tracks.map((trk) => (
                  <Link
                    key={trk.id}
                    to={`/track/${trk.id}`}
                    className="brutal-card-static p-4 block hover:bg-[var(--acid)]/30"
                  >
                    <div className="meta-ink text-[10px]">track</div>
                    <div className="font-display font-bold text-lg text-[#111111]">{trk.title}</div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContributorProfile;
