import React, { useState } from 'react';
import { UnmappedLogo } from './UnmappedLogo';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useSyncTracker } from '../hooks/useSyncTracker';

const NAV_ITEMS = [
  { to: '/explore', label: 'Explore' },
  { to: '/news', label: 'News' },
  { to: '/connections', label: 'Connections' },
  { to: '/lore', label: 'Lore' },
  { to: '/theories', label: 'Theories' },
  { to: '/contributors', label: 'Curators' }
];

export const Header: React.FC = () => {
  const { user, logout } = useAuth();
  const { pendingCount, isSyncing } = useSyncTracker();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setIsSearchOpen(false);
    }
  };

  return (
    <header 
      className="fixed top-0 left-0 right-0 z-50 border-b-2 border-[var(--ink)] bg-[var(--parchment)]/65 backdrop-blur-md transition-all w-full"
      data-testid="site-header"
    >
      <div className="max-w-[1480px] w-full mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
        
        {/* Brand Logo */}
        <div className="flex items-center shrink-0">
          <Link to="/" className="flex items-center gap-1.5 group" data-testid="logo-link" aria-label="Unmapped Home">
            <UnmappedLogo variant="header" bgAcid={true} />
            <span className="font-mono font-bold text-[11px] text-[var(--ink-soft)] tracking-wider uppercase hidden xl:inline border-l-2 border-[var(--ink)] pl-2 ml-1 whitespace-nowrap">
              MUSIC CULTURE ARCHIVE
            </span>
          </Link>
          {(pendingCount > 0 || isSyncing) && (
            <span
              className="ml-2 px-1.5 py-0.5 bg-[#CCFF00] text-black border border-black font-mono font-bold text-[10px] tracking-wider uppercase flex items-center gap-1 animate-pulse"
              title="Local changes pending sync to Firestore backend"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-black animate-ping" />
              <span className="hidden sm:inline">SYNCING ({pendingCount})</span>
            </span>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-0.5 lg:gap-1 overflow-x-auto no-scrollbar" aria-label="Main Navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
              className={({ isActive }) =>
                `px-2 lg:px-2.5 py-1 font-display font-bold text-[11px] lg:text-xs uppercase tracking-wider whitespace-nowrap transition-all border-2 ${
                  isActive
                    ? 'bg-[var(--ink)] text-[var(--parchment)] border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]'
                    : 'border-transparent text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--ink)]/5'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Search Bar */}
        <div className="hidden lg:flex items-center shrink min-w-0 w-32 xl:w-48 transition-all">
          <form onSubmit={handleSearch} className="w-full relative flex items-center" role="search">
            <input
              data-testid="header-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="SEARCH..."
              aria-label="Search the archive"
              className="w-full px-2.5 py-1 border-2 border-[var(--ink)] font-mono text-[11px] uppercase bg-white/80 focus:bg-white focus:outline-none focus:ring-0 transition-colors placeholder-[var(--ink-mute)]"
            />
            <button
              type="submit"
              className="sr-only"
              aria-label="Search"
            >
              Search
            </button>
          </form>
        </div>

        {/* Action Controls & User Account */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Search Toggle for Medium/Small Screens */}
          <button
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            className="lg:hidden brutal-btn sm invert font-mono font-bold text-[11px] uppercase h-7 sm:h-8 px-2.5 flex items-center justify-center"
            aria-label="Toggle search input"
            title="Search Archive"
          >
            SEARCH
          </button>

          {/* User Account Controls */}
          {user ? (
            <div className="flex items-center gap-1 sm:gap-1.5">
              <Link
                to="/my-world"
                className="brutal-btn sm invert font-mono font-bold text-[11px] sm:text-xs h-7 sm:h-8 px-2 sm:px-2.5 flex items-center max-w-[110px] sm:max-w-[140px] truncate"
                data-testid="my-world-link"
                title={`Logged in as @${user.handle}`}
              >
                <span className="truncate font-mono font-bold">@{user.handle}</span>
              </Link>

              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="brutal-btn sm invert font-mono font-bold text-[11px] sm:text-xs uppercase h-7 sm:h-8 px-2 sm:px-2.5 flex items-center justify-center"
                  data-testid="admin-link"
                  title="Admin CMS"
                >
                  ADMIN
                </Link>
              )}

              <button
                onClick={logout}
                className="brutal-btn sm invert font-mono font-bold text-[11px] sm:text-xs uppercase h-7 sm:h-8 px-2 sm:px-2.5 flex items-center justify-center hover:bg-red-600 hover:text-white transition-colors"
                data-testid="logout-btn"
                title="Log Out"
                aria-label="Log Out"
              >
                LOGOUT
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 sm:gap-1.5">
              <Link
                to="/login"
                className="brutal-btn sm invert font-mono font-bold text-[11px] sm:text-xs uppercase h-7 sm:h-8 px-2.5 sm:px-3 flex items-center justify-center"
                data-testid="login-link"
              >
                LOGIN
              </Link>
              <Link
                to="/register"
                className="brutal-btn sm accent font-mono font-bold text-[11px] sm:text-xs uppercase h-7 sm:h-8 px-2.5 sm:px-3 flex items-center justify-center"
                data-testid="register-link"
              >
                JOIN
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Medium Screen Dropdown Search Bar */}
      {isSearchOpen && (
        <div className="lg:hidden border-t-2 border-[var(--ink)] px-4 py-2.5 bg-[var(--parchment)] animate-in fade-in-0 duration-150">
          <form onSubmit={handleSearch} className="flex items-center gap-2 max-w-xl mx-auto" role="search">
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="SEARCH ALBUMS, ARTISTS, LORE, THEORIES..."
              aria-label="Search the archive"
              className="w-full px-3 py-2 border-2 border-[var(--ink)] font-mono text-xs uppercase bg-white focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              className="brutal-btn !py-2 !px-4 text-xs font-mono font-bold bg-[var(--ink)] text-[var(--parchment)]"
            >
              SEARCH
            </button>
          </form>
        </div>
      )}
    </header>
  );
};


