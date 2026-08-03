# Project Instructions & Style Guide Rules

## Editorial CMS Suite UI/UX Style Guide
For all frontend and backend changes, UI component design, layout adjustments, and new feature implementations:

1. **Design System & Palette**:
   - Primary Canvas: `--parchment` (#F4F0EA) / Secondary: `--parchment-deep` (#EBE7E0) / Surface: `#FFFFFF`
   - Ink & Borders: `--ink` (#111111) for primary text, 2px solid borders, and dark buttons
   - Muted/Prose Text: `--ink-soft` (#2a2a2a) for body copy, `--ink-mute` (#555555) for metadata/captions
   - Accents: `--hyperpop` (#FF1493) for primary CTAs/active callouts, `--acid` (#CCFF00) for highlight tags/selection, `--chrome` (#0055FF) for links/graph edges, `--warm` (#E84C8A) for secondary warm accents

2. **Typography Hierarchy**:
   - Display/Headings: `Cabinet Grotesk` (`.text-display-xxl`, `.text-display-xl`, `.text-h1`, `.text-h2`, `.text-h3`)
   - Editorial Narrative/Prose: `Cormorant Garamond` (`.text-body-lg`, `.editorial-prose`, `.dropcap`)
   - Standard Body: `Cabinet Grotesk` (`.text-body`, `.text-small`)
   - Metadata/Citations: `IBM Plex Mono` (`.meta`, `.meta-ink`, `.text-citation`)

3. **Brutalist Design Primitives**:
   - Buttons: `.brutal-btn`, `.brutal-btn.invert`, `.brutal-btn.accent`, `.brutal-btn.acid`, `.brutal-btn.sm`
   - Cards & Surfaces: `.brutal-card`, `.brutal-card-static` with 2px solid `--ink` borders and crisp 4px square drop shadows (`box-shadow: 4px 4px 0 0 var(--ink)`).
   - Tag Chips: `.tag-chip` for metadata flags and categorical tags.
   - Form Inputs: `.brutal-input` with high contrast borders and focus rings in `--hyperpop`.

4. **No Decorative Icons Rule**:
   - **STRICT DIRECTIVE**: Do NOT add icons purely for visual decoration. Icons must only be included when functionally necessary for clarity or essential user interaction feedback (e.g., directional back navigation, modal close triggers, copy actions).
   - Never clutter badges, button text labels, status titles, metadata chips, or statistical headers with decorative icons.
