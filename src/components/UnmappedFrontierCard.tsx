import React, { useState } from 'react';
import { api } from '../lib/api';

interface UnmappedFrontierCardProps {
  entityName: string;
  entityType: 'artist' | 'album' | 'track' | 'lore';
  entityId: string;
}

export const UnmappedFrontierCard: React.FC<UnmappedFrontierCardProps> = ({
  entityName,
  entityType,
  entityId
}) => {
  const [proposal, setProposal] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposal.trim()) return;
    setSubmitting(true);
    try {
      await api.createCitation({
        title: `Research Hypothesis for ${entityName}`,
        excerpt_quote: proposal,
        source_type: 'interview',
        author_or_publisher: 'Unmapped Community Researcher',
        entity_type: entityType,
        entity_id: entityId,
        verified: false
      });
      setSubmitted(true);
      setProposal('');
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="brutal-card-static p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-[var(--ink)] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-h3 text-[var(--ink)]">
              UNMAPPED FRONTIER HYPOTHESIS
            </h3>
            <span className="tag-chip font-bold">
              OPEN RESEARCH
            </span>
          </div>
          <p className="font-editorial italic text-body-lg text-[var(--ink-soft)] mt-1">
            This node sits on the edge of the Unmapped network. Help curators trace its sample DNA and influences.
          </p>
        </div>
      </div>

      {submitted ? (
        <div className="p-4 bg-white border-2 border-[var(--ink)] meta-ink flex items-center gap-2">
          <span className="font-bold">[SUBMITTED]</span>
          <span>Research hypothesis recorded! Our editorial board will audit primary citations.</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            value={proposal}
            onChange={(e) => setProposal(e.target.value)}
            placeholder={`Propose a sample source, producer connection, or primary citation for ${entityName}...`}
            rows={3}
            className="w-full bg-white border-2 border-[var(--ink)] font-editorial text-body-lg p-3 focus:outline-none focus:ring-0 placeholder-[var(--ink-mute)]"
          />
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 font-mono text-xs">
            <span className="meta-ink">
              CONFIDENTIAL COMMUNITY SUBMISSION • EDITORIAL REVIEW
            </span>
            <button
              type="submit"
              disabled={submitting || !proposal.trim()}
              className="brutal-btn sm self-end sm:self-auto"
            >
              {submitting ? 'SUBMITTING...' : 'PROPOSE CONNECTION'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

