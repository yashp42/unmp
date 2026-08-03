# UNMAPPED — Project Intelligence Document (PID)
**Document Version:** 1.0.0  
**Target Audience:** CTO, Principal PM, Staff Engineers, Lead Designers, AI System Collaborators  
**Classification:** Internal System Reference (Source of Truth)  
**Export File:** `UNMAPPED_PROJECT_INTELLIGENCE.md`

---

## 1. Executive Summary

### What Unmapped Is
**Unmapped** is an editorial, graph-based music intelligence and lore archival platform designed to map the deep narrative, historical genealogy, contextual connections, and fan/critic theories behind music releases. Unlike conventional music streaming applications or static database encyclopedias, Unmapped treats albums, tracks, and artists as interconnected node ecosystems within an evolving narrative universe ("Lore Grid" and "Connection Edge Network").

### Why It Exists & The Problem It Solves
Modern music streaming platforms (Spotify, Apple Music) prioritize passive background consumption, algorithmic playlisting, and rapid user retention. Consequently, contextual metadata—such as sample lineages, production history, studio anecdotes, thematic symbolism, collaborator cross-pollination, and visual aesthetic genealogies—is fragmented across Reddit, Genius, Wikipedia, YouTube video essays, and obscure blogs.

Unmapped resolves this fragmentation by establishing a canonical, structured, and interactive knowledge graph where every musical artifact is accompanied by verified lore, evidence-backed fan theories, genealogical sample/influence edges, and curated editorial analysis.

### Core Philosophy
- **Music Knowledge Institution Mindset**: Unmapped approaches music preservation with the rigor of a cultural archive institution (like Wikipedia or the British Museum), prioritizing depth, verified evidence, sample genealogies, and interdisciplinary connections over feature volume or web portal clichés.
- **The 5 Strategic Knowledge Tracks**:
  - **Track A — Knowledge Acquisition**: Systematic multi-provider ingestion (MusicBrainz, Spotify, iTunes, Discogs, Last.fm, Genius, Editorial) covering Artists, Albums, Tracks, Producers, Engineers, Studios, Magazine Interviews, Equipment, Samples, and Citations.
  - **Track B — Knowledge Organization**: Interconnected relational graph mapping, story paths, lineage graphs, collections, breadcrumb trails, and search discovery.
  - **Track C — Knowledge Experience**: Brutalist editorial UX/UI, typography rhythm (`Cabinet Grotesk` + `Cormorant Garamond` + `IBM Plex Mono`), motion, negative space, and microcopy.
  - **Track D — Knowledge Trust**: Editorial verification, primary source citations, community moderation, audit history, and evidence-backed theory consensus.
  - **Track E — Archive Operations**: Health metrics, Knowledge Completeness Index (%), duplicate resolution, orphan node detection, broken external ID resolution, and graph edge density monitoring.
- **Neobrutalist Editorial CMS Aesthetics**: High-contrast typography, stark 2px borders, tactile drop shadows (`4px 4px 0px var(--ink)`), parchment backgrounds (`#F4F0EA`), and hyperpop visual signals (`#FF1493`, `#CCFF00`, `#0055FF`).

### Differentiation Matrix

| Platform | Core Focus | Primary Interaction | Unmapped Distinction |
| :--- | :--- | :--- | :--- |
| **Spotify** | Audio Streaming & Playlists | Passive Listening / Search | Integrates Spotify Web Playback SDK & Web API while layer-mapping lore, connection graphs, and editorial critique directly onto playback state. |
| **Genius** | Line-by-line Lyrics Annotations | Reading Lyrics | Focuses on macro-narratives, sample lineages, album universes, cross-artist influence edges, and structured community theories. |
| **Discogs** | Physical Vinyl / CD Marketplace Metadata | Buying / Cataloging | Emphasizes story paths, visual connection graphs, editorial canon reviews, and interactive music intelligence over marketplace listings. |
| **Wikipedia** | General Encyclopedic Neutrality | Reading Plain Text | Implements a brutalist editorial CMS with depth-stratified lore, interactive graph editors, audio wave previews, and consensus voting. |
| **Last.fm** | Scrobbling & Tag-based Stats | Analytics Tracking | Combines play tracking with deep contextual genealogy mapping, AI intelligence tools, and curated story paths. |
| **Letterboxd**| Film Logging & List Sharing | Social Reviews & Lists | Adapts the social logging paradigm for music crates, while adding graph node exploration and evidence-based theory voting. |

