import React, { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from './ToastContext';
import { ContributionDraft } from '../types';

interface SubmitContributionModalProps {
  isOpen: boolean;
  onClose: () => void;
  albumId?: string;
  trackId?: string;
  defaultTitle?: string;
  onSuccess?: () => void;
}

const DRAFT_STORAGE_KEY = 'editorial_cms_contribution_draft_v1';

export const SubmitContributionModal: React.FC<SubmitContributionModalProps> = ({
  isOpen,
  onClose,
  albumId,
  trackId,
  defaultTitle = '',
  onSuccess
}) => {
  const { user } = useAuth();
  const { showError, showSuccess } = useToast();
  const [type, setType] = useState<'lore' | 'theory'>('lore');
  const [title, setTitle] = useState(defaultTitle ? `Lore Analysis: ${defaultTitle}` : '');
  const [excerpt, setExcerpt] = useState('');
  const [body, setBody] = useState('');
  const [depth, setDepth] = useState<'casual' | 'community' | 'deep'>('deep');
  const [stance, setStance] = useState('close reading');

  // Citations list
  const [citations, setCitations] = useState<string[]>([]);
  const [citationInput, setCitationInput] = useState('');

  // Mode & State
  const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write');
  const [hasRestoredDraft, setHasRestoredDraft] = useState(false);
  const [draftTime, setDraftTime] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Load draft on mount/open
  useEffect(() => {
    if (!isOpen) return;
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed: ContributionDraft = JSON.parse(saved);
        if (parsed.title || parsed.body || parsed.excerpt) {
          setType(parsed.type || 'lore');
          setTitle(parsed.title || '');
          setExcerpt(parsed.excerpt || '');
          setBody(parsed.body || '');
          setDepth(parsed.depth || 'deep');
          setStance(parsed.stance || 'close reading');
          setCitations(parsed.citations || []);
          setHasRestoredDraft(true);
          setDraftTime(parsed.savedAt ? new Date(parsed.savedAt).toLocaleTimeString() : 'recently');
        }
      }
    } catch (e) {
      console.error('[DRAFT RESTORE ERROR]', e);
    }
  }, [isOpen]);

  // Auto-save draft on input change
  useEffect(() => {
    if (!isOpen) return;
    if (!title && !body && !excerpt) return;

    const draftData: ContributionDraft = {
      type,
      title,
      excerpt,
      body,
      depth,
      stance,
      albumId,
      trackId,
      citations,
      savedAt: new Date().toISOString()
    };

    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draftData));
  }, [type, title, excerpt, body, depth, stance, citations, albumId, trackId, isOpen]);

  if (!isOpen) return null;

  const handleClearDraft = () => {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    setTitle(defaultTitle ? `Lore Analysis: ${defaultTitle}` : '');
    setExcerpt('');
    setBody('');
    setCitations([]);
    setHasRestoredDraft(false);
    setDraftTime(null);
  };

  const applyTemplate = (templateType: 'sample' | 'motif' | 'timeline') => {
    if (templateType === 'sample') {
      setType('lore');
      setDepth('community');
      setTitle((t) => t || 'Sample & Interpolation Breakdown: [Track Name]');
      setExcerpt((e) => e || 'Detailed breakdown of the original 1970s vinyl sample chop and pitch modulation.');
      setBody(`### Sample Identification
- **Original Source**: [Artist Name] - "[Song Title]" (1974)
- **Timestamp**: 0:42 - 1:15
- **Production Note**: Pitch-shifted up +2 semitones, chopped on the 2nd beat.

### Historical & Lyrical Significance
This sample loop reinforces the album's recurring theme of isolation. Notice how the vocal sample mirrors the lead vocal phrase.`);
      setCitations(['1974 Vinyl Master Tape Liner Notes', 'Studio Session Interview']);
    } else if (templateType === 'motif') {
      setType('lore');
      setDepth('deep');
      setTitle((t) => t || 'Narrative Motif & Symbolism: [Theme Name]');
      setExcerpt((e) => e || 'Analysis of recurring vocal pitch modulation representing the protagonist persona.');
      setBody(`### Concept & Persona Motif
Throughout the tracklist, vocal pitch shifts occur whenever the narrator switches to their alter-ego.

### Key Evidence
1. **Track 02 (1:45)**: Low-end formant filter engages.
2. **Track 07 (3:12)**: Reverse tape echo effect matches the album artwork symbol.`);
      setCitations(['Archival Album Concept Notes']);
    } else if (templateType === 'timeline') {
      setType('theory');
      setStance('close reading');
      setTitle((t) => t || 'Alternate Era Theory: Unreleased 2021 Tape Connection');
      setExcerpt((e) => e || 'Hypothesis connecting unreleased studio leaks to the current album track sequencing.');
      setBody(`### Hypothesis
The track sequence between Track 03 and Track 06 was originally recorded during the 2021 studio session era.

### Supporting Evidence
- **BPM Matching**: Both tracks share an identical 88 BPM tempo grid.
- **Lyrical Parallel**: Direct reference to the 2021 studio notebook entry.`);
      setCitations(['Studio Notebook Leak Archive']);
    }
  };

  const handleAddCitation = () => {
    if (!citationInput.trim()) return;
    setCitations([...citations, citationInput.trim()]);
    setCitationInput('');
  };

  const handleRemoveCitation = (index: number) => {
    setCitations(citations.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || (!excerpt.trim() && !body.trim())) return;

    setSubmitting(true);
    setSuccessMsg('');

    try {
      if (type === 'lore') {
        await api.createLore({
          title: title.trim(),
          excerpt: excerpt.trim() || body.slice(0, 140),
          body: body.trim() || excerpt.trim(),
          album_id: albumId,
          track_id: trackId,
          depth,
          author: user?.display_name || user?.handle || 'community_member',
          author_handle: user?.handle || 'community_member',
          author_role: user?.role || 'Community Contributor',
          votes: 1
        });
      } else {
        await api.createTheory({
          title: title.trim(),
          abstract: body.trim() || excerpt.trim(),
          stance,
          citations,
          album_id: albumId,
          track_id: trackId,
          author: user?.display_name || user?.handle || 'community_member',
          author_handle: user?.handle || 'community_member',
          supporters: 1,
          challengers: 0
        });
      }

      // Clear local draft upon success
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      setSuccessMsg('Contribution successfully logged to musicology index!');

      setTimeout(() => {
        setSuccessMsg('');
        onClose();
        if (onSuccess) onSuccess();
      }, 1200);
    } catch (err: any) {
      console.error(err);
      showError(err?.message || 'Failed to submit contribution.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-hidden">
      <div className="bg-[var(--parchment)] border-2 border-[var(--ink)] shadow-[6px_6px_0_0_var(--ink)] max-w-2xl w-full max-h-[90vh] flex flex-col relative animate-in fade-in-0">
        
        {/* Sticky Top Header */}
        <div className="p-4 sm:p-5 border-b-2 border-[var(--ink)] bg-[var(--parchment)] flex-none relative pr-12">
          <button
            onClick={onClose}
            type="button"
            className="absolute top-4 right-4 p-1.5 bg-white hover:bg-[var(--hyperpop)] hover:text-white border-2 border-[var(--ink)] transition-colors shadow-[2px_2px_0_0_var(--ink)]"
            title="Close Modal"
          >
            <X size={16} />
          </button>

          <div className="meta-ink text-xs uppercase mb-0.5 font-bold">
            Frictionless Archival Submission Engine
          </div>
          <h2 className="font-display font-black text-xl sm:text-2xl text-[var(--ink)] uppercase tracking-tight">
            Submit Musicology Lore or Theory
          </h2>
          <p className="font-editorial italic text-xs sm:text-sm text-[var(--ink-soft)] mt-0.5">
            Contribute sample breakdowns, production details, or speculative lore. Auto-saved locally.
          </p>
        </div>

        {/* Scrollable Form Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 font-mono text-xs">
          {/* Draft Auto-Saved Restoration Banner */}
          {hasRestoredDraft && (
            <div className="p-2.5 bg-[var(--acid)] border-2 border-[var(--ink)] flex items-center justify-between text-xs font-mono shadow-[2px_2px_0_0_var(--ink)]">
              <div className="flex items-center gap-2 font-bold text-[var(--ink)]">
                <span className="tag-chip bg-[var(--ink)] text-white text-[9px] uppercase font-bold">DRAFT</span>
                <span>Restored auto-saved draft ({draftTime})</span>
              </div>
              <button
                onClick={handleClearDraft}
                type="button"
                className="px-2 py-0.5 bg-[var(--ink)] text-white hover:bg-[var(--hyperpop)] font-bold transition-colors uppercase text-[10px]"
              >
                Discard Draft
              </button>
            </div>
          )}

          {successMsg ? (
            <div className="py-8 px-6 bg-[var(--acid)] border-2 border-[var(--ink)] flex flex-col items-center justify-center text-center space-y-2 shadow-[4px_4px_0_0_var(--ink)]">
              <span className="tag-chip bg-[var(--ink)] text-[#e2f952] font-bold text-xs uppercase">SUCCESS</span>
              <span className="font-display font-black text-xl text-[var(--ink)] uppercase">{successMsg}</span>
              <span className="font-mono text-xs text-[var(--ink)] font-bold">Thank you for mapping the unmapped archive.</span>
            </div>
          ) : (
            <form id="lore-submission-form" onSubmit={handleSubmit} className="space-y-3.5">
              {/* Quick Templates Bar */}
              <div className="p-3 bg-white border-2 border-[var(--ink)] space-y-2">
                <div className="font-bold uppercase text-[11px] text-[var(--ink)]">
                  Quick Structural Scaffolds
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => applyTemplate('sample')}
                    className="px-2.5 py-1 bg-[var(--parchment-deep)] hover:bg-[var(--acid)] border border-[var(--ink)] font-bold text-[11px] uppercase transition-colors"
                  >
                    Sample Breakdown
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTemplate('motif')}
                    className="px-2.5 py-1 bg-[var(--parchment-deep)] hover:bg-[var(--acid)] border border-[var(--ink)] font-bold text-[11px] uppercase transition-colors"
                  >
                    Lore Motif
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTemplate('timeline')}
                    className="px-2.5 py-1 bg-[var(--parchment-deep)] hover:bg-[var(--acid)] border border-[var(--ink)] font-bold text-[11px] uppercase transition-colors"
                  >
                    Era Hypothesis
                  </button>
                </div>
              </div>

              {/* Type Selector & Write/Preview Switch */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
                <div className="grid grid-cols-2 gap-2 w-full sm:w-64">
                  <button
                    type="button"
                    onClick={() => setType('lore')}
                    className={`py-1.5 px-3 border-2 border-[var(--ink)] font-bold uppercase text-xs transition-all ${
                      type === 'lore'
                        ? 'bg-[var(--ink)] text-[#e2f952] shadow-[2px_2px_0_0_var(--ink)]'
                        : 'bg-white text-[var(--ink)] hover:bg-neutral-100'
                    }`}
                  >
                    Verified Lore
                  </button>

                  <button
                    type="button"
                    onClick={() => setType('theory')}
                    className={`py-1.5 px-3 border-2 border-[var(--ink)] font-bold uppercase text-xs transition-all ${
                      type === 'theory'
                        ? 'bg-[var(--ink)] text-[#e2f952] shadow-[2px_2px_0_0_var(--ink)]'
                        : 'bg-white text-[var(--ink)] hover:bg-neutral-100'
                    }`}
                  >
                    Fan Theory
                  </button>
                </div>

                {/* Mode Switcher */}
                <div className="flex items-center border-2 border-[var(--ink)] bg-white text-xs">
                  <button
                    type="button"
                    onClick={() => setActiveTab('write')}
                    className={`px-3 py-1 font-bold uppercase ${
                      activeTab === 'write' ? 'bg-[var(--ink)] text-white' : 'text-[var(--ink)] hover:bg-neutral-100'
                    }`}
                  >
                    Write
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('preview')}
                    className={`px-3 py-1 font-bold uppercase ${
                      activeTab === 'preview' ? 'bg-[var(--ink)] text-white' : 'text-[var(--ink)] hover:bg-neutral-100'
                    }`}
                  >
                    Preview
                  </button>
                </div>
              </div>

              {activeTab === 'write' ? (
                <div className="space-y-3">
                  {/* Title */}
                  <div>
                    <label className="block font-bold mb-1 uppercase text-[var(--ink)] text-[11px]">
                      Headline / Topic Title
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Madlib's 1970s Vinyl Sample Chops on Figaro"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="brutal-input w-full p-2 bg-white text-xs font-mono"
                    />
                  </div>

                  {/* Excerpt */}
                  <div>
                    <label className="block font-bold mb-1 uppercase text-[var(--ink)] text-[11px]">
                      Core Takeaway / Excerpt
                    </label>
                    <textarea
                      required
                      rows={2}
                      placeholder="Key discovery or theory summary..."
                      value={excerpt}
                      onChange={(e) => setExcerpt(e.target.value)}
                      className="brutal-input w-full p-2 bg-white text-xs font-mono"
                    />
                  </div>

                  {/* Body / Evidence */}
                  <div>
                    <label className="block font-bold mb-1 uppercase text-[var(--ink)] text-[11px]">
                      {type === 'lore' ? 'Detailed Archival Analysis' : 'Supporting Evidence & Timestamps'}
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Provide timestamps, vocal pitch shifts, production notes, or historical context..."
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      className="brutal-input w-full p-2 bg-white font-editorial text-sm"
                    />
                  </div>

                  {/* Citations Builder */}
                  <div>
                    <label className="block font-bold mb-1 uppercase text-[var(--ink)] text-[11px]">
                      Archival Citations & Sources
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="e.g. Master Tape Liner Notes p.4 or Studio Interview (2022)"
                        value={citationInput}
                        onChange={(e) => setCitationInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCitation();
                          }
                        }}
                        className="brutal-input flex-1 p-2 bg-white text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleAddCitation}
                        className="px-3.5 py-2 bg-[var(--ink)] text-white font-bold hover:bg-[var(--hyperpop)] transition-colors uppercase text-xs shrink-0"
                      >
                        Add
                      </button>
                    </div>

                    {citations.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {citations.map((cite, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-white border border-[var(--ink)] font-mono text-[11px]"
                          >
                            <span>{cite}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveCitation(idx)}
                              className="text-[var(--hyperpop)] hover:text-black font-bold"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Depth / Stance */}
                  {type === 'lore' ? (
                    <div>
                      <label className="block font-bold mb-1 uppercase text-[var(--ink)] text-[11px]">Archival Depth</label>
                      <select
                        value={depth}
                        onChange={(e) => setDepth(e.target.value as any)}
                        className="brutal-input w-full p-2 bg-white text-xs font-mono"
                      >
                        <option value="casual">Casual (General Trivia)</option>
                        <option value="community">Community Notes (Sample & Production Breakdown)</option>
                        <option value="deep">Deep Read (Obscure Master Tapes & Hidden Motifs)</option>
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="block font-bold mb-1 uppercase text-[var(--ink)] text-[11px]">Analytical Stance</label>
                      <input
                        type="text"
                        placeholder="e.g. close reading, tape analysis, perspective"
                        value={stance}
                        onChange={(e) => setStance(e.target.value)}
                        className="brutal-input w-full p-2 bg-white text-xs font-mono"
                      />
                    </div>
                  )}
                </div>
              ) : (
                /* Live Preview Pane */
                <div className="p-4 bg-white border-2 border-[var(--ink)] space-y-3 my-2 shadow-[2px_2px_0_0_var(--ink)]">
                  <div className="flex items-center gap-2 border-b border-[var(--ink)] pb-2">
                    <span className="tag-chip bg-[var(--ink)] text-[#e2f952] font-bold text-[10px]">
                      PREVIEW MODE
                    </span>
                    <span className="text-[11px] text-[var(--ink-mute)] italic">How readers will see this entry</span>
                  </div>

                  <div>
                    <div className="text-[10px] font-mono uppercase text-[var(--ink-mute)]">Title</div>
                    <h3 className="font-display font-black text-lg text-[var(--ink)]">{title || 'Untitled Entry'}</h3>
                  </div>

                  {excerpt && (
                    <div className="p-2.5 bg-[var(--parchment)] border-l-4 border-[var(--hyperpop)] italic font-editorial text-xs sm:text-sm">
                      "{excerpt}"
                    </div>
                  )}

                  <div className="font-editorial text-sm space-y-2 whitespace-pre-wrap leading-relaxed text-[var(--ink-soft)]">
                    {body || 'No detailed body text provided yet.'}
                  </div>

                  {citations.length > 0 && (
                    <div className="pt-2 border-t border-[var(--ink)]/20">
                      <span className="font-mono text-[10px] font-bold uppercase block mb-1">Citations & Sources</span>
                      <ul className="list-disc list-inside font-mono text-[11px] space-y-0.5 text-[var(--ink-soft)]">
                        {citations.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </form>
          )}
        </div>

        {/* Sticky Bottom Footer */}
        {!successMsg && (
          <div className="p-4 sm:p-5 border-t-2 border-[var(--ink)] bg-[var(--parchment-deep)] flex-none flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleClearDraft}
              className="text-[var(--ink-mute)] hover:text-[var(--ink)] underline text-xs font-mono font-bold uppercase"
            >
              Clear Form
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border-2 border-[var(--ink)] bg-white font-bold hover:bg-neutral-100 uppercase text-xs transition-colors shadow-[2px_2px_0_0_var(--ink)] text-[var(--ink)]"
              >
                Cancel
              </button>

              <button
                type="submit"
                form="lore-submission-form"
                disabled={submitting}
                className="brutal-btn acid px-5 py-2 font-bold uppercase text-xs flex items-center gap-2"
              >
                {submitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Publishing...</span>
                  </>
                ) : (
                  <span>Publish Contribution</span>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
