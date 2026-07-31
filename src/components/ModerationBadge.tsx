import React from 'react';

export const ModerationBadge: React.FC<{ role?: string; size?: 'sm' | 'md' }> = ({ role, size = 'sm' }) => {
  if (!role) return null;
  const norm = role.toLowerCase().replace(/[\s-]/g, '_');

  if (norm.includes('musicologist') || norm === 'admin') {
    return (
      <span className={`inline-flex items-center bg-[#ffd700] text-black border border-black font-mono font-bold uppercase ${size === 'md' ? 'px-2 py-0.5 text-xs' : 'px-1.5 py-0.2 text-[10px]'}`}>
        <span>Verified Musicologist</span>
      </span>
    );
  }
  if (norm.includes('contributor')) {
    return (
      <span className={`inline-flex items-center bg-[#e2f952] text-black border border-black font-mono font-bold uppercase ${size === 'md' ? 'px-2 py-0.5 text-xs' : 'px-1.5 py-0.2 text-[10px]'}`}>
        <span>Community Contributor</span>
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center bg-black text-[#e2f952] border border-black font-mono font-bold uppercase ${size === 'md' ? 'px-2 py-0.5 text-xs' : 'px-1.5 py-0.2 text-[10px]'}`}>
      <span>{role}</span>
    </span>
  );
};