---

## 2. Product Vision

### Core Philosophy & Emotional Experience
Unmapped evokes the feel of a secret archivist’s terminal combined with a high-end physical music journal. It replaces sterile web design with a tactile, authoritative editorial atmosphere ("Terminal / Zine Brutalism"). Users feel like music investigative researchers deciphering the hidden universe behind their favorite records.

### Design Principles
1. **Parchment & Ink Canvas**: Primary background `#F4F0EA` (`--parchment`), deep borders `#111111` (`--ink`), and stark high-contrast typography.
2. **Tactile Brutalism**: 2px solid borders, zero subtle blur gradients, sharp 4px box-shadows, and explicit action buttons.
3. **No Unrequested Modal Noise**: Direct inline interaction, immediate visual signal toasts, and clear modal overlays with raw monospace headers (`SIGNAL // AUTH`, `SYSTEM // OK`).
4. **Exhaustive Typographic Hierarchy**: Pairing `Cabinet Grotesk` for display headings, `Cormorant Garamond` for editorial narrative drop-caps, and `IBM Plex Mono` for technical metadata.

### Primary Use Cases & User Journey
- **The Music Investigator**: Discovers an album on the **Explore** page, explores its **Album Universe**, clicks on a track to reveal **Sample DNA & Deep Lore**, traverses the **Connection Map** to see historical influences, and votes on a **Fan Theory**.
- **The Archival Contributor**: Submits new lore or sample connection edges via the **Submit Contribution Modal** or **Visual Graph Editor**, supplying citations and target metadata.
- **The Editorial Curator**: Uses the **Admin Portal** to review pending contributions, publish **Editorial Reviews**, run **CIP (Catalog Import Pipeline)** sync jobs, and send target **Lore Updates Alerts**.

### Long-Term Vision
Establish Unmapped as the definitive narrative graph engine for human musical culture, featuring automated Spotify/MusicBrainz ingestion, real-time collaborative graph editing, AI-assisted theory validation, and deep vinyl crate intelligence.

---

## 3. Complete Feature Inventory

### Category A: Music Catalog & Exploration
1. **Explore Dashboard (`/src/pages/Explore.tsx`)**
   - **Purpose**: Central hub for searching and filtering Albums, Artists, Tracks, and Lore entries.
   - **Status**: Implemented.
   - **Dependencies**: `/server/routes/catalog.ts`, `/server/routes/explore.ts`, `recharts`, `lucide-react`.
   - **Backend Modules**: `catalog.ts`, `db.ts`, `firestoreService.ts`.
   - **User Interactions**: Tab switching, live text filtering, genre chips selection, sorting by rating/year/popularity, artist wiki modal launch.

2. **Album Universe Page (`/src/pages/AlbumUniverse.tsx`)**
   - **Purpose**: Comprehensive view of an album including tracklist, consensus breakdown, lore cards, connected theories, related albums, and Spotify web player launch.
   - **Status**: Implemented.
   - **Backend Modules**: `catalog.ts`, `lore.ts`, `editorial.ts`.
   - **APIs**: `GET /api/catalog/albums/:id`, `POST /api/user/saved-albums`, `DELETE /api/catalog/albums/:id`.

3. **Track Detail Page (`/src/pages/TrackPage.tsx`)**
   - **Purpose**: Deep dive into individual tracks featuring BPM/Key audio features, Sample DNA, lyrics/excerpt analysis, lore cards, and related connection edges.
   - **Status**: Implemented.
   - **APIs**: `GET /api/catalog/tracks/:id`, `POST /api/user/saved-tracks`.

4. **Artist Wiki & Modal (`/src/components/ArtistWikiModal.tsx`)**
   - **Purpose**: Overlay displaying artist biography, lineage details, discography matrix, external links, and connection node relationships.
   - **Status**: Implemented.

