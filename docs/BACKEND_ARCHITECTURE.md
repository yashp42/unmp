# Unmapped — Backend Architecture Specification & Blueprint

## Executive Overview
**Unmapped** is a **human-curated knowledge platform with optional AI-assisted editorial tooling**, designed to archive, map, and explore deep relationships across artists, albums, tracks, micro-genres, aesthetic movements, producers, record labels, samples, lore, and cultural influences.

This document defines the production backend architectural specification, repository patterns, database schemas, API matrices, knowledge graph models, background processing workflows, Admin CMS structure, and system resiliency standards.

---

## 1. Overall System Architecture

Unmapped follows a **decoupled, event-driven service architecture**. Core business domain services are separated from persistence implementations via repository interfaces.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                CLIENT / UI LAYER (React + Vite)                         │
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                            │ HTTP / REST / Server-Sent Events
                                            ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                              REVERSE PROXY & GATEWAY LAYER                              │
│                      (Port 3000 Ingress / Express Rate Limiter)                         │
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                            │
       ┌────────────────────────────────────┼────────────────────────────────────┐
       ▼                                    ▼                                    ▼
┌─────────────────────────┐  ┌─────────────────────────────┐  ┌───────────────────────────┐
│   ADMIN CMS / CONTROLLER│  │     CATALOG & GRAPH SERVICE │  │  DECOUPLED SEARCH SERVICE │
│ (Dashboard, Mod, Import)│  │ (Graph Traversal, Lineage)  │  │ (Lexical, Semantic, Graph)│
└────────────┬────────────┘  └──────────────┬──────────────┘  └─────────────┬─────────────┘
             │                              │                               │
             ▼                              ▼                               ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                              BUSINESS LOGIC & EVENT BUS                                │
│       (Domain Events: TrackUpdated, LorePublished, FlagCreated, EdgeVerified)          │
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                            │
       ┌────────────────────────────────────┼────────────────────────────────────┐
       ▼                                    ▼                                    ▼
┌─────────────────────────┐  ┌─────────────────────────────┐  ┌───────────────────────────┐
│   REPOSITORY INTERFACE  │  │    NOTIFICATION SERVICE     │  │  OPTIONAL EDITORIAL AI    │
│ (ICatalogRepository)    │  │ (In-App & Push Deliveries)  │  │ (Gemini 2.5 Assistance)   │
└────────────┬────────────┘  └─────────────────────────────┘  └───────────────────────────┘
             │
   ┌─────────┴─────────┐
   ▼                   ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────────────────────────────────────────────┐
