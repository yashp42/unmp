import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-6 py-24 text-center">
      <div className="inline-flex items-center justify-center w-16 h-16 bg-[#CCFF00] border-2 border-[#111111] shadow-[4px_4px_0_0_#111111] mb-6">
        <Compass size={32} />
      </div>

      <span className="meta text-[var(--hyperpop)] block mb-2 font-bold">
        404 // UNMAPPED TERRITORY
      </span>

      <h1 className="font-display font-black text-4xl mb-4 tracking-tight uppercase text-[var(--ink)]">
        Node Outside The Connection Graph
      </h1>

      <p className="font-editorial italic text-xl text-[var(--ink-soft)] mb-8 leading-relaxed">
        The archive node or URL you requested has not been cataloged in this music culture index yet.
      </p>

      <div className="flex justify-center gap-4">
        <Link to="/" className="brutal-btn acid">
          <ArrowLeft size={16} /> Return Home
        </Link>
        <Link to="/explore" className="brutal-btn invert">
          Explore Archives
        </Link>
      </div>
    </div>
  );
}