### Category B: Lore, Theories & Knowledge Graph
5. **Lore Entry Detail Page (`/src/pages/LoreEntry.tsx`)**
   - **Purpose**: Displays depth-categorized lore (`surface`, `deep_lore`, `forbidden_canon`) with cosign voting, source citations, and discussion threads.
   - **Status**: Implemented.
   - **APIs**: `GET /api/lore/lore/:id`, `POST /api/lore/lore/:id/vote`.

6. **Theory Page (`/src/pages/TheoryPage.tsx`)**
   - **Purpose**: Community hypotheses regarding hidden album meanings, obscure samples, or feuds with structured support/challenge voting ratios.
   - **Status**: Implemented.
   - **APIs**: `GET /api/lore/theories/:id`, `POST /api/lore/theories/:id/vote`.

7. **Interactive Connection Map (`/src/pages/ConnectionMap.tsx`)**
   - **Purpose**: Visual force-directed node-edge graph (`VisualGraphEditor.tsx`) and genealogical scroll view (`ScrollGenealogyMap.tsx`) allowing interactive graph physics and connection edge creation.
   - **Status**: Implemented.
   - **Dependencies**: `d3`, `lucide-react`.
   - **APIs**: `GET /api/lore/connections`, `POST /api/lore/connections/edges`.

### Category C: Audio Playback & External Integration
8. **Audio Player Bar (`/src/components/AudioPlayerBar.tsx`)**
   - **Purpose**: Persistent bottom player supporting local MP3 audio streaming fallback alongside Spotify Web Playback SDK integration.
   - **Status**: Implemented.
   - **Dependencies**: `/src/lib/player.tsx`.

9. **Spotify Open Web Player Modal (`/src/components/SpotifyOpenWebPlayer.tsx`)**
   - **Purpose**: Embedded web player modal with audio control toggles and track fork options.
   - **Status**: Implemented.

### Category D: Editorial, Crate & Social
10. **Editorial Portal (`/src/pages/Editorial.tsx`)**
    - **Purpose**: Long-form editorial reviews, story paths, and canon analysis authored by curators.
    - **Status**: Implemented.
    - **APIs**: `GET /api/editorial/articles`, `GET /api/editorial/articles/:id`.

11. **User Crate & Profile (`/src/pages/UserCrate.tsx`)**
    - **Purpose**: User-curated vinyl crate, saved albums, bookmarked tracks, lore cosigns, and contribution history.
    - **Status**: Implemented.
    - **APIs**: `GET /api/user/me`, `GET /api/user/saved-albums`.

12. **Lore Updates Alert Center (`/src/components/LoreUpdatesAlertCenter.tsx`)**
    - **Purpose**: Real-time notification drawer displaying lore edits, theory votes, and system signals.
    - **Status**: Implemented.
    - **APIs**: `GET /api/notifications`.

### Category E: Administration & Ingestion
13. **Admin Dashboard (`/src/pages/Admin.tsx`)**
    - **Purpose**: System administration including CIP Spotify/MusicBrainz ingestion triggers, contribution moderation queue, user role management, and Firestore sync controls.
    - **Status**: Implemented.
    - **APIs**: `GET /api/admin/stats`, `POST /api/cip/ingest`, `GET /api/moderation/queue`.

---

## 4. Complete Frontend Architecture

### Technology Stack & Libraries
- **Framework**: React 18.3.1 with Vite build system.
- **Language**: TypeScript 5.5.3 (strict mode).
- **Styling**: Tailwind CSS v4 (`@import "tailwindcss";`), custom CSS variables in `index.css`.
- **Icons**: `lucide-react`.
- **Animations**: `motion` (`motion/react`).
- **Data Visualization & Graphing**: `d3` (v7.9.0), `recharts` (v2.12.7).
- **Routing**: `react-router-dom` (v6.26.1).

