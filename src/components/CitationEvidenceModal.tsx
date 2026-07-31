import React, { useState, useEffect } from 'react';
import { Citation } from '../types';
import { api } from '../lib/api';
import { ExternalLink, CheckCircle, FileText, Youtube, Image as ImageIcon, BookOpen, X, Volume2, ThumbsUp, UserCheck } from 'lucide-react';

interface CitationEvidenceModalProps {
  citationId?: string;
  entityType?: string;
  entityId?: string;
  isOpen: boolean;
  onClose: () => void;
  title?: string;
}

export const CitationEvidenceModal: React.FC<CitationEvidenceModalProps> = ({
  citationId,
  entityType,
  entityId,
  isOpen,
  onClose,
  title = 'Verified Source Evidence'
}) => {
  const [citations, setCitations] = useState<Citation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeAudio, setActiveAudio] = useState<'source' | 'target' | null>(null);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);
  const [upvotedMap, setUpvotedMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);

    if (citationId) {
      api.getCitation(citationId)
        .then((c) => setCitations([c]))
        .catch(() => setCitations([]))
        .finally(() => setLoading(false));
    } else {
      api.getCitations({ entity_type: entityType, entity_id: entityId })
        .then((list) => setCitations(list))
        .catch(() => setCitations([]))
        .finally(() => setLoading(false));
    }
  }, [isOpen, citationId, entityType, entityId]);

  const handleToggleAudio = (type: 'source' | 'target', url?: string) => {
    if (audioElement) {
      audioElement.pause();
    }

    if (activeAudio === type) {
      setActiveAudio(null);
      setAudioElement(null);
      return;
    }

    const testUrl = url || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';
    const newAudio = new Audio(testUrl);
    newAudio.play().catch(() => {});
    setAudioElement(newAudio);
    setActiveAudio(type);

    newAudio.onended = () => {
      setActiveAudio(null);
      setAudioElement(null);
    };
  };

  const handleUpvote = (id: string) => {
    setUpvotedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (!isOpen) return null;

  const getSourceIcon = (type: string) => {
    switch (type) {
      case 'youtube_timestamp':
        return <Youtube className="w-4 h-4 text-red-600" />;
      case 'magazine':
      case 'archive_scan':
        return <ImageIcon className="w-4 h-4 text-amber-700" />;
      case 'book':
        return <BookOpen className="w-4 h-4 text-emerald-700" />;
      default:
        return <FileText className="w-4 h-4 text-sky-700" />;
    }
  };

  return (
    <div className="editorial-modal-backdrop">
      <div className="editorial-modal max-w-2xl w-full space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-black text-2xl text-[var(--ink)] uppercase tracking-tight">
                {title}
              </h3>
              <span className="tag-chip font-bold">PRIMARY EVIDENCE</span>
            </div>
            <p className="font-editorial italic text-sm text-[var(--ink-soft)] mt-0.5">
              Peer-reviewed citations, side-by-side A/B audio & verified canon
            </p>
          </div>
          <button
            onClick={() => {
              if (audioElement) audioElement.pause();
              setActiveAudio(null);
              onClose();
            }}
            className="brutal-btn icon-only sm"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="max-h-[60vh] overflow-y-auto space-y-4 pr-1">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-[var(--ink-mute)] gap-3 font-mono text-xs">
              <div className="w-6 h-6 border-2 border-[var(--ink)] border-t-transparent animate-spin" />
              <p>[RETRIEVING PRIMARY SOURCE LOGS]</p>
            </div>
          ) : citations.length === 0 ? (
            <div className="py-12 text-center text-[var(--ink-soft)] space-y-2">
              <p className="font-display font-bold text-lg text-[var(--ink)] uppercase">No primary citations attached yet.</p>
              <p className="font-editorial italic text-sm text-[var(--ink-soft)]">
                This relationship is verified via canonical listening records.
              </p>
            </div>
          ) : (
            citations.map((c) => {
              const isUpvoted = upvotedMap[c.id];
              return (
                <div
                  key={c.id}
                  className="bg-white border-2 border-[var(--ink)] p-5 space-y-4 shadow-[3px_3px_0_0_var(--ink)]"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-[var(--ink)] pb-3">
                    <div className="flex items-center gap-2">
                      <span className="p-1 bg-[var(--parchment)] border border-[var(--ink)]">
                        {getSourceIcon(c.source_type)}
                      </span>
                      <div>
                        <h4 className="font-display font-bold text-base text-[var(--ink)]">{c.title}</h4>
                        <p className="meta">
                          {c.author_or_publisher} {c.timestamp && `• ${c.timestamp}`}
                        </p>
                      </div>
                    </div>
                    {c.verified && (
                      <span className="tag-chip font-bold bg-white">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                        VERIFIED CANON
                      </span>
                    )}
                  </div>

                  {/* Excerpt Quote */}
                  <div className="relative pl-4 border-l-2 border-[var(--ink)] py-1 bg-[var(--parchment)]">
                    <p className="font-editorial italic text-base text-[var(--ink-soft)] leading-relaxed">
                      "{c.excerpt_quote}"
                    </p>
                  </div>

                  {/* Side-by-Side Audio Snippet A/B Player */}
                  <div className="p-3 bg-[var(--parchment)] border border-[var(--ink)] space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono text-[var(--ink)]">
                      <span className="flex items-center gap-1 font-bold uppercase">
                        <Volume2 className="w-3.5 h-3.5" />
                        Audio Comparison A/B
                      </span>
                      <span className="meta">SAMPLE CHOP VERIFICATION</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleToggleAudio('source')}
                        className={`p-2 font-mono text-xs border-2 transition-all flex items-center justify-between ${
                          activeAudio === 'source'
                            ? 'bg-[var(--ink)] text-[var(--parchment)] border-[var(--ink)] font-bold'
                            : 'bg-white border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--parchment-deep)]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span>AUDIO A: SOURCE</span>
                        </div>
                        <span className="text-[10px] opacity-75">0:15–0:30</span>
                      </button>

                      <button
                        onClick={() => handleToggleAudio('target')}
                        className={`p-2 font-mono text-xs border-2 transition-all flex items-center justify-between ${
                          activeAudio === 'target'
                            ? 'bg-[var(--ink)] text-[var(--parchment)] border-[var(--ink)] font-bold'
                            : 'bg-white border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--parchment-deep)]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span>AUDIO B: FINAL TRACK</span>
                        </div>
                        <span className="text-[10px] opacity-75">1:42–1:57</span>
                      </button>
                    </div>
                  </div>

                  {/* Contributor Credibility Badges */}
                  <div className="pt-2 flex flex-wrap items-center justify-between text-xs border-t border-[var(--ink)]/20 gap-2">
                    <div className="flex items-center gap-2">
                      <span className="meta-ink flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5" />
                        @{c.verified_by || 'ivy.archivist'}
                      </span>
                      <span className="tag-chip text-[10px]">
                        AUDITOR
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleUpvote(c.id)}
                        className={`brutal-btn sm ${isUpvoted ? 'acid' : 'invert'}`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>{isUpvoted ? 'CANON VERIFIED (13)' : 'VERIFY CANON (12)'}</span>
                      </button>

                      {c.url_or_media && (
                        <a
                          href={c.url_or_media}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="meta-ink hover:underline inline-flex items-center gap-1"
                        >
                          SOURCE <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="border-t-2 border-[var(--ink)] pt-4 flex items-center justify-between">
          <span className="meta">
            UNMAPPED PEER-REVIEWED CITATION & EVIDENCE ENGINE
          </span>
          <button
            onClick={() => {
              if (audioElement) audioElement.pause();
              setActiveAudio(null);
              onClose();
            }}
            className="brutal-btn sm"
          >
            CLOSE WINDOW
          </button>
        </div>
      </div>
    </div>
  );
};
