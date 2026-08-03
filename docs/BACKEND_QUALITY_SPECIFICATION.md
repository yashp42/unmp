# Unmapped — Backend Quality Specification & Test Plan

## Executive Overview
This document defines the comprehensive Quality Assurance Specification, testing strategy, verification benchmarks, and monitoring framework for the **Unmapped** backend. 

To ensure Unmapped maintains high data integrity, sub-second graph traversal performance, resilient offline/emulator testing, and robust role-based security, every backend module must satisfy the test requirements detailed in this specification prior to production release.

---

## 1. Testing Strategy Overview

The backend testing strategy follows a 4-tier testing pyramid:

```
                  ┌───────────────────────┐
                  │   E2E Pipeline Tests  │  (Full System, Import, AI Mock)
                  └───────────┬───────────┘
                              │
                  ┌───────────┴───────────┐
                  │ API Contract & Security│  (HTTP Contracts, RBAC, Rate Limit)
                  └───────────┬───────────┘
                              │
                  ┌───────────┴───────────┐
                  │  Integration & Graph  │  (Repository, Traversal, Emulator)
                  └───────────┬───────────┘
                              │
                  ┌───────────┴───────────┐
                  │      Unit Tests       │  (Services, Reducers, Pure Logic)
                  └───────────────────────┘
```

---

## 2. Unit Testing Strategy

Unit tests focus on isolated domain logic, calculations, string sanitizations, and state transitions without external database or network dependencies.

### Target Test Framework
- **Runner**: Vitest / Jest (TypeScript runner)
- **Execution Target**: In-memory, execution time under 100ms per file.

### Required Unit Test Suites
1. **Graph Traversal Logic**:
   - Verify Breadth-First Search (BFS) shortest path calculation between arbitrary nodes.
   - Test depth-limited multi-hop subgraph extraction (1-hop, 2-hop, 3-hop cutoff).
   - Test handling of cyclic edges (e.g. A samples B, B samples C, C samples A).
2. **Recommendation & Ranking Scoring**:
   - Validate weighted recommendation calculation formula:
     $$\text{Score} = 0.4 \cdot S_{\text{Graph}} + 0.3 \cdot S_{\text{Acoustic}} + 0.3 \cdot S_{\text{Semantic}}$$
   - Edge-case testing for missing acoustic metadata or unweighted edges.
3. **5-Stage Editorial State Machine**:
   - Verify valid transitions: `Draft -> Pending Review -> Approved -> Published -> Archived`.
   - Ensure invalid transitions throw deterministic domain errors (e.g., direct `Draft -> Published` bypass attempt).
4. **Data Sanitization & Schema Validation**:
   - Test input string escaping, URI encoding, and null/undefined property stripping for Firestore documents.

---

## 3. Integration Testing Strategy & Firestore Emulator Usage

Integration tests evaluate interactions between domain services, repository implementations, and data persistence drivers using the **Firebase Local Emulator Suite**.

### Firestore Emulator Setup & Flow
1. **Emulator Port**: `localhost:8080` (Firestore Emulator).
2. **Environment Configuration**: Set `FIRESTORE_EMULATOR_HOST="127.0.0.1:8080"` and `GCP_PROJECT="unmapped-test-project"`.
3. **Data Lifecycle per Test Suite**:
   - `beforeAll`: Boot Firestore Emulator connection and load seed schema.
   - `beforeEach`: Flush all collection contents or assign isolated test namespace IDs.
   - `afterAll`: Clear test data and disconnect SDK.

### Repository Testing Requirements
Every repository implementation (`FirestoreCatalogRepository`, `FirestoreGraphRepository`, `FirestoreModerationRepository`) must pass the unified `IRepository` contract test suite:
- **Write-Then-Read Verification**: Ensure written records can be immediately retrieved with correct type deserialization.
- **Optimistic Concurrency Check**: Verify updating an entity with a mismatched `version` ID fails with a `ConcurrencyConflictError`.
- **Soft-Delete Filtering**: Verify soft-deleted items (`isDeleted: true`) are excluded from default queries unless explicitly requested.

---

## 4. API Contract & Security Testing

API contract tests validate REST routes against OpenAPI / TypeScript specifications, ensuring HTTP status codes, headers, and authorization guards behave predictably.

### Security & RBAC Guard Verification
1. **Unauthenticated Access**:
   - Verify protected routes (`/api/notifications`, `/api/reports`) return `401 Unauthorized` when no token header is provided.
2. **Role Elevation Guard (RBAC)**:
   - Verify a user with `listener` role attempting to access `/api/admin/*` routes receives `403 Forbidden`.
   - Verify `curator` role can access `/api/admin/moderation/*` but receives `403 Forbidden` on superuser `/api/admin/editorial/apply`.
3. **Rate Limiting Verification**:
   - Fire 101 requests within 60 seconds to public routes and verify the 101st request returns `429 Too Many Requests`.
4. **Input Injection & Payload Security**:
   - Validate strict schema rejection when malformed JSON, prototype pollution keys (`__proto__`), or oversized payloads are submitted.

---

## 5. Load & Performance Testing Specifications

Load testing guarantees the backend handles high concurrency and deep graph queries without memory leaks or latency spikes.

### Performance Benchmarks

| Metric | Target Standard | SLA Threshold |
|---|---|---|
| **Public Catalog Read (`GET /api/explore`)** | < 50ms (p95) | 100ms |
| **Artist Profile with Graph Summary** | < 120ms (p95) | 250ms |
| **2-Hop Subgraph Traversal (100 Edges)** | < 180ms (p95) | 350ms |
| **Shortest Path Calculation (5-Hop Max)** | < 250ms (p95) | 500ms |
| **Write Operations (Create Edge / Report)** | < 200ms (p95) | 400ms |
| **Throughput Capacity** | 500 req/sec | 200 req/sec minimum |