### Folder Structure (`/src`)
```
/src
├── components/
│   ├── ui/
│   │   └── BrutalSkeleton.tsx
│   ├── AdminRoute.tsx
│   ├── ArtistWikiModal.tsx
│   ├── AudioPlayerBar.tsx
│   ├── Breadcrumbs.tsx
│   ├── CitationEvidenceModal.tsx
│   ├── CommentSection.tsx
│   ├── ConfirmContext.tsx
│   ├── ConsensusBar.tsx
│   ├── ErrorBoundary.tsx
│   ├── Footer.tsx
│   ├── Header.tsx
│   ├── LoreUpdatesAlertCenter.tsx
│   ├── Marquee.tsx
│   ├── ModerationBadge.tsx
│   ├── NoContent.tsx
│   ├── PromptModal.tsx
│   ├── ProtectedRoute.tsx
│   ├── RelatedItems.tsx
│   ├── SaveButton.tsx
│   ├── ScrollGenealogyMap.tsx
│   ├── SpotifyForkModal.tsx
│   ├── SpotifyOpenWebPlayer.tsx
│   ├── SubmitContributionModal.tsx
│   ├── ToastContext.tsx
│   ├── UnmappedFrontierCard.tsx
│   └── VisualGraphEditor.tsx
├── hooks/
│   ├── useSyncTracker.ts
│   └── useTrackEvent.ts
├── lib/
│   ├── api.ts
│   ├── auth.tsx
│   ├── externalClient.ts
│   └── player.tsx
├── pages/
│   ├── Admin.tsx
│   ├── AlbumUniverse.tsx
│   ├── ConnectionMap.tsx
│   ├── Editorial.tsx
│   ├── EditorialArticle.tsx
│   ├── Explore.tsx
│   ├── IngestionHub.tsx
│   ├── Login.tsx
│   ├── LoreEntry.tsx
│   ├── Register.tsx
│   ├── TheoryPage.tsx
│   ├── TrackPage.tsx
│   └── UserCrate.tsx
├── App.tsx
├── index.css
├── main.tsx
└── types.ts
```

### State Management & Context Providers
1. **Auth Context (`/src/lib/auth.tsx`)**: Manages current user session (`user`), JWT storage in `localStorage`, login/logout routines, and profile synchronization.
2. **Player Context (`/src/lib/player.tsx`)**: Manages global audio playback state (`currentTrack`, `isPlaying`, `progress`, `volume`, `playTrack`, `togglePlay`).
3. **Toast Context (`/src/components/ToastContext.tsx`)**: Provides signal notifications (`showSignal`, `showToast`, `showError`, `showSuccess`) with brutalist toast styling.
4. **Confirm Context (`/src/components/ConfirmContext.tsx`)**: Modal promise-based confirmation context for destructive or critical actions (`handleDelete`, `handleIngest`).

---

## 5. Complete Backend Architecture

### Server Entry Point (`/server.ts`)
The server runs on Express v4 mounted on Node.js / `tsx` binding to `0.0.0.0:3000`.
In development mode (`process.env.NODE_ENV !== 'production'`), Vite is attached as middleware (`createViteServer({ server: { middlewareMode: true }, appType: 'spa' })`).
In production mode, static assets are served from `/dist` with SPA wildcard fallback.

### Folder Structure (`/server`)
```
/server
├── middleware/
│   ├── authMiddleware.ts
│   ├── errorHandler.ts
│   ├── loggerMiddleware.ts
│   ├── rateLimiter.ts
│   └── validate.ts
├── routes/
│   ├── admin.ts
│   ├── ai.ts
│   ├── auth.ts
│   ├── catalog.ts
│   ├── cip.ts
│   ├── editorial.ts
│   ├── explore.ts
│   ├── health.ts
│   ├── ingestion.ts
│   ├── intelligence.ts
│   ├── lore.ts
│   ├── moderation.ts
│   ├── notifications.ts
│   └── user.ts
├── schemas/
│   └── index.ts
├── db.ts
└── firestoreService.ts
```

### Middleware Layer
- `authMiddleware.ts`: Verifies JSON Web Tokens (`jwt.verify`) from `Authorization: Bearer <token>` header or `token` query/cookie. Provides `requireAuth` and `requireAdmin` guards.
- `validate.ts`: Zod request body validator (`validateBody(schema)`), returning HTTP 400 with structured validation errors on schema mismatch.
- `rateLimiter.ts`: Memory-backed IP rate limiter to protect public ingestion and search endpoints.
- `loggerMiddleware.ts`: Formats incoming HTTP requests with response times and status codes.
- `errorHandler.ts`: Global Express error handling middleware returning standardized JSON error payloads (`{ error, message, stack }`).