│  FIRESTORE   │ │ LOCAL MEMORY │ │ OBJECT STORAGE (Firebase Storage / Cloudflare R2 / S3)│
│ (Cloud DB)   │ │  (Read Cache)│ │ (Artwork, Scans, Screenshots, Avatars, Audio)        │
└──────────────┘ └──────────────┘ └──────────────────────────────────────────────────────┘
```

---

## 2. Server Folder & Module Structure

```
/server
├── db.ts                          # Memory database fallback & cache layer
├── firestoreService.ts            # Firestore SDK initialization & safety wrappers
├── index.ts                       # Server bootstrap and lifecycle management
├── middleware/
│   ├── authMiddleware.ts          # Session token verification, role-based guard (RBAC)
│   └── rateLimiter.ts             # Slotted IP & route-level token bucket rate limiter
├── repositories/                  # Clean Abstraction Tier (Repository Pattern)
│   ├── ICatalogRepository.ts      # Core catalog CRUD interface
│   ├── IGraphRepository.ts        # Knowledge graph storage interface
│   ├── FirestoreCatalogRepository.ts # Firestore implementation
│   └── MemoryCatalogRepository.ts   # In-memory implementation for testing/dev
├── editorial/                     # Editorial AI Assistant & Workflow Engine
│   ├── types.ts                   # Editorial suggestion contracts & payloads
│   ├── repository/
│   │   └── suggestionRepository.ts# Suggestion persistence
│   ├── services/
│   │   └── editorialAiAssistant.ts# Optional Gemini structured output generator
│   └── workflow/
│       └── editorialWorkflowService.ts # 5-stage state transitions
├── graph/                         # Knowledge Graph & Explicit Edge Engine
│   ├── graphSchema.ts             # Graph nodes, rich edge properties, citations
│   ├── graphRepository.ts         # Edge & node persistence methods
│   ├── relationshipService.ts     # Edge creation, updating, and verification
│   ├── citationService.ts         # Bibliographic reference & screenshot verification
│   ├── graphTraversal.ts          # BFS shortest path & precomputed subgraphs
│   ├── graphSearch.ts             # Graph filters & network statistics
│   └── adminGraphController.ts    # Admin REST API endpoints for graph management
├── search/                        # Decoupled Search Architecture
│   ├── searchService.ts           # Search coordinator & ranker
│   ├── lexicalSearch.ts           # Tokenized text match
│   ├── semanticSearch.ts          # Vector cluster matching
│   └── graphSearch.ts             # Topological proximity search
├── events/                        # Event Bus & Domain Event Handlers
│   ├── eventBus.ts                # In-process event emitter / queue
│   └── listeners/                 # Event handlers (Notifications, Audit, Cache Invalidation)
├── storage/                       # Object Storage Interface
│   └── objectStorageService.ts    # Upload & CDN URL generation for artwork/scans
├── moderation/                    # Content Moderation & Audit Engine
│   ├── moderationTypes.ts         # Reports, audit entry, and soft-delete contracts
│   └── moderationService.ts       # Flagging, soft deletion, audit logs, restoration
├── notifications/                 # In-App & Push Notification System
│   ├── notificationTypes.ts       # Event payloads & notification contracts
│   └── notificationService.ts     # User notification delivery & badge counters
└── routes/                        # REST Controllers & Route Handlers
    ├── admin.ts                   # CMS & core admin operations
    ├── ai.ts                      # Optional Gemini AI chat & discovery routes
    ├── editorial.ts               # Editorial suggestion API endpoints
    ├── explore.ts                 # Catalog discovery, filter, & detail endpoints
    ├── health.ts                  # Infrastructure health & readiness check
    ├── ingestion.ts               # Data import pipeline API
    ├── intelligence.ts            # Recommendation & vector reasoning
    ├── moderation.ts              # Public flag submission & mod routes
    ├── notifications.ts           # User notification API
    └── user.ts                    # User profiles, saved lore, collections
```

---

## 3. Clean Repository Interface Architecture

To ensure decoupling between business domain services and the underlying database implementation, services interact strictly with repository interfaces rather than raw SDK calls or global memory arrays.

```
                  ┌────────────────────────┐
                  │    CatalogService      │
                  └───────────┬────────────┘
                              │
                              ▼
                  ┌────────────────────────┐
                  │   ICatalogRepository   │
                  └───────────┬────────────┘
                              │
               ┌──────────────┴──────────────┐
               ▼                             ▼
   ┌───────────────────────┐     ┌───────────────────────┐
   │ FirestoreRepository   │     │   MemoryRepository    │
   │ (Production Cloud DB) │     │ (Dev / Local Unit Test)│
   └───────────────────────┘     └───────────────────────┘
```

### Contract Definition Example
```typescript
export interface ICatalogRepository {
  findArtistById(id: string): Promise<Artist | null>;
  saveArtist(artist: Artist): Promise<Artist>;
  findAlbumsByArtist(artistId: string): Promise<Album[]>;
  softDeleteEntity(entityType: string, entityId: string, actorId: string): Promise<boolean>;
}
```

---

## 4. Object Storage Architecture

The system uses dedicated object storage (Firebase Storage, Cloudflare R2, or Amazon S3) for binary assets rather than embedding raw base64 or ephemeral URLs.

### Asset Classifications & Buckets
- **Artist Images**: `gs://unmapped-assets/artists/{artist_id}/hero.jpg`
- **Album Artwork**: `gs://unmapped-assets/albums/{album_id}/cover_300x300.jpg`
- **Contributor & User Avatars**: `gs://unmapped-assets/avatars/{user_id}/avatar.png`
- **Gallery Images & Micro-Genre Artifacts**: `gs://unmapped-assets/gallery/{entity_id}/{hash}.png`
- **Citation Screenshots & Document Scans**: `gs://unmapped-assets/citations/{citation_id}/scan.jpg`
- **Audio Previews**: `gs://unmapped-assets/previews/{track_id}.mp3`

