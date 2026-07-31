import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-24 border-t-2 border-[var(--ink)] py-12 px-6 bg-[var(--parchment)]" data-testid="site-footer">
      <div className="max-w-[1480px] mx-auto grid md:grid-cols-3 gap-10">
        <div>
          <div className="text-h1 text-[var(--ink)]">
            unmapped
          </div>
          <p className="font-editorial text-body-lg mt-2 italic text-[var(--ink-soft)]">
            music culture is a place to inhabit, not a stream to consume.
          </p>
        </div>
        <div>
          <div className="meta-ink mb-3 uppercase">THE PRINCIPLES</div>
          <ul className="meta space-y-1.5 text-[var(--ink-soft)]">
            <li>· ANTI-FEED ARCHITECTURE</li>
            <li>· EARNED CULTURAL COMPLEXITY</li>
            <li>· PRODUCTIVE FRICTION & DEPTH</li>
            <li>· AMBIENT SOCIAL REVERENCE</li>
            <li>· PROGRESSIVE REVELATION</li>
          </ul>
        </div>
        <div>
          <div className="meta-ink mb-3 uppercase">THE ARCHIVE</div>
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

