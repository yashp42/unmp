import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Copy, Palette, Type, MousePointer, Box, FormInput } from 'lucide-react';

export const StyleGuide: React.FC = () => {
  const [copiedToken, setCopiedToken] = React.useState<string | null>(null);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedToken(text);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const colorTokens = [
    { name: '--parchment', hex: '#F4F0EA', bgClass: 'bg-[var(--parchment)]', textClass: 'text-[var(--ink)]', usage: 'Primary canvas background' },
    { name: '--parchment-deep', hex: '#EBE7E0', bgClass: 'bg-[var(--parchment-deep)]', textClass: 'text-[var(--ink)]', usage: 'Secondary section / card background' },
    { name: '--surface-white', hex: '#FFFFFF', bgClass: 'bg-white', textClass: 'text-[var(--ink)]', usage: 'Card surfaces & input fields' },
    { name: '--ink', hex: '#111111', bgClass: 'bg-[var(--ink)]', textClass: 'text-[var(--parchment)]', usage: 'Primary text, thick borders & dark buttons' },
    { name: '--ink-soft', hex: '#2a2a2a', bgClass: 'bg-[var(--ink-soft)]', textClass: 'text-[var(--parchment)]', usage: 'Body copy & subheadings' },
    { name: '--ink-mute', hex: '#555555', bgClass: 'bg-[var(--ink-mute)]', textClass: 'text-[var(--parchment)]', usage: 'Muted metadata & caption text' },
    { name: '--hyperpop', hex: '#FF1493', bgClass: 'bg-[var(--hyperpop)]', textClass: 'text-white', usage: 'Primary CTA accent & active callouts' },
    { name: '--acid', hex: '#CCFF00', bgClass: 'bg-[var(--acid)]', textClass: 'text-[var(--ink)]', usage: 'Highlight tags & selection state' },
    { name: '--chrome', hex: '#0055FF', bgClass: 'bg-[var(--chrome)]', textClass: 'text-white', usage: 'Secondary links & graph edge accents' },
    { name: '--warm', hex: '#E84C8A', bgClass: 'bg-[var(--warm)]', textClass: 'text-white', usage: 'Secondary warm accent' },
  ];

  const typographyTokens = [
    { name: '.text-display-xxl', font: 'Cabinet Grotesk 900', size: '4.5rem (72px)', class: 'text-display-xxl', sample: 'ARCHIVE UNIVERSE' },
    { name: '.text-display-xl', font: 'Cabinet Grotesk 800', size: '3.25rem (52px)', class: 'text-display-xl', sample: 'CULTURAL LORE INDEX' },
    { name: '.text-h1', font: 'Cabinet Grotesk 800', size: '2.25rem (36px)', class: 'text-h1', sample: 'SECTION HEADING LEVEL 1' },
    { name: '.text-h2', font: 'Cabinet Grotesk 700', size: '1.625rem (26px)', class: 'text-h2', sample: 'SUBSECTION HEADING LEVEL 2' },
    { name: '.text-h3', font: 'Cabinet Grotesk 700', size: '1.25rem (20px)', class: 'text-h3', sample: 'CARD HEADING LEVEL 3' },
    { name: '.text-body-lg / .editorial-prose', font: 'Cormorant Garamond 500', size: '1.25rem (20px)', class: 'text-body-lg font-editorial italic', sample: 'Music culture is a place to inhabit, not a stream to consume. Archived citations provide ground truth for sample genealogy.' },
    { name: '.text-body', font: 'Cabinet Grotesk 400', size: '1rem (16px)', class: 'text-body', sample: 'Standard body text for component descriptions, item lists, and inline annotations across the platform.' },
    { name: '.text-small', font: 'Cabinet Grotesk 500', size: '0.875rem (14px)', class: 'text-small', sample: 'Secondary body text for detailed card metadata, secondary lists, and modal tooltips.' },
    { name: '.meta / .meta-ink', font: 'IBM Plex Mono 600', size: '0.75rem (12px)', class: 'meta-ink', sample: 'CANONICAL RELEASE • 1994 • CATALOG #3049' },
    { name: '.text-citation', font: 'IBM Plex Mono 400', size: '0.7rem (11px)', class: 'text-citation', sample: 'Primary Citation: Interview with Madlib in Wax Poetics Issue #24, p. 88.' },
  ];

  return (
    <div className="max-w-[1480px] mx-auto px-4 md:px-6 py-8 space-y-12 bg-[var(--parchment)]">
      {/* Header */}
      <div className="brutal-card-static p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Link to="/admin" className="brutal-btn sm invert flex items-center gap-1">
              <ArrowLeft size={14} /> BACK TO ADMIN CMS
            </Link>
            <span className="tag-chip">SYSTEM DESIGN SYSTEM</span>
          </div>
          <h1 className="text-display-xl text-[var(--ink)]">
            MASTER STYLE GUIDE
          </h1>
          <p className="font-editorial text-body-lg italic text-[var(--ink-soft)] mt-1 max-w-2xl">
            A centralized reference for all typography scales, button tokens, color swatches, and structural layout primitives.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="tag-chip font-bold bg-[var(--ink)] text-[var(--parchment)]">
            DESIGN TOKENS v2.0
          </span>
        </div>
      </div>

      {/* SECTION 1: COLOR PALETTE */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
          <div className="flex items-center gap-2">
            <Palette size={20} className="text-[var(--hyperpop)]" />
            <h2 className="text-h2 text-[var(--ink)]">1. COLOR PALETTE & TOKENS</h2>
          </div>
          <span className="meta">10 CSS Variables</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {colorTokens.map((token) => (
            <div key={token.name} className="brutal-card p-4 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className={`h-16 w-full border-2 border-[var(--ink)] ${token.bgClass} flex items-center justify-center p-2`}>
                  <span className={`text-xs font-mono font-bold ${token.textClass}`}>{token.hex}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="meta-ink font-bold text-xs">{token.name}</span>
                  <button
                    onClick={() => copyToClipboard(token.name)}
                    className="p-1 hover:bg-[var(--parchment-deep)] transition-colors"
                    title="Copy token"
                  >
                    {copiedToken === token.name ? <Check size={12} className="text-green-600" /> : <Copy size={12} />}
                  </button>
                </div>
              </div>
              <p className="text-small text-[var(--ink-mute)]">{token.usage}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 2: TYPOGRAPHY SCALE */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
          <div className="flex items-center gap-2">
            <Type size={20} className="text-[var(--hyperpop)]" />
            <h2 className="text-h2 text-[var(--ink)]">2. TYPOGRAPHY SCALES</h2>
          </div>
          <span className="meta">10 Scale Tokens</span>
        </div>

        <div className="space-y-6">
          {typographyTokens.map((t) => (
            <div key={t.name} className="brutal-card p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ink)]/20 pb-2">
                <div className="flex items-center gap-3">
                  <span className="meta-ink font-bold bg-[var(--parchment-deep)] px-2 py-0.5 border border-[var(--ink)]">
                    {t.name}
                  </span>
                  <span className="meta">{t.font}</span>
                </div>
                <span className="meta">{t.size}</span>
              </div>
              <div className={t.class}>
                {t.sample}
              </div>
            </div>
          ))}

          {/* Dropcap Example */}
          <div className="brutal-card p-6 space-y-3">
            <div className="border-b border-[var(--ink)]/20 pb-2 flex justify-between items-center">
              <span className="meta-ink font-bold bg-[var(--parchment-deep)] px-2 py-0.5 border border-[var(--ink)]">
                .dropcap (Editorial Article Dropcap)
              </span>
              <span className="meta">Cormorant Garamond 1.25rem + Cabinet Dropcap</span>
            </div>
            <div className="editorial-prose dropcap space-y-2">
              <p>
                In 1993, a quiet revolution occurred in East Coast hip-hop production. By combining obscure jazz vinyl pressings with syncopated drum breaks, producers mapped out an entirely new audio genealogy that echoes through modern composition today.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: BUTTON VARIANTS */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
          <div className="flex items-center gap-2">
            <MousePointer size={20} className="text-[var(--hyperpop)]" />
            <h2 className="text-h2 text-[var(--ink)]">3. BUTTON VARIANTS & SIZES</h2>
          </div>
          <span className="meta">Standard & Small Sizing</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Standard Buttons */}
          <div className="brutal-card p-6 space-y-4">
            <h3 className="text-h3 text-[var(--ink)] border-b-2 border-[var(--ink)] pb-2">STANDARD BUTTONS (.brutal-btn)</h3>
            <div className="flex flex-wrap gap-3">
              <button className="brutal-btn">DEFAULT (INK)</button>
              <button className="brutal-btn invert">INVERT</button>
              <button className="brutal-btn accent">ACCENT (HYPERPOP)</button>
              <button className="brutal-btn acid">ACID</button>
              <button className="brutal-btn danger">DANGER</button>
              <button className="brutal-btn spotify">SPOTIFY</button>
              <button className="brutal-btn" disabled>DISABLED</button>
            </div>
          </div>

          {/* Small Buttons */}
          <div className="brutal-card p-6 space-y-4">
            <h3 className="text-h3 text-[var(--ink)] border-b-2 border-[var(--ink)] pb-2">SMALL BUTTONS (.brutal-btn.sm)</h3>
            <div className="flex flex-wrap gap-3 items-center">
              <button className="brutal-btn sm">DEFAULT (INK)</button>
              <button className="brutal-btn sm invert">INVERT</button>
              <button className="brutal-btn sm accent">JOIN / ACCENT</button>
              <button className="brutal-btn sm acid">ACID</button>
              <button className="brutal-btn sm danger">DANGER</button>
              <button className="brutal-btn sm spotify">SPOTIFY</button>
            </div>
          </div>

          {/* Fixed Height Header Buttons */}
          <div className="brutal-card p-6 space-y-4 md:col-span-2">
            <h3 className="text-h3 text-[var(--ink)] border-b-2 border-[var(--ink)] pb-2">HEADER ACTION BUTTONS (h-8 px-3.5)</h3>
            <p className="text-small text-[var(--ink-mute)]">Uniform 32px height buttons matching the global navigation header tokens.</p>
            <div className="flex flex-wrap gap-3 items-center bg-[var(--parchment-deep)] p-4 border border-[var(--ink)]">
              <button className="brutal-btn sm invert font-mono font-bold text-xs uppercase h-8 px-3.5 flex items-center justify-center">
                SEARCH
              </button>
              <button className="brutal-btn sm invert font-mono font-bold text-xs uppercase h-8 px-3.5 flex items-center justify-center">
                LOGIN
              </button>
              <button className="brutal-btn sm accent font-mono font-bold text-xs uppercase h-8 px-3.5 flex items-center justify-center">
                JOIN
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: CARDS & CONTAINERS */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
          <div className="flex items-center gap-2">
            <Box size={20} className="text-[var(--hyperpop)]" />
            <h2 className="text-h2 text-[var(--ink)]">4. CONTAINERS & CARDS</h2>
          </div>
          <span className="meta">Brutalist Surfaces</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="brutal-card p-6 space-y-3">
            <div className="flex justify-between items-center border-b border-[var(--ink)]/20 pb-2">
              <span className="meta-ink font-bold">.brutal-card</span>
              <span className="tag-chip">Interactive Hover</span>
            </div>
            <p className="text-body">
              Standard interactive brutalist card with 2px ink border, white background, and brutalist offset box-shadow that moves on hover.
            </p>
          </div>

          <div className="brutal-card-static p-6 space-y-3">
            <div className="flex justify-between items-center border-b border-[var(--ink)]/20 pb-2">
              <span className="meta-ink font-bold">.brutal-card-static</span>
              <span className="meta">Static Frame</span>
            </div>
            <p className="text-body">
              Static container with crisp 2px border and hard shadow, used for page banners, header blocks, and non-clickable summaries.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 5: INPUTS & FORMS */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
          <div className="flex items-center gap-2">
            <FormInput size={20} className="text-[var(--hyperpop)]" />
            <h2 className="text-h2 text-[var(--ink)]">5. FORM INPUTS & BADGES</h2>
          </div>
          <span className="meta">Control Primitives</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="brutal-card p-6 space-y-4">
            <h3 className="text-h3 text-[var(--ink)] border-b-2 border-[var(--ink)] pb-2">INPUT FIELDS (.brutal-input)</h3>
            <div className="space-y-3">
              <div>
                <label className="meta-ink mb-1 block">TEXT INPUT</label>
                <input type="text" className="brutal-input" placeholder="Type catalog query..." defaultValue="Madvillainy (2004)" />
              </div>
              <div>
                <label className="meta-ink mb-1 block">TEXTAREA (.editorial-prose)</label>
                <textarea className="brutal-input font-editorial text-body-lg" rows={2} placeholder="Write archival rationale..." defaultValue="Extracted sample from Sun Ra's 1973 live recording in Egypt." />
              </div>
            </div>
          </div>

          <div className="brutal-card p-6 space-y-4">
            <h3 className="text-h3 text-[var(--ink)] border-b-2 border-[var(--ink)] pb-2">TAG CHIPS & BADGES (.tag-chip)</h3>
            <div className="flex flex-wrap gap-2 items-center">
              <span className="tag-chip">CANONICAL NODE</span>
              <span className="tag-chip font-bold bg-[var(--ink)] text-[var(--parchment)]">ACTIVE REVIEW</span>
              <span className="tag-chip font-bold bg-[var(--hyperpop)] text-white">PRODUCER CREDIT</span>
              <span className="tag-chip font-bold bg-[var(--acid)] text-[var(--ink)]">100% MATCH</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: STRICT UX RULE - NO DECORATIVE ICONS */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
          <h2 className="text-h2 text-[var(--ink)]">6. STRICT UX DIRECTIVE: NO DECORATIVE ICONS</h2>
          <span className="tag-chip font-bold bg-[var(--hyperpop)] text-white">CORE UX MANDATE</span>
        </div>

        <div className="brutal-card-static p-6 bg-white space-y-4 border-2 border-[var(--ink)]">
          <div className="space-y-2">
            <h3 className="font-display font-black text-lg text-[var(--ink)] uppercase">
              Icons Must Only Be Used When Functionally Necessary
            </h3>
            <p className="font-editorial text-body-lg italic text-[var(--ink-soft)]">
              Do not include icons purely for visual decoration or aesthetic filler. Icons are reserved strictly for essential interactive feedback or functional clarity (such as back navigation arrows, modal close controls, or clipboard copy triggers).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 border-2 border-[#DC2626] bg-[#DC2626]/5 space-y-2">
              <span className="tag-chip font-bold bg-[#DC2626] text-white">FORBIDDEN PATTERN</span>
              <p className="text-small font-mono text-[var(--ink)]">
                Adding decorative flames, stars, warning triangles, or checkmarks inside standard text buttons, badge labels, or section titles.
              </p>
            </div>

            <div className="p-4 border-2 border-[var(--ink)] bg-[var(--acid)]/20 space-y-2">
              <span className="tag-chip font-bold bg-[var(--acid)] text-[var(--ink)]">PERMITTED USAGE</span>
              <p className="text-small font-mono text-[var(--ink)]">
                Functional utility triggers only (e.g. Back Arrow, Close Modal Cross, Copy Clipboard Icon).
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};


export default StyleGuide;
