# 🎵 Unmapped Automated Music Metadata Ingestion Pipeline

A production-ready, multi-source metadata ingestion pipeline for **Unmapped** built with Node.js, TypeScript, Firebase Firestore, and public music APIs.

---

## 🌟 Overview

The Unmapped Ingestion Pipeline automates music discovery and metadata indexing. Instead of manually entering artists, albums, and tracks into Firestore, administrators can input an **Artist Name**, **Album Name**, **Spotify URL**, or **Apple Music URL**.

The pipeline automatically fetches, normalizes, deduplicates, and batches metadata into Firestore and server memory with human-readable slug IDs (e.g. `radiohead`, `mf-doom`, `madvillainy`, `accordion`).

---

## 📁 Folder Structure

```
server/
  ingestion/
    types.ts                # TypeScript interfaces for inputs, raw responses, and normalized entities
    transformer.ts          # Data transformation layer (normalizes raw metadata into Firestore schema)
    batchUploader.ts        # Firestore atomic batch write & memory database synchronizer
    ingestionPipeline.ts    # Main orchestrator linking inputs, fetchers, transformer & uploader
    cli.ts                  # Standalone CLI runner script
    utils/
      slugify.ts            # Slug generator and URL query parser
      rateLimiter.ts        # Per-service rate limiters (MusicBrainz 1req/s, Spotify 5req/s, etc.)
      retry.ts              # Exponential backoff retry wrapper
    wrappers/
      itunesApi.ts          # Apple Music / iTunes Search & Lookup API (Free, high-res artwork)
      spotifyApi.ts         # Spotify Web API with Client Credentials OAuth & Web fallback
      musicbrainzApi.ts     # MusicBrainz open data API with User-Agent rate limiting
      lastfmApi.ts          # Last.fm API for artist bios and tags
      geniusApi.ts          # Genius API for song annotations and key lines
  routes/
    ingestion.ts            # Express admin endpoint (/api/admin/ingest)
```

---

## ⚡ Key Features

1. **Flexible Inputs**:
   - Artist Name (e.g., `"Radiohead"`)
   - Album Name (e.g., `"Madvillainy"`)
   - Spotify URL (e.g., `https://open.spotify.com/album/0Et23S3eO34PGsMz2A32vh`)
   - Apple Music URL (e.g., `https://music.apple.com/us/album/madvillainy/16239432`)

2. **Multi-Source Fetching**:
   - **iTunes / Apple Music**: High-res 1000x1000 album covers, track durations, release dates (no API key required).
   - **Spotify API**: Official tracklists and entity IDs via Client Credentials flow.
   - **MusicBrainz**: Standardized MusicBrainz IDs (`musicbrainz_id`) and tags.
   - **Last.fm**: Comprehensive artist biographies and tag taxonomies.
   - **Genius**: Key lines and song annotations.

3. **Normalized Firestore Collections**:
   - `artists/{artistId}`
   - `albums/{albumId}`
   - `tracks/{trackId}`

   *Tracks only reference `artist_id` and `album_id` to maintain full database normalization without duplicating artist metadata.*

4. **Readable Slug IDs**:
   Generates clean slugs (`mf-doom`, `madvillainy`, `accordion`) instead of random opaque hashes.

5. **Deduplication & Atomic Batching**:
   - Checks existing database records by slug, Spotify ID, or MusicBrainz ID before writing.
   - Skips existing documents by default (`overwrite: false`).
   - Uses Firestore atomic batches (`writeBatch`) up to 500 operations per request.

6. **Rate Limiting & Resilient Retries**:
   - Enforces 1 sec delay for MusicBrainz per TOS requirements.
   - Retries failed network requests up to 3 times with exponential backoff (`500ms`, `1000ms`, `2000ms`).

---

## 💻 Usage

### 1. Standalone CLI Runner

Run the ingestion pipeline directly from your terminal:

```bash
# Ingest an artist by name
npx tsx server/ingestion/cli.ts "Radiohead"

# Ingest an album by Spotify URL
npx tsx server/ingestion/cli.ts "https://open.spotify.com/album/0Et23S3eO34PGsMz2A32vh"

# Force overwrite existing records & limit tracks to 10
npx tsx server/ingestion/cli.ts "MF DOOM" --overwrite --limit=10
```

### 2. Express HTTP API Endpoint

Administrators can trigger ingestion programmatically:

`POST /api/admin/ingest`

**Request Body**:
```json
{
  "query": "Madvillainy",
  "overwrite": false,
  "limitTracks": 20
}
```

**Response**:
```json
{
  "success": true,
  "input": "Madvillainy",
  "resolved_type": "itunes_search",
  "summary": {
    "artists_created": 1,
    "artists_updated": 0,
    "artists_skipped": 0,
    "albums_created": 1,
    "albums_updated": 0,
    "albums_skipped": 0,
    "tracks_created": 22,
    "tracks_updated": 0,
    "tracks_skipped": 0
  },
  "duration_ms": 1420
}
```

---

## ⚙️ Environment Variables

Configure optional API credentials in your `.env` file:

```env
# Optional Spotify Client Credentials
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret

# Optional Last.fm API Key for bios
LASTFM_API_KEY=your_lastfm_key

# Optional Genius Access Token for key lines
GENIUS_ACCESS_TOKEN=your_genius_token
```

*Note: The pipeline functions out-of-the-box using public iTunes and MusicBrainz endpoints even without optional API keys.*