---

## 5. Rich Knowledge Graph Model

Knowledge graph edges are modeled with complete contextual properties, verification status, evidence links, weight ratings, and audit controls.

### Rich Edge Contract
```typescript
export type EdgeStatus = 'draft' | 'pending' | 'verified' | 'disputed';
export type EdgeVisibility = 'public' | 'curator_only' | 'archived';

export interface GraphEdge {
  id: string;
  source: string;              // Entity ID (e.g. "mf-doom")
  sourceType: GraphNodeType;
  target: string;              // Entity ID (e.g. "madlib")
  targetType: GraphNodeType;
  relation: RelationType;      // e.g. "collaborated_with", "samples", "influenced"
  weight: number;              // 0.0 to 1.0 strength or confidence score
  evidence: {
    description: string;
    timestampInTrack?: string; // e.g. "01:42"
    citationId?: string;
    mediaUrl?: string;         // Screenshot scan or audio sample link
  }[];
  createdBy: string;           // User ID or Curator ID
  verifiedBy?: string;         // Senior Curator User ID
  verifiedAt?: string;
  status: EdgeStatus;          // 'draft' | 'pending' | 'verified' | 'disputed'
  visibility: EdgeVisibility;  // 'public' | 'curator_only' | 'archived'
  version: number;             // Optimistic concurrency locking
  createdAt: string;
  updatedAt: string;
}
```

---

## 6. Entity Versioning & Rollback Strategy

Every canonical entity (`Artist`, `Album`, `Track`, `Lore`, `Theory`, `GraphEdge`) supports optimistic concurrency control and complete version history to allow seamless rollbacks.

### Unified Entity Envelope
```typescript
export interface VersionedEntity {
  id: string;
  version: number;             // Auto-incremented on every update (e.g. 1, 2, 3...)
  createdAt: string;
  updatedAt: string;
  editedBy: string;            // User ID of last modifier
  previousVersionId?: string;  // Pointer to previous snapshot document
  isDeleted?: boolean;         // Soft delete status flag
}
```

---

## 7. Decoupled Search Engine Architecture

Search logic is decoupled into a dedicated `SearchService` pipeline that executes lexical, semantic, and topological queries before passing candidates through a ranking stage.

```
                        User Query
                            │
                            ▼
                    ┌───────────────┐
                    │ SearchService │
                    └───────┬───────┘
                            │
        ┌───────────────────┼───────────────────┐
        ▼                   ▼                   ▼
┌───────────────┐   ┌───────────────┐   ┌───────────────┐
│ LexicalSearch │   │SemanticSearch │   │  GraphSearch  │
│ (Substrings,  │   │(Vector Clust, │   │(Path Proximity│
│  Exact Match) │   │ Mood Tagging) │   │ Subgraphs)    │
└───────┬───────┘   └───────┬───────┘   └───────┬───────┘
        │                   │                   │
        └───────────────────┼───────────────────┘
                            │
                            ▼
                    ┌───────────────┐
                    │ Ranking Engine│
                    │(Relevance,    │
                    │ Popularity,   │
                    │ Verification) │
                    └───────┬───────┘
                            │
                            ▼
                     Sorted Results
```

---

## 8. 5-Stage Editorial Workflow

The Editorial Engine enforces a robust 5-stage lifecycle for all curated content and AI suggestions:

