import React from 'react';
import { UnmappedLogo } from './UnmappedLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-24 border-t-2 border-[var(--ink)] py-12 px-6 bg-[var(--parchment)]" data-testid="site-footer">
      <div className="max-w-[1480px] mx-auto grid md:grid-cols-3 gap-10 items-start">
        <div className="space-y-3">
          <UnmappedLogo variant="poster" className="w-full" />
        </div>
        <div>
          <div className="meta-ink mb-3 uppercase font-bold text-xs border-b border-[var(--ink)] pb-1">THE PRINCIPLES</div>
          <ul className="meta space-y-1.5 text-[var(--ink-soft)] font-mono text-xs">
            <li>· ANTI-FEED ARCHITECTURE</li>
            <li>· EARNED CULTURAL COMPLEXITY</li>
            <li>· PRODUCTIVE FRICTION & DEPTH</li>
            <li>· AMBIENT SOCIAL REVERENCE</li>
            <li>· PROGRESSIVE REVELATION</li>
          </ul>
        </div>
        <div>
          <div className="meta-ink mb-3 uppercase font-bold text-xs border-b border-[var(--ink)] pb-1">THE ARCHIVE MANIFESTO</div>
          <p className="font-editorial italic text-body-lg text-[var(--ink-soft)] leading-relaxed">
            A slow, dense, deeply linked place. Read carefully. Contribute generously. Argue politely.
          </p>
        </div>
      </div>
      <div className="max-w-[1480px] mx-auto mt-10 pt-6 border-t border-[var(--ink)]/20 meta-ink flex flex-wrap justify-between items-center gap-4 text-xs">
        <span>© UNMAPPED ARCHIVE · V1.0 · THE RABBIT HOLE BEGINS HERE</span>
        <span className="font-mono">HUMAN-CURATED CULTURAL INSTITUTION</span>
      </div>
    </footer>
  );
};