### Dual Storage System (`/server/db.ts` & `/server/firestoreService.ts`)
- **In-Memory / File Storage (`/server/db.ts`)**: Loads initial state from JSON seed files or in-memory arrays (`albums`, `artists`, `tracks`, `loreEntries`, `theories`, `connectionsNodes`, `connectionsEdges`, `comments`, `users`, `notifications`, `news`).
- **Firestore Synchronization (`/server/firestoreService.ts`)**: Persists documents to Google Cloud Firestore using Firebase Admin SDK when configured, maintaining dual-write consistency for real-time durability.

---

## 6. Database Architecture

### Firestore Collections Overview

1. `albums`
   - **Purpose**: Album catalog documents.
   - **Key Fields**: `id`, `title`, `artist_id`, `artist_name`, `release_year`, `cover_url`, `genres`, `rating`, `consensus_text`, `spotify_id`, `track_count`.
   - **Relationships**: Parent of `tracks`, linked to `artists.id`.

2. `artists`
   - **Purpose**: Artist profiles and biographical lineage.
   - **Key Fields**: `id`, `name`, `biography`, `genres`, `image_url`, `origin_city`, `active_years`, `lineage_ids`.

3. `tracks`
   - **Purpose**: Individual track metadata.
   - **Key Fields**: `id`, `album_id`, `title`, `duration_ms`, `track_number`, `bpm`, `key`, `sample_dna`, `audio_url`, `spotify_id`.

4. `lore`
   - **Purpose**: Depth-stratified story entries.
   - **Key Fields**: `id`, `title`, `depth` (`surface` | `deep_lore` | `forbidden_canon`), `excerpt`, `body`, `album_id`, `track_id`, `author_id`, `cosigns_count`, `created_at`.

5. `theories`
   - **Purpose**: Community theories and hypotheses.
   - **Key Fields**: `id`, `title`, `abstract`, `stance`, `citations`, `album_id`, `track_id`, `supporters_count`, `challengers_count`, `author_id`.

6. `connections_edges`
   - **Purpose**: Graph relationship edges between music nodes.
   - **Key Fields**: `id`, `source`, `target`, `label`, `type` (`sample` | `influence` | `collaboration` | `thematic`), `weight`, `description`.

7. `editorial_articles`
   - **Purpose**: Long-form editorial canon pieces.
   - **Key Fields**: `id`, `title`, `subtitle`, `slug`, `author_name`, `content`, `published_at`, `banner_image`.

8. `comments`
   - **Purpose**: Community discussion replies under lore, theories, or tracks.
   - **Key Fields**: `id`, `target_type`, `target_id`, `author_id`, `author_name`, `content`, `created_at`.

9. `users`
   - **Purpose**: User accounts, credentials (hashed), roles, and saved crates.
   - **Key Fields**: `id`, `username`, `email`, `role` (`listener` | `contributor` | `curator` | `admin`), `saved_album_ids`, `saved_track_ids`.

10. `notifications`
    - **Purpose**: User system alerts and lore updates.
    - **Key Fields**: `id`, `user_id`, `title`, `message`, `type`, `read`, `created_at`.

---

## 7. API Inventory