```
┌─────────┐      ┌────────────────┐      ┌──────────┐      ┌───────────┐      ┌──────────┐
│  DRAFT  │ ───► │ PENDING REVIEW │ ───► │ APPROVED │ ───► │ PUBLISHED │ ───► │ ARCHIVED │
└─────────┘      └────────────────┘      └──────────┘      └───────────┘      └──────────┘
```

1. **Draft**: Content created by an author or AI draft assistant, visible only to author.
2. **Pending Review**: Submitted for curator evaluation in the Admin CMS queue.
3. **Approved**: Verified by a curator for factual accuracy and citation validity.
4. **Published**: Applied to the canonical database and exposed to public users.
5. **Archived**: Deprecated or replaced by updated research, retained for historical lineage.

---

## 9. Event-Driven Notification System

To prevent domain services from tightly coupling to notification delivery logic, system events are emitted to an in-memory or pub/sub Event Bus.

```
Domain Event (e.g., TrackUpdated, TheoryCited, SubmissionApproved)
   │
   ▼
┌──────────────┐
│  Event Bus   │
└──────┬───────┘
       │
       ▼
┌──────────────────────────────┐
│  Notification Event Listener │
└──────┬───────────────────────┘
       │
       ├───────────────────────────────┐
       ▼                               ▼
┌─────────────────────────────┐ ┌─────────────────────────────┐
│ In-App Notification Service │ │ Push / Email Service        │
└─────────────────────────────┘ └─────────────────────────────┘
```

---

## 10. Firestore Cost Optimization & Graph Performance Strategy

To prevent excessive document reads when traversing knowledge graph networks:

1. **Precomputed Relationship Summaries**: Top 10 connected artists and sample links are precalculated and stored directly on the `Artist` or `Track` document.
2. **Traversal Caching**: Subgraphs (1 to 2 hops) for popular nodes (e.g., Madlib, MF DOOM, Burial) are cached in memory with a 15-minute TTL.
3. **Firestore Field Projections**: Search lists query only minimal field projections (`id`, `name`, `artworkUrl`, `status`) rather than full document payloads.

---

## 11. Admin CMS Specification

The **Admin CMS** serves as the central command dashboard for human curators and platform administrators:

- **Dashboard**: High-level catalog metrics, daily growth, pending review queues, system health indicators.
- **Import Music**: Bulk CSV/JSON import interface with preview, validation, and AI duplicate detection.
- **Review AI Suggestions**: Side-by-side comparison of AI-generated content against canonical records.
- **Approve Lore**: Markdown editor with citation verification toggles and publication scheduling.
- **Manage Graph**: Visual network editor for manually wiring node edges, setting weights, and adding evidence timestamps.
- **Manage Citations**: Database of scanned literature, interviews, and verified web citations.
- **Moderation Queue**: Real-time list of user reports with soft-delete, restore, and user warning tools.
- **Analytics & User Reports**: Top searched terms, missing graph nodes, and community flag trends.

---

## 12. Firestore Collections and Indexing Strategy

### Primary Collections

| Collection Name | Document ID Pattern | Description |
|---|---|---|
| `artists` | `art-{timestamp}-{hash}` | Primary artist profiles, scenes, and universe taglines. |
| `albums` | `alb-{timestamp}-{hash}` | Released albums, track lists, release dates, motifs. |
| `tracks` | `trk-{timestamp}-{hash}` | Individual tracks, BPM, acoustic metadata, audio previews. |
| `lore` | `lore-{timestamp}-{hash}` | Cultural context essays, historical lore, micro-genre origins. |
| `theories` | `thy-{timestamp}-{hash}` | User and curator musicological hypotheses and connections. |
| `graph_nodes` | `{entity_type}-{entity_id}` | Unified registry of all graph entities. |
| `graph_edges` | `edge-{timestamp}-{hash}` | Rich typed relationship edges with citations and weights. |
| `editorial_suggestions` | `sug-{type}-{timestamp}` | Editorial items progressing through 5-stage workflow. |
| `content_reports` | `report-{timestamp}-{hash}`| User-submitted flags for moderation. |
| `audit_logs` | `audit-{timestamp}-{hash}` | System and moderator action audit trail. |
| `notifications` | `notif-{timestamp}-{hash}` | User notifications with read statuses. |
| `users` | `{user_uid}` | Authenticated user profiles, roles (`listener`, `curator`, `admin`). |

