import React from 'react';

interface UnmappedLogoProps {
  variant?: 'poster' | 'wordmark' | 'header' | 'badge';
  className?: string;
  color?: string;
  bgAcid?: boolean;
}

/**
 * Pure SVG vector implementation of the official Unmapped. logo banner & wordmark.
 * Uses exact textLength constraints and high-resolution viewBox geometry to guarantee zero clipping on any screen size.
 */
export const UnmappedLogo: React.FC<UnmappedLogoProps> = ({
  variant = 'wordmark',
  className = '',
  color = '#111111',
  bgAcid = false
}) => {
  if (variant === 'poster') {
    return (
      <div className={`w-full overflow-hidden border-2 border-[#111111] shadow-[4px_4px_0_0_#111111] bg-[#CCFF00] ${className}`}>
        <svg
          viewBox="0 0 1400 520"
          className="w-full h-auto block select-none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Acid Yellow Poster Background */}
          <rect width="1400" height="520" fill="#CCFF00" />

          {/* Top Left Monospace Manifest Lines */}
          <text x="60" y="70" fontFamily="'IBM Plex Mono', monospace" fontWeight="700" fontSize="24" letterSpacing="4.5" fill="#111111">
            A SLOW, DENSE,
          </text>
          <text x="60" y="108" fontFamily="'IBM Plex Mono', monospace" fontWeight="700" fontSize="24" letterSpacing="4.5" fill="#111111">
            DEEPLY LINKED
          </text>
          <text x="60" y="146" fontFamily="'IBM Plex Mono', monospace" fontWeight="700" fontSize="24" letterSpacing="4.5" fill="#111111">
            PLACE.
          </text>

          {/* Top Right Black Square Accent */}
          <rect x="1295" y="45" width="45" height="45" fill="#111111" />

          {/* Mid Left Graphic Accents */}
          <rect x="60" y="225" width="60" height="24" fill="#111111" />
          <rect x="60" y="268" width="40" height="40" fill="#111111" />

          {/* Main Unmapped. Wordmark with guaranteed SVG width fitting */}
          <text
            x="140"
            y="340"
            fontFamily="'Cabinet Grotesk', 'Arial Black', 'Helvetica Neue', sans-serif"
            fontWeight="900"
            fontStyle="italic"
            fontSize="195"
            letterSpacing="-0.04em"
            textLength="1120"
            lengthAdjust="spacingAndGlyphs"
            fill="#111111"
          >
            Unmapped.
          </text>

          {/* Bottom Title: MUSIC CULTURE */}
          <text x="60" y="465" fontFamily="'IBM Plex Mono', monospace" fontWeight="900" fontSize="34" letterSpacing="18" fill="#111111">
            MUSIC CULTURE
          </text>
        </svg>
      </div>
    );
  }

  if (variant === 'badge') {
    return (
      <div className={`inline-flex items-center gap-2 px-2.5 py-1 bg-[#CCFF00] border-2 border-[#111111] shadow-[2px_2px_0_0_#111111] ${className}`}>
        <div className="w-2 h-2 bg-[#111111]" />
        <span className="font-display font-black text-xs sm:text-sm tracking-tighter uppercase text-[#111111] italic">
          UNMAPPED.
        </span>
      </div>
    );
  }

  if (variant === 'header') {
    return (
      <div className={`flex items-center gap-2 group ${className}`}>
        {bgAcid ? (
          <div className="px-2.5 py-1 bg-[#CCFF00] border-2 border-[#111111] shadow-[2px_2px_0_0_#111111] flex items-center">
            <span className="font-display font-black text-xl sm:text-2xl tracking-tighter uppercase text-[#111111] italic leading-none">
              Unmapped.
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1">
            <span className="font-display font-black text-2xl sm:text-3xl tracking-tighter uppercase text-[var(--ink)] italic leading-none">
              Unmapped
            </span>
            <span className="w-2.5 h-2.5 bg-[#111111] inline-block mb-1" />
          </div>
        )}
      </div>
    );
  }

  // Default Wordmark
  return (
    <svg
      viewBox="0 0 1000 200"
      className={`h-8 sm:h-10 w-auto object-contain ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <text
        x="20"
        y="150"
        fontFamily="'Cabinet Grotesk', 'Arial Black', 'Helvetica Neue', sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="165"
        letterSpacing="-0.04em"
        textLength="940"
        lengthAdjust="spacingAndGlyphs"
        fill={color}
      >
        Unmapped.
      </text>
    </svg>
  );
};

export default UnmappedLogo;
