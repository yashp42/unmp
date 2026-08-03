import React from 'react';

export interface BaseSkeletonProps {
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Base single skeleton block element using the brutalist styling system.
 */
export const BrutalSkeletonBlock: React.FC<BaseSkeletonProps> = ({
  className = '',
  style,
}) => {
  return (
    <div
      className={`brutal-skeleton ${className}`}
      style={style}
      aria-hidden="true"
    />
  );
};

export interface CardSkeletonProps {
  /** Aspect ratio for image header e.g. 'square' | 'video' | 'banner' | 'none' */
  mediaAspect?: 'square' | 'video' | 'banner' | 'none';
  /** Number of text lines */
  lines?: number;
  className?: string;
}

/**
 * Card skeleton shape for grids (Explore, Catalog, News, Contributors, Entities).
 */
export const BrutalSkeletonCard: React.FC<CardSkeletonProps> = ({
  mediaAspect = 'square',
  lines = 2,
  className = '',
}) => {
  const aspectClass =
    mediaAspect === 'square'
      ? 'aspect-square'
      : mediaAspect === 'video'
      ? 'aspect-video'
      : mediaAspect === 'banner'
      ? 'h-32'
      : '';

  return (
    <div
      className={`brutal-card p-5 space-y-4 bg-white ${className}`}
      data-testid="brutal-skeleton-card"
    >
      {mediaAspect !== 'none' && (
        <BrutalSkeletonBlock className={`w-full ${aspectClass}`} />
      )}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <BrutalSkeletonBlock className="h-4 w-24" />
          <BrutalSkeletonBlock className="h-4 w-12" />
        </div>
        <BrutalSkeletonBlock className="h-7 w-5/6" />
        {Array.from({ length: lines }).map((_, i) => (
          <BrutalSkeletonBlock
            key={i}
            className={`h-4 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`}
          />
        ))}
        <div className="pt-2 flex items-center gap-2">
          <BrutalSkeletonBlock className="h-6 w-16" />
          <BrutalSkeletonBlock className="h-6 w-20" />
        </div>
      </div>
    </div>
  );
};

export interface HeroSkeletonProps {
  /** Include right-hand visual artwork / media box */
  hasMedia?: boolean;
  className?: string;
}

/**
 * Hero skeleton shape for page headers (Album, Track, Index Headers, Landing).
 */
export const BrutalSkeletonHero: React.FC<HeroSkeletonProps> = ({
  hasMedia = true,
  className = '',
}) => {
  return (
    <div
      className={`brutal-card-static bg-[var(--parchment-deep)] p-8 md:p-12 border-2 border-[var(--ink)] shadow-[6px_6px_0_0_var(--ink)] ${className}`}
      data-testid="brutal-skeleton-hero"
    >
      <div className="grid lg:grid-cols-12 gap-8 items-center">
        <div className={`${hasMedia ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-5`}>
          <div className="flex items-center gap-3">
            <BrutalSkeletonBlock className="h-5 w-32" />
            <BrutalSkeletonBlock className="h-5 w-20" />
          </div>
          <BrutalSkeletonBlock className="h-14 w-full md:w-5/6" />
          <BrutalSkeletonBlock className="h-8 w-3/4" />
          <div className="space-y-2 pt-2">
            <BrutalSkeletonBlock className="h-4 w-full" />
            <BrutalSkeletonBlock className="h-4 w-4/5" />
          </div>
          <div className="flex flex-wrap gap-3 pt-4">
            <BrutalSkeletonBlock className="h-11 w-32" />
            <BrutalSkeletonBlock className="h-11 w-40" />
          </div>
        </div>
        {hasMedia && (
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <BrutalSkeletonBlock className="w-full max-w-sm aspect-square shadow-[6px_6px_0_0_var(--ink)]" />
          </div>
        )}
      </div>
    </div>
  );
};

export interface ArticleSkeletonProps {
  className?: string;
}

/**
 * Article skeleton shape for long-form lore, theories, news articles, detail pages.
 */
export const BrutalSkeletonArticle: React.FC<ArticleSkeletonProps> = ({
  className = '',
}) => {
  return (
    <div
      className={`brutal-card-static p-6 md:p-10 space-y-6 bg-white ${className}`}
      data-testid="brutal-skeleton-article"
    >
      <div className="space-y-3 pb-4 border-b-2 border-[var(--ink)]">
        <div className="flex justify-between items-center">
          <BrutalSkeletonBlock className="h-4 w-28" />
          <BrutalSkeletonBlock className="h-4 w-20" />
        </div>
        <BrutalSkeletonBlock className="h-10 w-full" />
        <BrutalSkeletonBlock className="h-5 w-1/2" />
      </div>

      <div className="space-y-3">
        <BrutalSkeletonBlock className="h-4 w-full" />
        <BrutalSkeletonBlock className="h-4 w-full" />
        <BrutalSkeletonBlock className="h-4 w-11/12" />
        <BrutalSkeletonBlock className="h-4 w-4/5" />
      </div>

      <div className="p-6 border-l-4 border-[var(--ink)] bg-[var(--parchment)] space-y-2">
        <BrutalSkeletonBlock className="h-5 w-full" />
        <BrutalSkeletonBlock className="h-5 w-3/4" />
      </div>

      <div className="space-y-3">
        <BrutalSkeletonBlock className="h-4 w-full" />
        <BrutalSkeletonBlock className="h-4 w-5/6" />
        <BrutalSkeletonBlock className="h-4 w-3/4" />
      </div>
    </div>
  );
};

export interface TableRowSkeletonProps {
  /** Number of columns */
  cols?: number;
  className?: string;
}

/**
 * TableRow skeleton shape for structured list / table views (Tracks, Audit Logs, Matrices).
 */
export const BrutalSkeletonTableRow: React.FC<TableRowSkeletonProps> = ({
  cols = 4,
  className = '',
}) => {
  return (
    <div
      className={`p-4 border-2 border-[var(--ink)] bg-white flex items-center justify-between gap-4 shadow-[2px_2px_0_0_var(--ink)] ${className}`}
      data-testid="brutal-skeleton-table-row"
    >
      <div className="flex items-center gap-3 flex-1">
        <BrutalSkeletonBlock className="h-8 w-8 shrink-0" />
        <div className="space-y-1.5 flex-1">
          <BrutalSkeletonBlock className="h-5 w-2/5" />
          <BrutalSkeletonBlock className="h-3.5 w-1/4" />
        </div>
      </div>
      {cols >= 3 && <BrutalSkeletonBlock className="h-6 w-24 hidden md:block" />}
      {cols >= 4 && <BrutalSkeletonBlock className="h-6 w-16 hidden lg:block" />}
      <BrutalSkeletonBlock className="h-8 w-20 shrink-0" />
    </div>
  );
};

/**
 * Compound namespace export for BrutalSkeleton components.
 */
export const BrutalSkeleton = {
  Block: BrutalSkeletonBlock,
  Card: BrutalSkeletonCard,
  Hero: BrutalSkeletonHero,
  Article: BrutalSkeletonArticle,
  TableRow: BrutalSkeletonTableRow,
};

export default BrutalSkeleton;
