import { db, saveDb } from '../db.js';
import { saveDocument } from '../firestoreService.js';
import { initializeCIPStore, calculateCIPQualityScores } from './cipService.js';

const GENRE_CHART_SEEDS = [
  { genre: 'Hip-Hop / Rap', query: 'hip hop top hits 2026' },
  { genre: 'Alt-R&B / Soul', query: 'r&b soul trending' },
  { genre: 'Indie & Alt Rock', query: 'indie rock alternative classics' },
  { genre: 'Pop & Electronic', query: 'synthpop dance electronic hits' },
  { genre: 'Global & Afrobeats', query: 'afrobeats latin global hits' },
  { genre: 'K-Pop & Asian Pop', query: 'kpop top hits' },
  { genre: 'Jazz & Lofi', query: 'jazz essentials lofi beats' },
  { genre: 'Ambient & Experimental', query: 'ambient experimental soundscapes' }
];

let isHydrating = false;
let lastHydratedAt = 0;

export async function hydrateGlobalCatalogFromCharts(force = false): Promise<{ tracks_added: number; albums_added: number; artists_added: number; total_tracks: number }> {
  const now = Date.now();
  // Throttle to avoid spamming external APIs (run at most once every 10 minutes unless forced)
  if (isHydrating || (!force && now - lastHydratedAt < 10 * 60 * 1000 && db.tracks.length >= 100)) {
    return { tracks_added: 0, albums_added: 0, artists_added: 0, total_tracks: db.tracks.length };
  }

  isHydrating = true;
  let tracksAdded = 0;
  let albumsAdded = 0;
  let artistsAdded = 0;

  try {
    for (const seed of GENRE_CHART_SEEDS) {
      const encoded = encodeURIComponent(seed.query);
      try {
        const [songRes, albumRes] = await Promise.all([
          fetch(`https://itunes.apple.com/search?term=${encoded}&entity=song&limit=25`, {
            headers: { 'User-Agent': 'UnmappedMusicPlatform/2.0' },
            signal: AbortSignal.timeout(6000)
          }).then((r) => r.json()).catch(() => ({ results: [] })),
          fetch(`https://itunes.apple.com/search?term=${encoded}&entity=album&limit=12`, {
            headers: { 'User-Agent': 'UnmappedMusicPlatform/2.0' },
            signal: AbortSignal.timeout(6000)
          }).then((r) => r.json()).catch(() => ({ results: [] }))
        ]);

        // Process Albums
        const rawAlbums = albumRes.results || [];
        for (const item of rawAlbums) {
          if (!item.collectionName || !item.artistName) continue;
          const albumId = `alb-itunes-${item.collectionId}`;
          const existingAlbum = db.albums.find((a) => a.id === albumId || a.title.toLowerCase() === item.collectionName.toLowerCase());

          if (!existingAlbum) {
            const coverArt = item.artworkUrl100
              ? item.artworkUrl100.replace('100x100bb', '600x600bb')
              : 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600';

            const newAlbum = {
              id: albumId,
              title: item.collectionName,
              artist_id: `art-itunes-${item.artistId || 0}`,
              artist_name: item.artistName,
              year: item.releaseDate ? new Date(item.releaseDate).getFullYear() : 2024,
              universe_tagline: `${item.primaryGenreName || seed.genre} universe cataloged in global archive.`,
              color: '#CCFF00',
              motifs: [item.primaryGenreName || seed.genre, 'Global Top Chart'],
              tracks: [],
              cover_art_url: coverArt
            };

            db.albums.push(newAlbum);
            saveDocument('albums', newAlbum.id, newAlbum);
            albumsAdded++;
          }

          // Process Artist
          const artistId = `art-itunes-${item.artistId || 0}`;
          const existingArtist = db.artists.find((art) => art.id === artistId || art.name.toLowerCase() === item.artistName.toLowerCase());
          if (!existingArtist) {
            const newArtist = {
              id: artistId,
              name: item.artistName,
              scene: `${item.primaryGenreName || seed.genre} / Global Music`,
              era: '2020s–Present',
              tagline: `Global record artist cataloged in Unmapped Archive.`,
              bio: `${item.artistName} is cataloged across international music charts and global sonic archives.`,
              image_url: item.artworkUrl100
                ? item.artworkUrl100.replace('100x100bb', '600x600bb')
                : 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600'
            };
            db.artists.push(newArtist);
            saveDocument('artists', newArtist.id, newArtist);
            artistsAdded++;
          }
        }

        // Process Songs
        const rawSongs = songRes.results || [];
        for (const item of rawSongs) {
          if (!item.trackName || !item.artistName) continue;
          const trkId = `itunes-trk-${item.trackId}`;
          const existingTrack = db.tracks.find((t) => t.id === trkId || (t.title.toLowerCase() === item.trackName.toLowerCase() && t.artist_name?.toLowerCase() === item.artistName.toLowerCase()));

          const coverArt = item.artworkUrl100
            ? item.artworkUrl100.replace('100x100bb', '600x600bb')
            : 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600';
          const durationSecs = item.trackTimeMillis ? Math.round(item.trackTimeMillis / 1000) : 210;
          const mins = Math.floor(durationSecs / 60);
          const secs = String(durationSecs % 60).padStart(2, '0');

          const trkObj = {
            id: trkId,
            title: item.trackName,
            artist_id: `art-itunes-${item.artistId || 0}`,
            artist_name: item.artistName,
            album_id: `alb-itunes-${item.collectionId || 0}`,
            album_title: item.collectionName || 'Single / Global Release',
            cover_art_url: coverArt,
            preview_url: item.previewUrl || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
            audio_url: item.previewUrl || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
            duration: `${mins}:${secs}`,
            duration_seconds: durationSecs,
            release_year: item.releaseDate ? new Date(item.releaseDate).getFullYear() : 2024,
            genre: item.primaryGenreName || seed.genre,
            in_archive: true,
            lore_count: Math.floor(Math.random() * 4)
          };

          if (!existingTrack) {
            db.tracks.push(trkObj);
            saveDocument('tracks', trkObj.id, trkObj);
            tracksAdded++;
          } else {
            Object.assign(existingTrack, trkObj);
          }
        }
      } catch (err) {
        console.error(`Catalog ingestion error for seed ${seed.genre}:`, err);
      }
    }

    saveDb();
    lastHydratedAt = Date.now();
    initializeCIPStore();
  } catch (err) {
    console.error('Fatal catalog hydration error:', err);
  } finally {
    isHydrating = false;
  }

  return { tracks_added: tracksAdded, albums_added: albumsAdded, artists_added: artistsAdded, total_tracks: db.tracks.length };
}

export async function ensureCatalogHydrated() {
  if (db.tracks.length < 80) {
    await hydrateGlobalCatalogFromCharts(true);
  }
}
