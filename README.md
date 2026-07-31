# Unmapped — Underground Discography & Lore Platform

Unmapped is a full-stack web application designed for exploring unreleased music, community lore, fan theories, sample genealogies, and relationship maps for obscure and experimental artists.

---

## Architecture & Domain Structure

```
├── server.ts                       # Entry point (Express + Helmet + Cookie Auth + Vite SPA Middleware)
├── server/
│   ├── firestoreService.ts        # Cloud persistence (Firestore hydration & real-time sync)
│   ├── db.ts                      # In-memory data store with fallback caching
│   ├── expressTypes.d.ts          # Express Request type extensions
│   ├── middleware/
│   │   ├── authMiddleware.ts      # HTTP-Only Cookie + Bearer auth, expiring tokens, RBAC
│   │   ├── rateLimiter.ts         # Rate limiting with express-rate-limit
│   │   └── validate.ts            # Request validation middleware with Zod
│   ├── schemas/
│   │   └── index.ts               # Zod schemas for auth, lore, theories, admin, comments
│   └── routes/
│       ├── auth.ts                # Auth, OTP, tokens, session management
│       ├── catalog.ts             # Artists, Albums, Tracks, Samples catalog
│       ├── lore.ts                # Lore entries, community theories, comments, connections graph
│       ├── user.ts                # User profiles, saved items, collections, felt-states
│       ├── admin.ts               # Admin CMS, RBAC role updates, content moderation
│       ├── ai.ts                  # Gemini 2.5 AI lore generator & theory analyzer
│       └── health.ts              # /api/health endpoint
├── src/
│   ├── App.tsx                    # React SPA with React.lazy code-splitting & Suspense
│   ├── components/                # Reusable UI components & discovery widgets
│   ├── pages/                     # Page views
│   └── types.ts                   # Core TypeScript domain models
└── tests/                         # Vitest unit & integration test suite
```

---

## Key Security & Production Enhancements

1. **Production Auth & RBAC**:
   - Expiring session tokens stored in HTTP-Only, SameSite cookies with fallback Bearer token support.
   - Cryptographically random session tokens (`crypto.randomBytes`).
   - Role-Based Access Control (`listener`, `curator`, `archivists`, `admin`) enforced on all write and admin endpoints.

2. **Security Infrastructure & Request Validation**:
   - `helmet` middleware for strict HTTP security headers.
   - `zod` schemas validating all input payloads (registration, login, lore, comments, admin roles).
   - Distributed rate limiters (`express-rate-limit`) on `/api/auth`, `/api/ai`, and `/api/*`.

3. **Cloud Storage & Persistence**:
   - Automatic hydration and sync between local state and Firebase Firestore (`saveDocument`, `deleteDocument`, `syncFromFirestore`).

4. **Discovery & UX**:
   - `RelatedItems` component displaying connected catalog nodes, tracks, lore, and theories.
   - Code-splitting with `React.lazy` and `Suspense` for heavy 3D canvas and relationship map views.
   - Accessibility & reduced-motion fallbacks.

5. **Automated Testing**:
   - Unit test suite configured with `vitest`.
   - Run tests using `npm run test`.

---

## API Endpoints Overview

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/health` | Health check & system status | No |
| `POST` | `/api/auth/register` | User registration | No |
| `POST` | `/api/auth/login` | User authentication | No |
| `POST` | `/api/auth/logout` | Session revocation | Yes |
| `GET` | `/api/auth/me` | Current user profile | Yes |
| `GET` | `/api/artists` | Catalog artists list | No |
| `GET` | `/api/albums` | Catalog albums list | No |
| `GET` | `/api/tracks` | Catalog tracks list | No |
| `GET` | `/api/lore` | Archive lore entries | No |
| `POST` | `/api/lore` | Submit lore entry | Yes |
| `GET` | `/api/theories` | Community fan theories | No |
| `POST` | `/api/theories` | Submit fan theory | Yes |
| `POST` | `/api/ai/generate-lore` | Gemini AI lore drafting | Yes |
| `POST` | `/api/ai/analyze-theory` | Gemini AI theory analysis | Yes |
| `GET` | `/api/admin/overview` | Admin CMS stats | Admin |
| `PUT` | `/api/admin/users/role` | Update user RBAC role | Admin |

---

## Development & Deployment

### Local Development
```bash
npm run dev
```

### Run Tests
```bash
npm run test
```

### Production Build & Launch
```bash
npm run build
npm start
```