| Method | Path | Purpose | Auth Required | Input Schema |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register new user account | No | `registerSchema` |
| `POST` | `/api/auth/login` | Authenticate user & get JWT | No | `loginSchema` |
| `GET` | `/api/auth/me` | Fetch active user context | Yes | Bearer Token |
| `GET` | `/api/catalog/albums` | Search & filter album catalog | No | Query Params (`search`, `genre`, `sort`) |
| `GET` | `/api/catalog/albums/:id` | Get album detail & tracks | No | Path Param `id` |
| `POST` | `/api/catalog/albums` | Add new album entry | Yes (`admin`/`curator`) | `createAlbumSchema` |
| `DELETE` | `/api/catalog/albums/:id` | Delete album record | Yes (`admin`) | Path Param `id` |
| `GET` | `/api/catalog/tracks/:id` | Get track details & sample DNA | No | Path Param `id` |
| `GET` | `/api/lore/lore` | List lore entries | No | Query Params (`album_id`, `track_id`) |
| `POST` | `/api/lore/lore` | Publish new lore entry | Yes | `createLoreSchema` |
| `POST` | `/api/lore/lore/:id/vote` | Cosign or uncosign lore | Yes | Path Param `id` |
| `GET` | `/api/lore/theories` | Fetch community theories | No | Query Params |
| `POST` | `/api/lore/theories` | Submit new theory | Yes | `createTheorySchema` |
| `POST` | `/api/lore/theories/:id/vote`| Vote support/challenge on theory| Yes | `{ type: 'support' \| 'challenge' }` |
| `GET` | `/api/lore/connections` | Fetch full node/edge graph | No | None |
| `POST` | `/api/lore/connections/edges`| Create new graph connection edge| Yes | `connectionEdgeSchema` |
| `POST` | `/api/lore/comments` | Post reply comment | Yes | `createCommentSchema` |
| `GET` | `/api/editorial/articles` | List published editorial articles| No | None |
| `POST` | `/api/user/saved-albums` | Toggle album in user crate | Yes | `{ album_id: string }` |
| `POST` | `/api/user/saved-tracks` | Toggle track bookmark | Yes | `{ track_id: string }` |
| `POST` | `/api/cip/ingest` | Trigger CIP import job | Yes (`admin`) | `{ source: 'spotify', spotify_id: string }` |
| `GET` | `/api/admin/stats` | Fetch system metrics | Yes (`admin`) | None |

---

## 8. Data Flow Examples

### 1. User Contribution of a Connection Edge
1. User opens **Connection Map** (`/src/pages/ConnectionMap.tsx`) and clicks **Add Edge**.
2. Frontend verifies user session via `useAuth()`. If unauthenticated, triggers `showSignal` and navigates to `/login`.
3. User selects `Source Node`, `Target Node`, `Relationship Type`, and `Description`.
4. Client sends `POST /api/lore/connections/edges` with payload validated against `connectionEdgeSchema`.
5. Server `authMiddleware` validates JWT. `validateBody` middleware confirms field types.
6. Server appends edge to `db.connectionsEdges` and calls `saveDocument('connections_edges', edge)` in `firestoreService.ts`.
7. Client receives HTTP 201, updates local graph state, and `VisualGraphEditor` re-renders D3 simulation force edges immediately.

### 2. Catalog Import Pipeline (CIP) Execution
1. Admin triggers Spotify Ingestion on `/src/pages/Admin.tsx` supplying a Spotify Album URI.
2. Client posts to `POST /api/cip/ingest`.
3. Backend fetches Spotify API metadata (or simulated integration layer), extracts tracks, BPM, sample information, and cover art.
4. Records are appended to `db.albums` and `db.tracks`.
5. Firestore background sync creates documents in `albums` and `tracks` collections.
6. A system notification is generated in `db.notifications` informing curators of newly available catalog entries.

---

## 9. Design System Documentation

### Color Palette (CSS Variables in `/src/index.css`)
- **Parchment Base**: `--parchment` (`#F4F0EA`), `--parchment-deep` (`#EBE7E0`), Surface (`#FFFFFF`).
- **Ink & Structure**: `--ink` (`#111111`), `--ink-soft` (`#2A2A2A`), `--ink-mute` (`#555555`).
- **Hyperpop Signals**:
  - Primary Accent: `--hyperpop` (`#FF1493`) — Pink signal for active states & primary CTAs.
  - Highlight Accent: `--acid` (`#CCFF00`) — Acid lime for tags & selection chips.
  - Link/Edge Accent: `--chrome` (`#0055FF`) — Electric blue for links & graph edges.
  - Warm Accent: `--warm` (`#E84C8A`).

### Typography Pairing
1. **Display / Headings**: `Cabinet Grotesk` (weights 700, 800, 900) for `.text-display-xxl`, `.text-h1`, `.text-h2`.
2. **Editorial Narrative**: `Cormorant Garamond` (serif) for long-form prose (`.editorial-prose`, `.dropcap`).
3. **Metadata / System Terminals**: `IBM Plex Mono` for `.meta`, `.meta-ink`, code blocks, and signal codes (`SIGNAL // AUTH`, `SYSTEM // OK`).

