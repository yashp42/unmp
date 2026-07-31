import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { api } from '../lib/api';

interface BreadcrumbItem {
  label: string;
  path: string;
  isLast: boolean;
}

const SECTION_LABELS: Record<string, { label: string; parentPath?: string }> = {
  explore: { label: 'EXPLORE' },
  news: { label: 'MUSIC NEWS' },
  connections: { label: 'CONNECTION MAP' },
  lore: { label: 'LORE INDEX' },
  theories: { label: 'THEORIES INDEX' },
  theory: { label: 'THEORIES', parentPath: '/theories' },
  contributors: { label: 'CURATORS' },
  c: { label: 'CURATORS', parentPath: '/contributors' },
  album: { label: 'ALBUMS', parentPath: '/explore' },
  track: { label: 'TRACKS', parentPath: '/explore' },
  'my-world': { label: 'MY WORLD' },
  admin: { label: 'ADMIN CMS' },
  'style-guide': { label: 'STYLE GUIDE', parentPath: '/admin' },
  cip: { label: 'INTELLIGENCE' },
  search: { label: 'SEARCH ARCHIVE' },
  login: { label: 'LOGIN' },
  register: { label: 'JOIN' },
};

const titleCache = new Map<string, string>();

export const Breadcrumbs: React.FC = () => {
  const location = useLocation();
  const [dynamicTitle, setDynamicTitle] = useState<string | null>(null);

  const pathname = location.pathname;

  // Fetch dynamic title for single entity routes like /album/:id, /lore/:id, /theory/:id, /track/:id
  useEffect(() => {
    let isMounted = true;
    setDynamicTitle(null);

    const segments = pathname.split('/').filter(Boolean);
    if (segments.length >= 2) {
      const type = segments[0];
      const id = segments[1];
      const cacheKey = `${type}:${id}`;

      if (titleCache.has(cacheKey)) {
        setDynamicTitle(titleCache.get(cacheKey)!);
        return;
      }

      const fetchTitle = async () => {
        try {
          let fetchedTitle: string | null = null;
          if (type === 'album') {
            const data = await api.getAlbum(id);
            if (data?.title) fetchedTitle = data.title.toUpperCase();
          } else if (type === 'track') {
            const data = await api.getTrack(id);
            if (data?.title) fetchedTitle = data.title.toUpperCase();
          } else if (type === 'lore') {
            const data = await api.getLore(id);
            if (data?.title) fetchedTitle = data.title.toUpperCase();
          } else if (type === 'theory') {
            const data = await api.getTheory(id);
            if (data?.title) fetchedTitle = data.title.toUpperCase();
          } else if (type === 'c') {
            fetchedTitle = `@${id}`;
          }

          if (fetchedTitle) {
            titleCache.set(cacheKey, fetchedTitle);
            if (isMounted) setDynamicTitle(fetchedTitle);
          }
        } catch (_) {
          // If fetch fails, keep default formatted ID
        }
      };

      fetchTitle();
    }

    return () => {
      isMounted = false;
    };
  }, [pathname]);

  // If on home page, do not render breadcrumb bar
  if (pathname === '/') {
    return null;
  }

  const segments = pathname.split('/').filter(Boolean);
  const items: BreadcrumbItem[] = [
    { label: 'HOME', path: '/', isLast: segments.length === 0 },
  ];

  let accumulatedPath = '';

  segments.forEach((segment, idx) => {
    accumulatedPath += `/${segment}`;
    const isLast = idx === segments.length - 1;

    let label = segment.toUpperCase();

    // Check pre-configured section mapping
    if (SECTION_LABELS[segment]) {
      label = SECTION_LABELS[segment].label;
      // If segment specifies a logical parent that isn't the direct URL (e.g. style-guide parent is admin)
      const parentPath = SECTION_LABELS[segment].parentPath;
      if (parentPath && idx === 0) {
        const parentSegment = parentPath.replace('/', '');
        if (SECTION_LABELS[parentSegment]) {
          items.push({
            label: SECTION_LABELS[parentSegment].label,
            path: parentPath,
            isLast: false,
          });
        }
      }
    } else if (isLast && dynamicTitle) {
      label = dynamicTitle;
    } else if (segment.includes('-') || segment.includes('_')) {
      // Human readable fallback for unknown slug/ID
      label = segment.replace(/[-_]/g, ' ').toUpperCase();
    }

    items.push({
      label,
      path: accumulatedPath,
      isLast,
    });
  });

  return (
    <nav
      aria-label="Breadcrumb Navigation"
      className="bg-[var(--parchment-deep)] border-b border-[var(--ink)]/20 py-2 px-4 md:px-6 w-full text-xs font-mono select-none"
      data-testid="breadcrumb-nav"
    >
      <div className="max-w-[1480px] mx-auto flex items-center gap-1.5 flex-wrap text-[var(--ink-soft)]">
        {items.map((item, index) => (
          <React.Fragment key={`${item.path}-${index}`}>
            {index > 0 && (
              <ChevronRight
                size={12}
                className="text-[var(--ink-mute)] shrink-0"
                aria-hidden="true"
              />
            )}
            {item.isLast ? (
              <span
                className="font-bold text-[var(--ink)] bg-[var(--parchment)] px-1.5 py-0.5 border border-[var(--ink)]/30 truncate max-w-[280px] sm:max-w-[400px]"
                aria-current="page"
                title={item.label}
              >
                {item.label}
              </span>
            ) : (
              <Link
                to={item.path}
                className="hover:text-[var(--hyperpop)] hover:underline flex items-center gap-1 transition-colors uppercase font-medium"
              >
                {index === 0 && <Home size={12} className="inline-block shrink-0 -mt-0.5" />}
                <span>{item.label}</span>
              </Link>
            )}
          </React.Fragment>
        ))}
      </div>
    </nav>
  );
};

export default Breadcrumbs;