---

## 13. API Structure & Endpoint Matrix

### Core Catalog (`/api/explore`)
- `GET /api/explore` — Global search and catalog filtering.
- `GET /api/explore/artist/:id` — Artist profile, discography, lore, and precomputed graph summary.
- `GET /api/explore/album/:id` — Album metadata, tracklist, and motifs.
- `GET /api/explore/track/:id` — Track acoustic profile and sample lineage.

### Knowledge Graph (`/api/admin/graph` & `/api/graph`)
- `GET /api/admin/graph/stats` — Node, edge, and verification statistics.
- `GET /api/admin/graph/nodes` — List and search graph nodes.
- `POST /api/admin/graph/nodes` — Register or update graph node.
- `GET /api/admin/graph/edges` — Query explicit relationship edges.
- `POST /api/admin/graph/edges` — Create rich explicit relationship edge.
- `PUT /api/admin/graph/edges/:id` — Update edge with version increment.
- `POST /api/admin/graph/edges/:id/verify` — Mark edge as human verified.
- `GET /api/admin/graph/traverse/:nodeId` — Multi-hop subgraph extraction.

### Editorial AI Engine (`/api/admin/editorial`)
- `POST /api/admin/editorial/generate` — Generate optional pending AI suggestions.
- `GET /api/admin/editorial/suggestions` — Query workflow items by stage.
- `POST /api/admin/editorial/suggestions/:id/approve` — Transition suggestion to approved.
- `POST /api/admin/editorial/suggestions/:id/apply` — Publish suggestion to canonical data.

### Moderation & Auditing (`/api/reports` & `/api/admin/moderation`)
- `POST /api/reports` — Submit user content report.
- `GET /api/admin/moderation/reports` — List pending moderation reports.
- `POST /api/admin/moderation/reports/:id/resolve` — Resolve or dismiss report.
- `POST /api/admin/moderation/entities/soft-delete` — Soft delete content.
- `POST /api/admin/moderation/entities/restore` — Restore soft-deleted content.
- `GET /api/admin/moderation/audit-logs` — Fetch administrative audit log.

### Notifications (`/api/notifications`)
- `GET /api/notifications` — Fetch user notifications.
- `GET /api/notifications/unread-count` — Fetch unread count badge.
- `POST /api/notifications/:id/read` — Mark notification read.

---

## 14. Identified Duplications & Architectural Improvements Summary

1. **Decoupled Persistence**: Introduced `ICatalogRepository` and `IGraphRepository` abstractions to eliminate direct service dependencies on storage drivers.
2. **Object Storage Integration**: Replaced raw string URLs with formal Object Storage bucket mappings for media assets and citations.
3. **Rich Edge Properties**: Expanded graph edges with `weight`, `evidence`, `status`, `visibility`, `createdBy`, `verifiedBy`, and optimistic `version` attributes.
4. **Decoupled Search Engine**: Separated search into `SearchService` managing lexical, semantic, and graph retrieval with independent ranking.
5. **5-Stage Editorial Lifecycle**: Expanded binary approval into a robust `Draft -> Pending Review -> Approved -> Published -> Archived` state transition pipeline.
6. **Optimistic Versioning**: Added `version`, `editedBy`, and `previousVersionId` tracking to all canonical domain models for instant rollback capability.
7. **Event-Driven Architecture**: Decoupled domain actions from notifications via an internal Event Bus.
8. **Admin CMS Blueprint**: Documented comprehensive management interface specifications for human curators.
9. **Firestore Cost Control**: Integrated precomputed relationship summaries and memory caching to prevent recursive read costs.