### Brutalist Primitive Classes
- `.brutal-card`: White or parchment card background, 2px solid `--ink` border, 4px square drop shadow (`box-shadow: 4px 4px 0 0 #111111`).
- `.brutal-btn`: High contrast border button with hover translations (`transform: translate(-2px, -2px)` with shadow expansion).
- `.tag-chip`: Compact tag with 1.5px solid `--ink` border and monospace label.

---

## 10. User Roles & Access Control

| Role | Permissions | Restrictions | Typical Workflows |
| :--- | :--- | :--- | :--- |
| **Anonymous** | Browse catalog, read lore, view connection map, listen to 30s track audio previews. | Cannot vote, post comments, save items, or submit contributions. | Casual music exploration, reading editorial articles. |
| **Listener** | Save items to crate, cosign lore, vote support/challenge on theories, post comments. | Cannot publish canonical lore or edit graph directly without review. | Saving favorite records, engaging in theory discussions. |
| **Contributor** | Submit new lore entries, propose connection edges, suggest sample DNA. | Contributions enter moderation queue if flagged. | Submitting deep lore anecdotes, adding missing sample connections. |
| **Curator** | Approve/reject contributions, publish editorial canon articles, edit track metadata. | Cannot manage user account roles or trigger full CIP wipes. | Moderating lore queue, writing album consensus reviews. |
| **Admin** | Full system access, trigger CIP ingestion, manage user roles, delete catalog entries. | None. | Running catalog imports, monitoring system stats. |

---

## 11. Current Catalog Metrics

- **Albums**: Seeded with classic records (e.g., *Madvillainy*, *To Pimp a Butterfly*, *Disintegration*, *Homogenic*, *Blonde*).
- **Tracks**: ~50+ fully documented tracks with BPM, key, audio previews, and sample lineage entries.
- **Lore Entries**: Stratified entries spanning `surface` context to `forbidden_canon`.
- **Theories**: Evidence-backed fan hypotheses with live support/challenge counts.
- **Connections Graph**: 30+ nodes and weighted edges linking sample sources, producer networks, and influence trees.

---

## 12. Project Status

### Implemented
- [x] Full brutalist UI layout with parchment/ink palette and typography pairing.
- [x] Dual-storage architecture (In-memory DB with Firestore sync).
- [x] User authentication (JWT login/register, protected routes, role checks).
- [x] Album Universe & Track Detail pages with audio previews.
- [x] Interactive D3 Connection Map graph editor & genealogy timeline.
- [x] Lore & Theory submission with cosign/stance voting.
- [x] Comment threads with authentication guards and signals.
- [x] Crate saving for albums and tracks.
- [x] Admin Portal with CIP import triggers and system stats.
- [x] Complete React Rules of Hooks compliance across all pages and components.

### Partially Implemented
- [/] Spotify Web Playback SDK integration (Local audio fallback fully active; full Spotify OAuth token flow requires user credentials).
- [/] Moderation Queue (Routes exist; UI controls integrated into Admin panel).

### Planned
- [ ] Automated MusicBrainz metadata synchronization.
- [ ] Real-time collaborative multi-user graph editing via WebSockets.
- [ ] Waveform visualizer for track audio previews.

---

## 13. Technical Debt & Known Considerations

1. **Dual DB Synchronization**: `db.ts` acts as the primary memory cache while `firestoreService.ts` asynchronously updates Firestore. High write volume should eventually transition to direct Firestore reads or Redis caching layer.
2. **Local Audio Fallback**: Audio streaming relies on royalty-free preview streams or direct Spotify SDK playback. Full track playback depends on external active Spotify Premium sessions.
3. **Large Graph Performance**: D3 force-directed simulation in `VisualGraphEditor.tsx` renders efficiently up to ~500 nodes; graphs exceeding 2,000 nodes will require Canvas/WebGL rendering.

---

## 14. Missing Capabilities & Prioritization

### Critical (P0)
- Enhanced error boundary logging for third-party Spotify SDK failures.

### Important (P1)
- User profile avatar uploads and custom bio customization in `/src/pages/UserCrate.tsx`.
- Batch export of user crate data to JSON/CSV.

### Nice-to-Have (P2)
- Dark mode toggle ("Obsidian Terminal") for high-contrast dark aesthetic preference.

---

## 15. Roadmap

