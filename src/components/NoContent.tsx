import React from 'react';
import { Link } from 'react-router-dom';
import { SearchX, FolderX, Compass, FileQuestion, Plus, RefreshCw, LucideIcon } from 'lucide-react';

export interface NoContentProps {
  /** Main title for the empty state */
  title?: string;
  /** Explanatory description */
  description?: string;
  /** Categorical tag label (e.g. SEARCH_VOID, UNMAPPED_EDGE, EMPTY_COLLECTION) */
  tag?: string;
  /** Label for the call-to-action button */
  actionLabel?: string;
  /** Click handler for primary action button */
  onAction?: () => void;
  /** Navigation link target for primary action button (if onAction not provided) */
  actionLink?: string;
  /** Icon component to display above heading */
  icon?: LucideIcon;
  /** Accent theme for the empty state badge/button: 'hyperpop' | 'acid' | 'dark' */
  accentStyle?: 'hyperpop' | 'acid' | 'dark';
  /** Additional custom class names */
  className?: string;
}

export const NoContent: React.FC<NoContentProps> = ({
  title = 'NO ARCHIVAL RECORDS FOUND',
  description = 'There are no items matching your current filters or search query in the knowledge matrix.',
  tag = 'COLLECTION_VOID',
  actionLabel,
  onAction,
  actionLink,
  icon: Icon = FileQuestion,
  accentStyle = 'hyperpop',
  className = '',
}) => {
  const getBadgeStyle = () => {
    switch (accentStyle) {
      case 'acid':
        return 'bg-[var(--acid)] text-[var(--ink)] border-2 border-[var(--ink)] font-mono text-xs px-3 py-1 uppercase tracking-wider font-bold shadow-[2px_2px_0_0_var(--ink)]';
      case 'dark':
        return 'bg-[var(--ink)] text-[var(--parchment)] border-2 border-[var(--ink)] font-mono text-xs px-3 py-1 uppercase tracking-wider font-bold shadow-[2px_2px_0_0_var(--ink)]';
      case 'hyperpop':
      default:
        return 'bg-[var(--hyperpop)] text-white border-2 border-[var(--ink)] font-mono text-xs px-3 py-1 uppercase tracking-wider font-bold shadow-[2px_2px_0_0_var(--ink)]';
    }
  };

  const getButtonStyle = () => {
    switch (accentStyle) {
      case 'acid':
        return 'brutal-btn acid inline-flex items-center gap-2';
      case 'dark':
        return 'brutal-btn inline-flex items-center gap-2';
      case 'hyperpop':
      default:
        return 'brutal-btn accent inline-flex items-center gap-2';
    }
  };

  const renderActionButton = () => {
    if (!actionLabel) return null;

    if (onAction) {
      return (
        <button
          onClick={onAction}
          className={getButtonStyle()}
          type="button"
        >
          <RefreshCw className="w-4 h-4" />
          <span>{actionLabel}</span>
        </button>
      );
    }

    if (actionLink) {
      return (
        <Link to={actionLink} className={getButtonStyle()}>
          <Plus className="w-4 h-4" />
          <span>{actionLabel}</span>
        </Link>
      );
    }

    return null;
  };

  return (
    <div
      className={`brutal-card-static bg-[var(--parchment-deep)] p-8 md:p-12 text-center my-6 space-y-6 relative overflow-hidden border-2 border-[var(--ink)] ${className}`}
      data-testid="no-content-component"
    >
      {/* Background Decorative Accent Stripe */}
      <div className="absolute -right-8 -top-8 w-24 h-24 bg-[var(--ink)] opacity-5 rotate-12 pointer-events-none" />

      {/* Header Badge */}
      <div className="flex justify-center">
        <span className={getBadgeStyle()}>
          [ {tag} ]
        </span>
      </div>

      {/* Icon Wrapper */}
      <div className="w-16 h-16 mx-auto bg-white border-2 border-[var(--ink)] flex items-center justify-center shadow-[4px_4px_0_0_var(--ink)]">
        <Icon className="w-8 h-8 text-[var(--ink)]" />
      </div>

      {/* Title & Description */}
      <div className="space-y-2 max-w-xl mx-auto">
        <h3 className="text-h3 font-display uppercase tracking-tight text-[var(--ink)]">
          {title}
        </h3>
        <p className="editorial-prose text-base md:text-lg text-[var(--ink-soft)] italic leading-relaxed">
          {description}
        </p>
      </div>

      {/* CTA Button */}
      {renderActionButton() && (
        <div className="pt-2 flex justify-center">
          {renderActionButton()}
        </div>
      )}
    </div>
  );
};

export default NoContent;
