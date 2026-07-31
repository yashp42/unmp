import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, Heart, FileText, Lightbulb, MessageSquare } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../components/ToastContext';
import { Curator } from '../types';
import { BrutalSkeleton } from '../components/ui/BrutalSkeleton';

export const ContributorsIndex: React.FC = () => {
  const [curators, setCurators] = useState<Curator[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [cosigningId, setCosigningId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getCurators('depth')
      .then(setCurators)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleCosign = async (c: Curator, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      showToast('Please sign in to cosign or follow a curator.', 'warning', {
        label: 'Sign In',
        onClick: () => navigate('/login')
      });
      return;
    }
    setCosigningId(c.id);
    try {
      const res = await api.cosignContributor(c.id || c.handle);
      setCurators((prev) =>
        prev.map((item) =>
          item.id === c.id || item.handle === c.handle
            ? {
                ...item,
                is_cosigned: res.is_cosigned,
                cosigns_count: res.cosigns_count,
                followers_count: res.followers_count,
                following_count: res.following_count,
                depth_score: res.depth_score
              }
            : item
        )
      );
    } catch (err) {
      console.error('Error cosigning curator:', err);
    } finally {
      setCosigningId(null);
    }
  };

  return (
    <div className="max-w-[1480px] mx-auto px-6 py-12">
      <div className="meta-ink mb-3">section 06 · curator directory & rbac ledger</div>
      
      <div className="pb-8 border-b-2 border-[var(--ink)]">
        <div>
          <h1 className="font-display font-black text-5xl md:text-7xl tracking-tighter">
            Curators & Keepers.
          </h1>
          <p className="font-editorial italic text-xl md:text-2xl mt-3 max-w-3xl text-[var(--ink-soft)]">
            Members who author verified lore entries & close reading theories are elevated to <strong className="not-italic font-bold text-[var(--ink)]">Curator</strong> standing. Rank is determined by trust score, community cosigns, and active discourse.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <BrutalSkeleton.Card key={i} mediaAspect="none" lines={3} />
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
          {curators.map((c) => {
            const roleName = (c.role || 'Curator').toUpperCase();
            return (
              <div
                key={c.id || c.handle}
                className="brutal-card p-6 flex flex-col justify-between hover:translate-x-[2px] transition-transform"
                data-testid={`contrib-${c.handle}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <Link to={`/c/${c.handle}`} className="flex items-center gap-3 group min-w-0">
                      {c.avatar_url ? (
                        <img
                          src={c.avatar_url}
                          alt=""
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            (e.target as HTMLImageElement).onerror = null;
                            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80';
                          }}
                          className="w-16 h-16 object-cover border-2 border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-16 border-2 border-[var(--ink)] bg-[var(--ink)] text-[var(--acid)] font-bold flex flex-col items-center justify-center relative overflow-hidden shadow-[2px_2px_0_0_var(--ink)] shrink-0">
                          <svg className="absolute inset-0 w-full h-full opacity-35" viewBox="0 0 100 100" fill="none" aria-hidden="true">
                            <circle cx="50" cy="50" r="42" stroke="#CCFF00" strokeWidth="2" strokeDasharray="4 2" />
                            <circle cx="50" cy="50" r="28" stroke="#FF1493" strokeWidth="1.5" />
                            <circle cx="50" cy="50" r="14" stroke="#CCFF00" strokeWidth="1" />
                          </svg>
                          <span className="font-display font-black text-2xl text-[var(--acid)] relative z-10 leading-none">
                            {(c.name || c.handle || '?')[0]?.toUpperCase()}
                          </span>
                          <span className="font-mono text-[7px] text-white/90 font-bold uppercase tracking-widest relative z-10 mt-0.5">
                            CURATOR
                          </span>
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 bg-[var(--ink)] text-[var(--acid)] border border-[var(--ink)]">
                            {roleName}
                          </span>
                        </div>
                        <div className="font-display font-bold text-xl group-hover:underline truncate mt-0.5 text-[var(--ink)]">
                          @{c.handle}
                        </div>
                        {c.name && c.name !== c.handle && (
                          <div className="text-xs font-mono text-[var(--ink-soft)] truncate">
                            {c.name}
                          </div>
                        )}
                      </div>
                    </Link>

                    {/* Trust Score Badge */}
                    <div className="border-2 border-[var(--ink)] bg-[var(--acid)] px-2.5 py-1 text-center shrink-0 shadow-[2px_2px_0_0_var(--ink)]">
                      <div className="text-[8px] font-mono font-bold uppercase tracking-wider text-[var(--ink-mute)]">TRUST SCORE</div>
                      <div className="font-display font-black text-xl leading-none text-[var(--ink)]">{c.depth_score || 10}</div>
                    </div>
                  </div>

                  <p className="font-editorial italic text-lg text-[var(--ink-soft)] leading-snug line-clamp-2">
                    {c.bio || 'Active archivist compiling musical lore and theories.'}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mt-4">
                    {(c.scenes || []).slice(0, 3).map((s, idx) => (
                      <span key={idx} className="tag-chip text-[10px]">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  {/* Contribution Stats Bar */}
                  <div className="mt-5 pt-3 border-t-2 border-[var(--ink)]/20 grid grid-cols-3 gap-2 text-center">
                    <div className="p-1.5 bg-white border border-[var(--ink)]">
                      <div className="flex items-center justify-center gap-1 text-[9px] font-mono uppercase text-[var(--ink-mute)]">
                        <FileText size={10} /> Lore
                      </div>
                      <div className="font-display font-bold text-base text-[var(--ink)]">{c.lore_count || 0}</div>
                    </div>
                    <div className="p-1.5 bg-white border border-[var(--ink)]">
                      <div className="flex items-center justify-center gap-1 text-[9px] font-mono uppercase text-[var(--ink-mute)]">
                        <Lightbulb size={10} /> Theories
                      </div>
                      <div className="font-display font-bold text-base text-[var(--ink)]">{c.theory_count || 0}</div>
                    </div>
                    <div className="p-1.5 bg-white border border-[var(--ink)]">
                      <div className="flex items-center justify-center gap-1 text-[9px] font-mono uppercase text-[var(--ink-mute)]">
                        <MessageSquare size={10} /> Discuss
                      </div>
                      <div className="font-display font-bold text-base text-[var(--ink)]">{c.comments_received || 0}</div>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="mt-4 pt-3 border-t border-[var(--ink)]/10 flex items-center justify-between gap-2">
                    <button
                      onClick={(e) => handleCosign(c, e)}
                      disabled={cosigningId === c.id}
                      className={`!py-1 !px-2.5 text-xs font-mono font-bold uppercase border-2 border-[var(--ink)] flex items-center gap-1.5 transition-all shadow-[2px_2px_0_0_var(--ink)] ${
                        c.is_cosigned
                          ? 'bg-[var(--acid)] text-[var(--ink)] hover:bg-[var(--hyperpop)] hover:text-white'
                          : 'bg-white text-[var(--ink)] hover:bg-[var(--hyperpop)] hover:text-white'
                      }`}
                      title="Cosign & follow this curator"
                    >
                      {cosigningId === c.id ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <Heart size={12} className={`fill-current ${c.is_cosigned ? 'text-[var(--hyperpop)]' : 'text-[var(--hyperpop)]'}`} />
                      )}
                      <span>{c.is_cosigned ? 'Cosigned ✓' : 'Cosign'} ({c.cosigns_count || 0})</span>
                    </button>

                    <Link
                      to={`/c/${c.handle}`}
                      className="font-display font-bold text-xs uppercase tracking-wider underline hover:text-[var(--hyperpop)] flex items-center gap-1"
                    >
                      <span>View Profile</span> →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ContributorsIndex;
