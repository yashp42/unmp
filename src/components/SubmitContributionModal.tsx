import React, { useState, useEffect } from 'react';
import { X, BookOpen, GitBranch, Send, Loader2, CheckCircle2, Eye, Edit3, Sparkles, Trash2, FileText, Link2, Plus } from 'lucide-react';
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
      setBody(`### 🎧 Sample Identification
- **Original Source**: [Artist Name] - "[Song Title]" (1974)
- **Timestamp**: 0:42 - 1:15
- **Production Note**: Pitch-shifted up +2 semitones, chopped on the 2nd beat.

### 📜 Historical & Lyrical Significance
This sample loop reinforces the album's recurring theme of isolation. Notice how the vocal sample mirrors the lead vocal phrase.`);
      setCitations(['1974 Vinyl Master Tape Liner Notes', 'Studio Session Interview']);
    } else if (templateType === 'motif') {
      setType('lore');
      setDepth('deep');
      setTitle((t) => t || 'Narrative Motif & Symbolism: [Theme Name]');
      setExcerpt((e) => e || 'Analysis of recurring vocal pitch modulation representing the protagonist persona.');
      setBody(`### 🎭 Concept & Persona Motif
Throughout the tracklist, vocal pitch shifts occur whenever the narrator switches to their alter-ego.

### 🔍 Key Evidence
1. **Track 02 (1:45)**: Low-end formant filter engages.
2. **Track 07 (3:12)**: Reverse tape echo effect matches the album artwork symbol.`);
      setCitations(['Archival Album Concept Notes']);
    } else if (templateType === 'timeline') {
      setType('theory');
      setStance('close reading');
      setTitle((t) => t || 'Alternate Era Theory: Unreleased 2021 Tape Connection');
      setExcerpt((e) => e || 'Hypothesis connecting unreleased studio leaks to the current album track sequencing.');
      setBody(`### ⚡ Hypothesis
The track sequence between Track 03 and Track 06 was originally recorded during the 2021 studio session era.

### 📊 Supporting Evidence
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
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#fffdf6] border-2 border-black brutal-shadow max-w-2xl w-full p-6 relative animate-in fade-in-0 my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 bg-white hover:bg-neutral-200 border-2 border-black transition-colors"
          title="Close Modal"
        >
          <X size={16} />
        </button>

        <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase text-[#111111] mb-1">
          <BookOpen size={16} className="text-[#ff1493]" />
          <span>Frictionless Archival Submission Engine</span>
        </div>

        <h2 className="font-display font-black text-2xl text-[#111111]">
          Submit Musicology Lore or Theory
        </h2>
        <p className="font-editorial italic text-sm text-[var(--ink-soft)] mt-0.5">
          Contribute sample breakdowns, production details, or speculative lore. Auto-saved locally.
        </p>

        {/* Draft Auto-Saved Restoration Banner */}
        {hasRestoredDraft && (
          <div className="mt-3 p-2.5 bg-[#e2f952] border-2 border-black flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-2 font-bold text-black">
              <FileText size={14} />
              <span>Restored auto-saved draft ({draftTime})</span>
            </div>
            <button
              onClick={handleClearDraft}
              className="px-2 py-0.5 bg-black text-white hover:bg-[#ff1493] font-bold flex items-center gap-1 transition-colors"
            >
              <Trash2 size={12} />
              <span>Discard Draft</span>
            </button>
          </div>
        )}

        {successMsg ? (
          <div className="mt-8 p-8 bg-[#e2f952] border-2 border-black flex flex-col items-center justify-center text-center space-y-2">
            <CheckCircle2 size={36} className="text-black" />
            <span className="font-display font-black text-2xl text-black">{successMsg}</span>
            <span className="font-mono text-xs">Thank you for mapping the unmapped.</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4 font-mono text-xs">
            {/* Quick Templates bar */}
            <div className="p-3 bg-white border border-black space-y-2">
              <div className="flex items-center gap-1.5 font-bold uppercase text-[11px] text-[#111111]">
                <Sparkles size={13} className="text-[#ff1493]" />
                <span>Quick Structural Scaffolds (1-Click Fill)</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => applyTemplate('sample')}
                  className="px-2.5 py-1 bg-[#ebe7e0] hover:bg-[#e2f952] border border-black font-bold transition-colors"
                >
                  🎧 Sample Breakdown
                </button>
                <button
                  type="button"
                  onClick={() => applyTemplate('motif')}
                  className="px-2.5 py-1 bg-[#ebe7e0] hover:bg-[#e2f952] border border-black font-bold transition-colors"
                >
                  🎭 Lore Motif
                </button>
                <button
                  type="button"
                  onClick={() => applyTemplate('timeline')}
                  className="px-2.5 py-1 bg-[#ebe7e0] hover:bg-[#e2f952] border border-black font-bold transition-colors"
                >
                  ⚡ Era Hypothesis
                </button>
              </div>
            </div>

            {/* Type Selector & Write/Preview Switch */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="grid grid-cols-2 gap-2 w-64">
                <button
                  type="button"
                  onClick={() => setType('lore')}
                  className={`py-2 px-3 border-2 border-black font-bold uppercase flex items-center justify-center gap-2 transition-colors ${
                    type === 'lore'
                      ? 'bg-[#111111] text-[#e2f952]'
                      : 'bg-white text-black hover:bg-neutral-100'
                  }`}
                >
                  <BookOpen size={14} />
                  <span>Verified Lore</span>
                </button>

                <button
                  type="button"
                  onClick={() => setType('theory')}
                  className={`py-2 px-3 border-2 border-black font-bold uppercase flex items-center justify-center gap-2 transition-colors ${
                    type === 'theory'
                      ? 'bg-[#111111] text-[#e2f952]'
                      : 'bg-white text-black hover:bg-neutral-100'
                  }`}
                >
                  <GitBranch size={14} />
                  <span>Fan Theory</span>
                </button>
              </div>

              {/* Mode Toggleer */}
              <div className="flex items-center border-2 border-black bg-white">
                <button
                  type="button"
                  onClick={() => setActiveTab('write')}
                  className={`px-3 py-1.5 font-bold uppercase flex items-center gap-1.5 ${
                    activeTab === 'write' ? 'bg-[#111111] text-white' : 'text-black hover:bg-neutral-100'
                  }`}
                >
                  <Edit3 size={12} />
                  <span>Write</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={`px-3 py-1.5 font-bold uppercase flex items-center gap-1.5 ${
                    activeTab === 'preview' ? 'bg-[#111111] text-white' : 'text-black hover:bg-neutral-100'
                  }`}
                >
                  <Eye size={12} />
                  <span>Preview</span>
                </button>
              </div>
            </div>

            {activeTab === 'write' ? (
              <div className="space-y-4">
                {/* Title */}
                <div>
                  <label className="block font-bold mb-1 uppercase text-[#111111]">Headline / Topic Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Madlib's 1970s Vinyl Sample Chops on Figaro"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full p-2.5 border-2 border-black bg-white focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>

                {/* Excerpt */}
                <div>
                  <label className="block font-bold mb-1 uppercase text-[#111111]">Core Takeaway / Excerpt</label>
                  <textarea
                    required
                    rows={2}
                    placeholder="Key discovery or theory summary..."
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    className="w-full p-2.5 border border-black bg-white focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>

                {/* Body / Evidence */}
                <div>
                  <label className="block font-bold mb-1 uppercase text-[#111111]">
                    {type === 'lore' ? 'Detailed Archival Analysis' : 'Supporting Evidence & Timestamps'}
                  </label>
                  <textarea
                    rows={5}
                    placeholder="Provide timestamps, vocal pitch shifts, production notes, or historical context..."
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className="w-full p-2.5 border border-black bg-white font-editorial text-sm focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>

                {/* Citations Builder */}
                <div>
                  <label className="block font-bold mb-1 uppercase text-[#111111] flex items-center gap-1">
                    <Link2 size={13} />
                    <span>Archival Citations & Sources</span>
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
                      className="flex-1 p-2 border border-black bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleAddCitation}
                      className="px-3 py-2 bg-black text-white font-bold hover:bg-[#ff1493] flex items-center gap-1 transition-colors"
                    >
                      <Plus size={14} />
                      <span>Add</span>
                    </button>
                  </div>

                  {citations.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {citations.map((cite, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-[#ebe7e0] border border-black font-mono text-[11px]"
                        >
                          <span>{cite}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveCitation(idx)}
                            className="text-red-600 hover:text-black font-bold ml-1"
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
                    <label className="block font-bold mb-1 uppercase text-[#111111]">Archival Depth</label>
                    <select
                      value={depth}
                      onChange={(e) => setDepth(e.target.value as any)}
                      className="w-full p-2 border border-black bg-white"
                    >
                      <option value="casual">Casual (General Trivia)</option>
                      <option value="community">Community Notes (Sample & Production Breakdown)</option>
                      <option value="deep">Deep Read (Obscure Master Tapes & Hidden Motifs)</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block font-bold mb-1 uppercase text-[#111111]">Analytical Stance</label>
                    <input
                      type="text"
                      placeholder="e.g. close reading, tape analysis, perspective"
                      value={stance}
                      onChange={(e) => setStance(e.target.value)}
                      className="w-full p-2 border border-black bg-white"
                    />
                  </div>
                )}
              </div>
            ) : (
              /* Live Preview Pane */
              <div className="p-5 bg-white border-2 border-black space-y-4 my-4">
                <div className="flex items-center gap-2 border-b border-black pb-2">
                  <span className="px-2 py-0.5 bg-black text-[#e2f952] font-mono text-[10px] uppercase font-bold">
                    Rendered Preview Mode
                  </span>
                  <span className="text-xs text-neutral-500 italic">How readers will see this contribution</span>
                </div>

                <div>
                  <div className="text-[10px] font-mono uppercase text-neutral-500">Title</div>
                  <h3 className="font-display font-black text-xl text-[#111111]">{title || 'Untitled Entry'}</h3>
                </div>

                {excerpt && (
                  <div className="p-3 bg-[#f4f0ea] border-l-4 border-[#ff1493] italic font-editorial text-sm">
                    "{excerpt}"
                  </div>
                )}

                <div className="font-editorial text-base space-y-3 whitespace-pre-wrap leading-relaxed">
                  {body || 'No detailed body text provided yet.'}
                </div>

                {citations.length > 0 && (
                  <div className="pt-3 border-t border-black/20">
                    <span className="font-mono text-[10px] font-bold uppercase block mb-1">Citations & Sources</span>
                    <ul className="list-disc list-inside font-mono text-[11px] space-y-1">
                      {citations.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="pt-2 flex items-center justify-between gap-3 border-t border-black/20">
              <button
                type="button"
                onClick={handleClearDraft}
                className="text-neutral-500 hover:text-black underline text-xs font-mono"
              >
                Clear Form
              </button>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-black bg-white font-bold hover:bg-neutral-100"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="brutal-btn acid px-5 py-2 flex items-center gap-2 font-bold"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Publishing...</span>
                    </>
                  ) : (
                    <>
                      <Send size={14} />
                      <span>Publish Contribution</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
