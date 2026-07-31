import React from 'react';

interface MarqueeProps {
  items: string[];
}

export const Marquee: React.FC<MarqueeProps> = ({ items }) => {
  const doubled = [...items, ...items];

  return (
    <div className="overflow-hidden border-y-2 border-[var(--ink)] bg-[var(--ink)] text-[var(--parchment)] py-3">
      <div className="marquee-track">
        {doubled.map((item, idx) => (
          <span key={idx} className="meta-ink !text-[var(--parchment)] text-sm flex items-center gap-3">
            <span className="inline-block w-2 h-2 bg-[var(--acid)]"></span>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
};
