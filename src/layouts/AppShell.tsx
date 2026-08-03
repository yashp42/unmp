import React, { useState, useEffect } from 'react';
import { Header } from '../components/Header';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { Footer } from '../components/Footer';
import { AudioPlayerBar } from '../components/AudioPlayerBar';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [scrollPercent, setScrollPercent] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
      const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (height > 0) {
        const scrolled = Math.min(100, Math.max(0, (winScroll / height) * 100));
        setScrollPercent(Math.round(scrolled));
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="App flex flex-col min-h-screen pt-16 pb-24 relative">
      {/* Top Brutalist Progress Rail */}
      <div className="fixed top-0 left-0 w-full h-[3px] bg-[var(--ink)] z-[100] pointer-events-none">
        <div
          className="h-full bg-[var(--hyperpop)] transition-all duration-75"
          style={{ width: `${scrollPercent}%` }}
        />
      </div>

      <Header />
      <Breadcrumbs />
      <main className="flex-1 min-h-[60vh]">{children}</main>
      <Footer />
      <AudioPlayerBar />
    </div>
  );
};