### Load Test Scenarios
1. **Concurrent Graph Traversals**: Simulate 100 simultaneous users querying connected subgraphs for popular artists (e.g. MF DOOM, Madlib, Burial).
2. **Read/Write Contention**: Simulate 50 concurrent curators approving suggestions while 200 public users query the catalog.

---

## 6. Domain-Specific Testing Specifications

### A. Graph Traversal Tests
- **Orphan Node Handling**: Querying graph traversals on isolated nodes must return empty subgraphs with `200 OK` rather than failing or timing out.
- **Cycle Immunity**: Recursive traversals must maintain a visited node set (`Set<string>`) to prevent infinite looping.
- **Edge Weight & Filter Evaluation**: Ensure traversals correctly respect weight thresholds (e.g., `weight >= 0.5`) and status filters (`status == 'verified'`).

### B. Editorial Workflow Tests
- **5-State Pipeline Integrity**: Verify that an editorial suggestion cleanly moves through `Draft -> Pending Review -> Approved -> Published -> Archived`.
- **Immutable Revision Snapshot**: Verify that publishing a suggestion creates a backup snapshot of the pre-edited entity state for instant rollback.

### C. Import Pipeline Tests
- **Bulk CSV/JSON Processing**: Test importing a batch of 1,000 artists and albums.
- **Duplicate Detection Accuracy**: Verify the pipeline correctly flags duplicate titles/names (e.g., "MF DOOM" vs "M.F. DOOM") and routes them to the AI/curator resolution queue.
- **Atomic Batch Rollback**: Test that an error during batch ingestion rolls back all partial writes in that batch.

---

## 7. Monitoring, Alerting & Observability Plan

### Health Monitoring Endpoint (`/api/health`)
- Must report real-time status of:
  - Memory consumption (RSS, Heap Used).
  - Firestore database connectivity latency.
  - In-memory cache hit/miss ratio.
  - Server uptime seconds.

### Logging Standards
- Structured JSON logging with fields: `timestamp`, `level` (`INFO`, `WARN`, `ERROR`), `requestId`, `route`, `durationMs`, `userId`, `errorCode`.

### Alerting Triggers
- **Database Connection Failure**: Trigger critical alert if 3 consecutive Firestore operations fail.
- **High Error Rate**: Trigger warning if HTTP 5xx responses exceed 1% of total requests over a 5-minute window.
- **Latency Degraded**: Trigger warning if p95 response time exceeds 500ms over a 10-minute window.

---

## 8. Module Testing Requirements Matrix

The table below maps every existing backend module to the required test suites that MUST be written and passed before considering the backend production-ready.

| Module File Path | Required Test Suites | Target Coverage | Key Assertions to Validate |
|---|---|---|---|
| `/server/routes/explore.ts` | Integration, API Contract, Cache | 95% | Validates filter parameters, cache hit response, correct field projections. |
| `/server/routes/admin.ts` | RBAC Security, API Contract | 90% | Ensures admin authentication header validation and 403 response on non-admin. |
| `/server/graph/adminGraphController.ts` | Integration, API Contract, RBAC | 95% | Edge creation payload validation, citation attachment, verification state updates. |
| `/server/graph/graphTraversal.ts` | Unit, Performance, BFS Logic | 100% | Shortest path accuracy, cycle handling, multi-hop subgraphs under 180ms. |
| `/server/graph/relationshipService.ts` | Unit, Integration | 95% | Validates rich edge properties, weight calculation, evidence timestamp formatting. |
| `/server/editorial/workflow/editorialWorkflowService.ts` | Unit, Integration | 100% | 5-stage state machine transitions, canonical document application, snapshot rollback. |
| `/server/editorial/services/editorialAiAssistant.ts` | Unit (Mocked LLM) | 90% | Graceful handling of missing `GEMINI_API_KEY`, JSON output schema validation. |
| `/server/moderation/moderationService.ts` | Unit, Integration, Audit | 95% | Soft delete flag toggle, restoration mechanics, immutable audit log creation. |
| `/server/routes/moderation.ts` | API Contract, RBAC Security | 90% | Public report submission, moderator-only report resolution routes. |
| `/server/notifications/notificationService.ts` | Unit, Event Listener | 90% | Unread count calculation, read flag toggles, event emission handling. |
| `/server/routes/notifications.ts` | API Contract, RBAC Security | 90% | User isolation (User A cannot read User B's notifications), pagination limit limits. |
| `/server/routes/ingestion.ts` | Integration, Import Pipeline | 85% | Bulk ingestion parsing, duplicate flagging, schema error reporting. |
| `/server/routes/intelligence.ts` | Unit, API Contract | 90% | Recommendation weight formula accuracy, fallback when vector data is sparse. |
| `/server/middleware/authMiddleware.ts` | Unit, Security | 100% | Session header verification, role hierarchy checks (`listener` < `curator` < `admin`). |
| `/server/middleware/rateLimiter.ts` | Security, Load | 95% | Token bucket exhaustion, 429 status response, header IP extraction safety. |
| `/server/firestoreService.ts` | Integration (Emulator) | 90% | Safety wrapper error handling, Firestore fallback behavior. |

---

## 9. Definition of Done (Production Readiness Checklist)

The Unmapped backend will be declared **Production Ready** when:

- [ ] All 16 module test suites in the matrix pass with 0 errors.
- [ ] Overall backend code coverage exceeds 90%.
- [ ] Firestore Emulator test suite executes cleanly in CI/CD pipeline.
- [ ] Security audit passes for all RBAC guards and rate limiters.
- [ ] Load test demonstrates p95 response time < 180ms under 200 concurrent users.
- [ ] `/api/health` endpoint reports healthy status across memory, cache, and database connectivity.