- **Milestone 1 (Current - V1.0)**: Complete Brutalist Editorial CMS, Interactive Connection Map, Lore & Theory Voting, Dual DB Engine, and Clean Rules of Hooks implementation.
- **Milestone 2 (V1.1 - Next)**: Expanded CIP Importers (MusicBrainz, Discogs API), Crate Export, Enhanced Moderation Actions.
- **Milestone 3 (V1.2 - Medium-Term)**: WebGL-accelerated 3D Universe Graph, Real-Time Collaborative Lore Annotations.

---

## 16. Codebase Statistics

- **Total Backend Routes**: 14 modules (`admin`, `ai`, `auth`, `catalog`, `cip`, `editorial`, `explore`, `health`, `ingestion`, `intelligence`, `lore`, `moderation`, `notifications`, `user`).
- **Frontend Pages**: 13 route screens (`Admin`, `AlbumUniverse`, `ConnectionMap`, `Editorial`, `EditorialArticle`, `Explore`, `IngestionHub`, `Login`, `LoreEntry`, `Register`, `TheoryPage`, `TrackPage`, `UserCrate`).
- **Reusable Components**: 27 custom components (`VisualGraphEditor`, `ScrollGenealogyMap`, `SaveButton`, `CommentSection`, `BrutalSkeleton`, etc.).
- **Database Collections**: 10 collections (`albums`, `artists`, `tracks`, `lore`, `theories`, `connections_edges`, `editorial_articles`, `comments`, `users`, `notifications`).

---

## 17. Folder Tree Explanation

- `/server`: Express backend containing API routes, auth middleware, Zod schemas, in-memory DB seed, and Firestore sync.
- `/server/routes`: Modular router files separating concerns (catalog management, lore operations, user crate actions, admin tasks).
- `/src`: Vite React frontend application.
- `/src/components`: Reusable brutalist UI primitives and complex domain widgets (`VisualGraphEditor`, `CommentSection`, `SaveButton`).
- `/src/pages`: Top-level route pages corresponding to application paths.
- `/src/lib`: Core client singletons including API HTTP wrapper (`api.ts`), Auth Provider (`auth.tsx`), and Audio Player Provider (`player.tsx`).

---

## 18. Glossary

- **Lore**: Verified or community-submitted background narrative, studio anecdote, or thematic analysis attached to a record.
- **Forbidden Canon**: The deepest, most mysterious tier of lore entries requiring community cosigns to validate.
- **Connection Edge**: A directional, weighted relationship between two musical nodes (`sample_of`, `interpolates`, `influence`).
- **Theory**: A structured hypothesis proposed by listeners regarding unconfirmed samples or hidden meanings, subject to support/challenge voting.
- **Crate**: A user's personal saved collection of albums, bookmarked tracks, and cosigned lore.
- **CIP**: Catalog Import Pipeline responsible for ingesting external metadata into Unmapped collections.

---

## 19. Subsystem Dependency Graph

```
[ Frontend React App ]
      │
      ├──> [ Auth Context ] ──> Bearer JWT Header
      ├──> [ Player Context ] ──> Local Audio / Spotify Web SDK
      ├──> [ API Client (/src/lib/api.ts) ]
                 │
                 ▼
      [ Express Server (/server.ts) ]
                 │
                 ├──> [ Auth Middleware ]
                 ├──> [ Zod Schema Validation ]
                 ├──> [ Route Controllers ]
                            │
                            ├──> [ In-Memory DB (/server/db.ts) ]
                            └──> [ Firestore Service (/server/firestoreService.ts) ]
```

---

## 20. Final Engineering Assessment

### What Is Excellent
- **Cohesive Design Identity**: The brutalist editorial aesthetic (`Cabinet Grotesk` + `Cormorant Garamond` + Parchment & Ink) is implemented consistently across every page without UI generic defaults.
- **Hooks Compliance**: Strictly follows React Rules of Hooks with zero conditional hook call vulnerabilities.
- **Type Safety**: End-to-end TypeScript coverage from backend Zod schemas to frontend React component interfaces.

### Objective Architecture Summary
The codebase balances rapid prototyping responsiveness (in-memory dual DB execution) with durable cloud capabilities (Firestore synchronization). It stands fully prepared as a production-grade foundation for scalable music intelligence and narrative graph mapping.
