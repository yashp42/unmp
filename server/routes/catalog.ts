import { Router, Request, Response } from 'express';
import {
  db,
  saveDb,
  getArtistById,
  getAlbumById,
  getTrackById,
  getAlbumsByArtistId,
  getTracksByArtistId,
  getTracksByAlbumId
} from '../db.js';
import { fetchLiveRSSNews, getVerifiedStaticNews } from '../services/newsGroundingService.js';
import { saveDocument, deleteDocument } from '../firestoreService.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { ensureCatalogHydrated, hydrateGlobalCatalogFromCharts, isLowQualityNoiseItem } from '../services/catalogIngestionService.js';
import { enrichArtistProfile, enrichAllArtistsIfNeeded } from '../services/artistEnrichmentService.js';

const router = Router();

// --- EXPLORE / PORTAL / FEED ---
router.get('/explore/portal', async (_req: Request, res: Response) => {
  await ensureCatalogHydrated();

  const curators = db.users.map((u) => {
    const loreCount = db.lore.filter((l) => l.author?.toLowerCase() === u.handle.toLowerCase() || (l as any).user_id === u.id).length;
    const theoryCount = db.theories.filter((t) => t.author?.toLowerCase() === u.handle.toLowerCase() || (t as any).user_id === u.id).length;
    return {
      id: u.id,
      handle: u.handle,
      name: u.display_name || u.handle,
      bio: u.bio || 'Curator archiving musical lore and close reading theories.',
      avatar_url: u.avatar_url,
      role: u.role,
      scenes: ['Alt-R&B', 'West Coast Rap'],
      lore_count: loreCount,
      theory_count: theoryCount,
      depth_score: 100 + loreCount * 15 + theoryCount * 20,
      cosigns_count: u.cosigned_by_ids?.length || 0
    };
  });

  res.json({
    featured_albums: db.albums.slice(0, 12),
    featured_album: db.albums.find((a) => a.id === 'blonde') || db.albums[0],
    trending_lore: db.lore.slice(0, 6),
    rabbit_holes: db.lore.slice(0, 6),
    active_theories: db.theories.slice(0, 6),
    theories: db.theories.slice(0, 6),
    recent_tracks: db.tracks.slice(0, 16),
    artists: db.artists.slice(0, 12),
    contributors: curators.slice(0, 8),
    curators: curators.slice(0, 8)
  });
});

router.get('/feed/personalized', async (req: Request, res: Response) => {
  await ensureCatalogHydrated();
  const user = req.user;
  const savedTrackIds = user?.saved_track_ids || [];
  const savedAlbumIds = user?.saved_album_ids || [];

  const personalizedTracks = db.tracks
    .map((t) => {
      let score = 50;
      if (savedTrackIds.includes(t.id)) score += 40;
      if (savedAlbumIds.includes(t.album_id)) score += 30;
      if (user?.taste_graph?.artist_affinities[t.artist_id]) {
        score += user.taste_graph.artist_affinities[t.artist_id] * 20;
      }
      return { ...t, item_type: 'track', score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 20);

  res.json({
    items: [
      ...personalizedTracks,
      ...db.lore.slice(0, 8).map((l) => ({ ...l, item_type: 'lore' })),
      ...db.theories.slice(0, 8).map((t) => ({ ...t, item_type: 'theory' }))
    ]
  });
});

// Trigger chart ingestion manually
router.post('/catalog/ingest/charts', async (_req: Request, res: Response) => {
  try {
    const report = await hydrateGlobalCatalogFromCharts(true);
    res.json({ status: 'success', message: 'Global chart ingestion completed', report });
  } catch (err: any) {
    res.status(500).json({ error: 'Chart ingestion failed', detail: err.message });
  }
});

// --- iTunes API Helper ---
async function fetchiTunesResults(q: string) {
  if (!q || !q.trim()) {
    return { songs: [], albums: [], artists: [] };
  }
  try {
    const encoded = encodeURIComponent(q.trim());
    const [songRes, albumRes, artistRes] = await Promise.all([
      fetch(`https://itunes.apple.com/search?term=${encoded}&entity=song&limit=25`).then((r) => r.json()).catch(() => ({ results: [] })),
      fetch(`https://itunes.apple.com/search?term=${encoded}&entity=album&limit=15`).then((r) => r.json()).catch(() => ({ results: [] })),
      fetch(`https://itunes.apple.com/search?term=${encoded}&entity=musicArtist&limit=10`).then((r) => r.json()).catch(() => ({ results: [] }))
    ]);

    const rawSongs = (songRes.results || []).filter((item: any) => 
      item.trackName && item.artistName && !isLowQualityNoiseItem({ trackName: item.trackName, artistName: item.artistName })
    );

    const songs = rawSongs.map((item: any) => {
      const coverArt = item.artworkUrl100
        ? item.artworkUrl100.replace('100x100bb', '600x600bb')
        : 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600';
      const durationSeconds = item.trackTimeMillis ? Math.round(item.trackTimeMillis / 1000) : 210;
      const mins = Math.floor(durationSeconds / 60);
      const secs = String(durationSeconds % 60).padStart(2, '0');

      const trkObj = {
        id: `itunes-trk-${item.trackId}`,
        title: item.trackName || 'Untitled Track',
        artist_id: `art-itunes-${item.artistId || 0}`,
        artist_name: item.artistName || 'Unknown Artist',
        album_id: `alb-itunes-${item.collectionId || 0}`,
        album_title: item.collectionName || 'Single / Release',
        cover_art_url: coverArt,
        preview_url: item.previewUrl || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        audio_url: item.previewUrl || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        duration: `${mins}:${secs}`,
        duration_seconds: durationSeconds,
        release_year: item.releaseDate ? new Date(item.releaseDate).getFullYear() : 2024,
        genre: item.primaryGenreName || 'Pop',
        in_archive: true,
        lore_count: 0
      };

      const existingIdx = db.tracks.findIndex((t) => t.id === trkObj.id);
      if (existingIdx !== -1) {
        db.tracks[existingIdx] = { ...db.tracks[existingIdx], ...trkObj };
      } else {
        db.tracks.push(trkObj);
      }

      return trkObj;
    });

    const rawAlbums = (albumRes.results || []).filter((item: any) => 
      item.collectionName && item.artistName && !isLowQualityNoiseItem({ collectionName: item.collectionName, artistName: item.artistName })
    );

    const albums = rawAlbums.map((item: any) => {
      const coverArt = item.artworkUrl100
        ? item.artworkUrl100.replace('100x100bb', '600x600bb')
        : 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600';

      const albObj = {
        id: `alb-itunes-${item.collectionId}`,
        title: item.collectionName || 'Album',
        artist_id: `art-itunes-${item.artistId || 0}`,
        artist_name: item.artistName || 'Unknown Artist',
        cover_art_url: coverArt,
        year: item.releaseDate ? new Date(item.releaseDate).getFullYear() : 2024,
        genre: item.primaryGenreName || 'Album'
      };

      const existingIdx = db.albums.findIndex((a) => a.id === albObj.id);
      if (existingIdx !== -1) {
        db.albums[existingIdx] = { ...db.albums[existingIdx], ...albObj };
      } else {
        db.albums.push(albObj as any);
      }

      return albObj;
    });

    const artists = (artistRes.results || []).map((item: any, idx: number) => {
      const matchingSong = (songRes.results || []).find(
        (s: any) => s.artistId === item.artistId || s.artistName?.toLowerCase() === item.artistName?.toLowerCase()
      );
      const artistImg = matchingSong?.artworkUrl100
        ? matchingSong.artworkUrl100.replace('100x100bb', '600x600bb')
        : 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600';

      const artObj = {
        id: `art-itunes-${item.artistId || idx}`,
        name: item.artistName,
        image_url: artistImg,
        scene: item.primaryGenreName ? `${item.primaryGenreName} / Global Pop` : 'Global Music',
        era: 'Contemporary',
        tagline: `Global icon in ${item.primaryGenreName || 'Music'} catalog.`,
        bio: `${item.artistName} is cataloged in the Unmapped Global Music Archive.`
      };

      const existingIdx = db.artists.findIndex((a) => a.id === artObj.id);
      if (existingIdx !== -1) {
        db.artists[existingIdx] = { ...db.artists[existingIdx], ...artObj };
      } else {
        db.artists.push(artObj);
      }

      return artObj;
    });

    return { songs, albums, artists };
  } catch (err) {
    console.error('iTunes API fetch error:', err);
    return { songs: [], albums: [], artists: [] };
  }
}

// --- SEARCH ---
router.get('/search', async (req: Request, res: Response) => {
  const query = ((req.query.q as string) || '').toLowerCase().trim();
  if (!query) {
    return res.json({ albums: [], tracks: [], artists: [], lore: [], theories: [] });
  }

  const localArtists = db.artists
    .filter((a) => a.name?.toLowerCase().includes(query) || a.scene?.toLowerCase().includes(query))
    .map((a) => ({
      ...a,
      image_url: a.image_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600'
    }));

  const localAlbums = db.albums.filter((a) => a.title?.toLowerCase().includes(query) || a.artist_name?.toLowerCase().includes(query));

  const localTracks = db.tracks
    .filter((t) => t.title?.toLowerCase().includes(query) || t.artist_name?.toLowerCase().includes(query))
    .map((t) => {
      const alb = db.albums.find((a) => a.id === t.album_id);
      return {
        ...t,
        cover_art_url: t.cover_art_url || alb?.cover_art_url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600'
      };
    });

  const lore = db.lore.filter((l) => l.title?.toLowerCase().includes(query) || l.excerpt?.toLowerCase().includes(query));
  const theories = db.theories.filter((t) => t.title?.toLowerCase().includes(query) || t.abstract?.toLowerCase().includes(query));

  const live = await fetchiTunesResults(query);

  const artistMap = new Map();
  localArtists.forEach((a) => artistMap.set(a.name.toLowerCase(), a));
  live.artists.forEach((a: any) => {
    if (!artistMap.has(a.name.toLowerCase())) {
      artistMap.set(a.name.toLowerCase(), a);
    }
  });

  const albumMap = new Map();
  localAlbums.forEach((a) => albumMap.set(a.title.toLowerCase(), a));
  live.albums.forEach((a: any) => {
    if (!albumMap.has(a.title.toLowerCase())) {
      albumMap.set(a.title.toLowerCase(), a);
    }
  });

  const trackMap = new Map();
  localTracks.forEach((t) => trackMap.set(t.title.toLowerCase(), t));
  live.songs.forEach((s: any) => {
    if (!trackMap.has(s.title.toLowerCase())) {
      trackMap.set(s.title.toLowerCase(), s);
    }
  });

  res.json({
    artists: Array.from(artistMap.values()),
    albums: Array.from(albumMap.values()),
    tracks: Array.from(trackMap.values()),
    lore,
    theories
  });
});

router.get('/music/live-search', async (req: Request, res: Response) => {
  const q = ((req.query.q as string) || '').trim();
  if (!q) {
    return res.json({ songs: [], albums: [], artists: [] });
  }

  const queryLower = q.toLowerCase();

  const localTracks = db.tracks
    .filter((t) => t.title?.toLowerCase().includes(queryLower) || t.artist_name?.toLowerCase().includes(queryLower))
    .map((t) => {
      const alb = db.albums.find((a) => a.id === t.album_id);
      return {
        id: t.id,
        title: t.title,
        artist_name: t.artist_name || 'Archive Artist',
        album_title: alb?.title || 'Unmapped Vault',
        album_id: t.album_id,
        cover_art_url: t.cover_art_url || alb?.cover_art_url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600',
        preview_url: t.audio_url || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        duration: t.duration || '3:30',
        duration_seconds: t.duration_seconds || 210,
        release_year: alb?.year || 2024,
        genre: 'Archive',
        in_archive: true
      };
    });

  const localAlbums = db.albums
    .filter((a) => a.title?.toLowerCase().includes(queryLower) || a.artist_name?.toLowerCase().includes(queryLower))
    .map((a) => ({
      id: a.id,
      title: a.title,
      artist_name: a.artist_name || 'Unknown Artist',
      cover_art_url: a.cover_art_url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600',
      year: a.year || 2024,
      genre: 'Album'
    }));

  const localArtists = db.artists
    .filter((art) => art.name?.toLowerCase().includes(queryLower) || art.scene?.toLowerCase().includes(queryLower))
    .map((art) => ({
      id: art.id,
      name: art.name,
      image_url: art.image_url,
      scene: art.scene,
      era: art.era,
      tagline: art.tagline
    }));

  const liveData = await fetchiTunesResults(q);

  const songMap = new Map();
  localTracks.forEach((s) => songMap.set(s.title.toLowerCase(), s));
  liveData.songs.forEach((s: any) => {
    if (!songMap.has(s.title.toLowerCase())) {
      songMap.set(s.title.toLowerCase(), s);
    }
  });

  const albumMap = new Map();
  localAlbums.forEach((a) => albumMap.set(a.title.toLowerCase(), a));
  liveData.albums.forEach((a: any) => {
    if (!albumMap.has(a.title.toLowerCase())) {
      albumMap.set(a.title.toLowerCase(), a);
    }
  });

  const artistMap = new Map();
  localArtists.forEach((a) => artistMap.set(a.name.toLowerCase(), a));
  liveData.artists.forEach((a: any) => {
    if (!artistMap.has(a.name.toLowerCase())) {
      artistMap.set(a.name.toLowerCase(), a);
    }
  });

  res.json({
    songs: Array.from(songMap.values()),
    albums: Array.from(albumMap.values()),
    artists: Array.from(artistMap.values())
  });
});

router.post('/music/import', requireAuth, (req: Request, res: Response) => {
  const { title, artist, cover_art_url, preview_url, album_title } = req.body;
  const newTrack = {
    id: `trk-imp-${Date.now()}`,
    title: title || 'Imported Track',
    artist_id: `art-${(artist || 'Artist').toLowerCase().replace(/\s+/g, '-')}`,
    artist_name: artist || 'Archive Artist',
    album_id: `alb-${(album_title || 'Single').toLowerCase().replace(/\s+/g, '-')}`,
    cover_art_url: cover_art_url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600',
    duration: '3:30',
    duration_seconds: 210,
    lore_count: 0,
    audio_url: preview_url || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
  };
  db.tracks.push(newTrack);

  let artObj = db.artists.find((a) => a.name.toLowerCase() === (artist || '').toLowerCase());
  if (!artObj && artist) {
    artObj = {
      id: newTrack.artist_id,
      name: artist,
      scene: 'Global Music',
      era: 'Contemporary',
      tagline: `Cataloged in Unmapped Archive.`,
      bio: `${artist} is cataloged in the Unmapped Culture Graph.`,
      image_url: cover_art_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600'
    };
    db.artists.push(artObj);
  }
  saveDb();
  saveDocument('tracks', newTrack.id, newTrack);
  res.status(201).json(newTrack);
});

// --- ARTISTS ---
router.get('/artists', async (req: Request, res: Response) => {
  await ensureCatalogHydrated();
  await enrichAllArtistsIfNeeded();

  const limitParam = req.query.limit ? parseInt(req.query.limit as string) : undefined;
  const offsetParam = req.query.offset ? parseInt(req.query.offset as string) : undefined;
  const q = ((req.query.q as string) || '').toLowerCase().trim();
  const sort = (req.query.sort as string) || 'name';

  let results = [...db.artists];
  if (q) {
    results = results.filter((a) =>
      a.name?.toLowerCase().includes(q) ||
      a.scene?.toLowerCase().includes(q) ||
      a.tagline?.toLowerCase().includes(q) ||
      a.aliases?.some((alias: string) => alias.toLowerCase().includes(q))
    );
  }

  if (sort === 'name') {
    results.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }

  const total = results.length;
  const isPaginatedRequest = limitParam !== undefined || offsetParam !== undefined || req.query.paginated === 'true';

  if (isPaginatedRequest) {
    const limit = Math.min(Math.max(limitParam || 50, 1), 500);
    const offset = Math.max(offsetParam || 0, 0);
    const paginatedItems = results.slice(offset, offset + limit);
    return res.json({
      items: paginatedItems,
      total,
      limit,
      offset,
      hasMore: offset + limit < total
    });
  }

  res.json(results);
});

router.get('/artist-image', (req: Request, res: Response) => {
  const name = (req.query.name as string) || 'Artist';
  res.json({ image_url: `https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800` });
});

router.get('/artists/:id/wiki', async (req: Request, res: Response) => {
  const { id } = req.params;
  let artist = getArtistById(id);
  if (artist) {
    artist = await enrichArtistProfile(artist.id);
  }

  const albums = artist ? getAlbumsByArtistId(artist.id) : [];
  const tracks = artist ? getTracksByArtistId(artist.id) : [];

  res.json({
    artist_name: artist?.name || id,
    bio: artist?.bio,
    tagline: artist?.tagline,
    scene: artist?.scene,
    era: artist?.era,
    wiki_markdown: (artist as any)?.wiki_markdown || `## ${artist?.name || id}\n\n${artist?.bio || 'Underground music cipher cataloged in Unmapped.'}`,
    albums,
    tracks,
    sources: ['Unmapped Archival Intelligence', 'Sonic Discography Database', 'Global Record Catalog']
  });
});

router.post('/artists/wiki-generate', requireAuth, async (req: Request, res: Response) => {
  const { artist_name } = req.body;
  const artist = getArtistById(artist_name || '');
  if (artist) {
    const enriched = await enrichArtistProfile(artist.id);
    return res.json({
      artist_name: enriched.name,
      wiki_markdown: enriched.wiki_markdown || `## ${enriched.name}\n\n${enriched.bio}`,
      sources: ['Unmapped Archival Intelligence', 'Sonic Frequency Scanner']
    });
  }

  res.json({
    artist_name: artist_name || 'Unknown',
    wiki_markdown: `## ${artist_name}\n\nDetailed forensic analysis of ${artist_name}'s production catalog and obscure master tapes.`,
    sources: ['Vault Tapes', 'Sonic Frequency Scanner']
  });
});

router.get('/artists/:id', async (req: Request, res: Response) => {
  let artist = getArtistById(req.params.id);
  if (!artist) return res.status(404).json({ error: 'Artist not found' });

  artist = await enrichArtistProfile(artist.id);

  const albums = getAlbumsByArtistId(artist.id);
  const tracks = getTracksByArtistId(artist.id);
  const lore = db.lore.filter((l) => l.author?.toLowerCase() === artist!.name.toLowerCase());
  const theories = db.theories.filter((th) => th.author?.toLowerCase() === artist!.name.toLowerCase());

  res.json({
    ...artist,
    albums,
    tracks,
    lore,
    theories
  });
});

router.post('/artists', requireAuth, (req: Request, res: Response) => {
  const { name, scene, era, tagline, bio, image_url } = req.body;
  if (!name) return res.status(400).json({ error: 'Artist name is required' });

  const newArtist = {
    id: `art-${Date.now()}`,
    name,
    scene: scene || 'Neo-Soul / R&B',
    era: era || '2010s–Present',
    tagline: tagline || 'Underground Sonic Architect',
    bio: bio || '',
    image_url: image_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600'
  };

  db.artists.push(newArtist);
  saveDb();
  saveDocument('artists', newArtist.id, newArtist);
  res.status(201).json(newArtist);
});

router.put('/artists/:id', requireAuth, (req: Request, res: Response) => {
  const artist = getArtistById(req.params.id);
  if (!artist) return res.status(404).json({ error: 'Artist not found' });

  Object.assign(artist, req.body);
  saveDb();
  saveDocument('artists', artist.id, artist);
  res.json(artist);
});

router.delete('/artists/:id', requireAuth, (req: Request, res: Response) => {
  const index = db.artists.findIndex((a) => a.id === req.params.id);
  if (index !== -1) db.artists.splice(index, 1);
  saveDb();
  deleteDocument('artists', req.params.id);
  res.json({ status: 'deleted' });
});

// --- ALBUMS ---
router.get('/albums', async (req: Request, res: Response) => {
  await ensureCatalogHydrated();
  const limitParam = req.query.limit ? parseInt(req.query.limit as string) : undefined;
  const offsetParam = req.query.offset ? parseInt(req.query.offset as string) : undefined;
  const q = ((req.query.q as string) || '').toLowerCase().trim();
  const artistId = req.query.artist_id as string;
  const sort = (req.query.sort as string) || 'year_desc';

  let results = artistId ? getAlbumsByArtistId(artistId) : [...db.albums];

  if (q) {
    results = results.filter((a) =>
      a.title?.toLowerCase().includes(q) ||
      a.artist_name?.toLowerCase().includes(q) ||
      a.universe_tagline?.toLowerCase().includes(q)
    );
  }

  if (sort === 'year_desc') {
    results.sort((a, b) => (b.year || 0) - (a.year || 0));
  } else if (sort === 'title') {
    results.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
  }

  const total = results.length;
  const isPaginatedRequest = limitParam !== undefined || offsetParam !== undefined || req.query.paginated === 'true';

  if (isPaginatedRequest) {
    const limit = Math.min(Math.max(limitParam || 50, 1), 500);
    const offset = Math.max(offsetParam || 0, 0);
    const paginatedItems = results.slice(offset, offset + limit);
    return res.json({
      items: paginatedItems,
      total,
      limit,
      offset,
      hasMore: offset + limit < total
    });
  }

  res.json(results);
});

router.get('/albums/:id', async (req: Request, res: Response) => {
  const rawId = req.params.id;
  const reqId = rawId.toLowerCase();
  const cleanId = reqId.replace(/^(alb-|itunes-alb-|alb-itunes-)/, '');

  let album = db.albums.find(
    (a) =>
      a.id.toLowerCase() === reqId ||
      a.id.toLowerCase() === cleanId ||
      a.title.toLowerCase() === reqId ||
      a.id.toLowerCase() === `alb-${cleanId}` ||
      a.id.toLowerCase() === `alb-itunes-${cleanId}`
  );

  let liveTracks: any[] = [];
  let itunesCollectionId: string | null = null;

  if (/^\d+$/.test(cleanId)) {
    itunesCollectionId = cleanId;
  } else if (reqId.includes('itunes')) {
    const match = rawId.match(/\d+/);
    if (match) itunesCollectionId = match[0];
  }

  // If iTunes collection ID is available, lookup the exact album & tracklist from iTunes API
  if (itunesCollectionId) {
    try {
      const lookupUrl = `https://itunes.apple.com/lookup?id=${itunesCollectionId}&entity=song`;
      const response = await fetch(lookupUrl);
      if (response.ok) {
        const json = await response.json();
        const results = json.results || [];
        if (results.length > 0) {
          const albumItem = results.find((r: any) => r.wrapperType === 'collection') || results[0];
          const trackItems = results.filter((r: any) => r.wrapperType === 'track');

          const coverArt = albumItem.artworkUrl100
            ? albumItem.artworkUrl100.replace('100x100bb', '600x600bb')
            : 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600';

          if (!album) {
            album = {
              id: `alb-itunes-${albumItem.collectionId}`,
              title: albumItem.collectionName || 'Album Universe',
              artist_id: `art-itunes-${albumItem.artistId || '0'}`,
              artist_name: albumItem.artistName || 'Artist',
              year: albumItem.releaseDate ? new Date(albumItem.releaseDate).getFullYear() : 2024,
              universe_tagline: `${albumItem.primaryGenreName || 'Sonic'} universe by ${albumItem.artistName}`,
              color: '#CCFF00',
              motifs: [albumItem.primaryGenreName || 'Music'],
              tracks: [],
              cover_art_url: coverArt
            };

            const existingIdx = db.albums.findIndex((a) => a.id === album!.id);
            if (existingIdx !== -1) {
              db.albums[existingIdx] = album;
            } else {
              db.albums.push(album);
            }
          }

          liveTracks = trackItems.map((item: any) => {
            const durationSecs = item.trackTimeMillis ? Math.round(item.trackTimeMillis / 1000) : 210;
            const mins = Math.floor(durationSecs / 60);
            const secs = String(durationSecs % 60).padStart(2, '0');
            const trackArt = item.artworkUrl100
              ? item.artworkUrl100.replace('100x100bb', '600x600bb')
              : coverArt;

            const trkObj = {
              id: `itunes-trk-${item.trackId}`,
              title: item.trackName || `Track ${item.trackNumber || 1}`,
              track_number: item.trackNumber || 1,
              album_id: album!.id,
              album_title: album!.title,
              artist_id: album!.artist_id,
              artist_name: item.artistName || album!.artist_name,
              cover_art_url: trackArt,
              preview_url: item.previewUrl || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
              audio_url: item.previewUrl || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
              duration: `${mins}:${secs}`,
              duration_seconds: durationSecs,
              lore_count: 0
            };

            const existingIdx = db.tracks.findIndex((t) => t.id === trkObj.id);
            if (existingIdx !== -1) {
              db.tracks[existingIdx] = { ...db.tracks[existingIdx], ...trkObj };
            } else {
              db.tracks.push(trkObj);
            }

            return trkObj;
          });
        }
      }
    } catch (err) {
      console.error('iTunes album lookup error:', err);
    }
  }

  // If album was not found locally or by ID, search iTunes using rawId
  if (!album) {
    try {
      const searchRes = await fetchiTunesResults(rawId);
      const foundLive = searchRes.albums?.[0];
      if (foundLive) {
        const collIdMatch = foundLive.id.match(/\d+/);
        if (collIdMatch) {
          const lookupUrl = `https://itunes.apple.com/lookup?id=${collIdMatch[0]}&entity=song`;
          const resp = await fetch(lookupUrl);
          if (resp.ok) {
            const json = await resp.json();
            const results = json.results || [];
            if (results.length > 0) {
              const albumItem = results.find((r: any) => r.wrapperType === 'collection') || results[0];
              const trackItems = results.filter((r: any) => r.wrapperType === 'track');
              const coverArt = albumItem.artworkUrl100
                ? albumItem.artworkUrl100.replace('100x100bb', '600x600bb')
                : foundLive.cover_art_url;

              album = {
                id: `alb-itunes-${albumItem.collectionId}`,
                title: albumItem.collectionName || foundLive.title,
                artist_id: `art-itunes-${albumItem.artistId || '0'}`,
                artist_name: albumItem.artistName || foundLive.artist_name,
                year: albumItem.releaseDate ? new Date(albumItem.releaseDate).getFullYear() : foundLive.year || 2024,
                universe_tagline: `${albumItem.primaryGenreName || 'Sonic'} universe by ${albumItem.artistName}`,
                color: '#CCFF00',
                motifs: [albumItem.primaryGenreName || 'Music'],
                tracks: [],
                cover_art_url: coverArt
              };

              liveTracks = trackItems.map((item: any) => {
                const durationSecs = item.trackTimeMillis ? Math.round(item.trackTimeMillis / 1000) : 210;
                const mins = Math.floor(durationSecs / 60);
                const secs = String(durationSecs % 60).padStart(2, '0');
                const trackArt = item.artworkUrl100
                  ? item.artworkUrl100.replace('100x100bb', '600x600bb')
                  : coverArt;

                const trkObj = {
                  id: `itunes-trk-${item.trackId}`,
                  title: item.trackName || `Track ${item.trackNumber || 1}`,
                  track_number: item.trackNumber || 1,
                  album_id: album!.id,
                  album_title: album!.title,
                  artist_id: album!.artist_id,
                  artist_name: item.artistName || album!.artist_name,
                  cover_art_url: trackArt,
                  preview_url: item.previewUrl || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
                  audio_url: item.previewUrl || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
                  duration: `${mins}:${secs}`,
                  duration_seconds: durationSecs,
                  lore_count: 0
                };

                const existingIdx = db.tracks.findIndex((t) => t.id === trkObj.id);
                if (existingIdx !== -1) {
                  db.tracks[existingIdx] = { ...db.tracks[existingIdx], ...trkObj };
                } else {
                  db.tracks.push(trkObj);
                }

                return trkObj;
              });
            }
          }
        }
      }
    } catch (_) {}
  }

  if (!album) return res.status(404).json({ error: 'Album not found' });

  // Resolve tracks for local albums or if liveTracks wasn't fetched yet
  let finalTracks: any[] = [];
  if (liveTracks.length > 0) {
    finalTracks = liveTracks;
  } else {
    const dbMatching = db.tracks.filter((t) => t.album_id === album.id);
    const albumTrackRefs = Array.isArray(album.tracks) ? album.tracks : [];
    const resolvedFromRefs: any[] = [];

    albumTrackRefs.forEach((ref: any, idx: number) => {
      if (typeof ref === 'string') {
        let found = db.tracks.find((t) => t.id === ref || t.title.toLowerCase() === ref.toLowerCase());
        if (!found) {
          const cleanTitle = ref
            .replace(/^trk-/, '')
            .replace(/-/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase());
          found = {
            id: ref.startsWith('trk-') ? ref : `trk-${album.id}-${idx + 1}`,
            title: cleanTitle || `Track ${idx + 1}`,
            album_id: album.id,
            artist_id: album.artist_id,
            artist_name: album.artist_name,
            cover_art_url: album.cover_art_url,
            duration: '3:30',
            duration_seconds: 210,
            lore_count: 0
          };
        }
        resolvedFromRefs.push(found);
      } else if (typeof ref === 'object' && ref !== null) {
        resolvedFromRefs.push({
          id: ref.id || `trk-${album.id}-${idx + 1}`,
          title: ref.title || `Track ${idx + 1}`,
          album_id: album.id,
          artist_id: album.artist_id,
          artist_name: album.artist_name,
          cover_art_url: ref.cover_art_url || album.cover_art_url,
          duration: ref.duration || '3:30',
          duration_seconds: ref.duration_seconds || 210,
          key_line: ref.key_line,
          lore_count: ref.lore_count || 0
        });
      }
    });

    const trackMap = new Map<string, any>();
    resolvedFromRefs.forEach((t) => trackMap.set(t.id, t));
    dbMatching.forEach((t) => trackMap.set(t.id, t));

    finalTracks = Array.from(trackMap.values()).filter(
      (t) => !isLowQualityNoiseItem({ title: t.title, artist_name: t.artist_name || album.artist_name })
    );

    // If finalTracks is empty or missing titles, dynamically search iTunes for artist + album tracks!
    if (finalTracks.length === 0 || finalTracks.some((t) => !t.title || t.title.trim() === '')) {
      try {
        const liveSearch = await fetchiTunesResults(`${album.artist_name} ${album.title}`);
        if (liveSearch.songs && liveSearch.songs.length > 0) {
          finalTracks = liveSearch.songs
            .filter((s: any) => !isLowQualityNoiseItem({ title: s.title, artist_name: s.artist_name || album.artist_name }))
            .map((s: any, idx: number) => ({
              id: s.id || `itunes-trk-${idx}`,
              title: s.title || `Track ${idx + 1}`,
              album_id: album.id,
              artist_id: album.artist_id,
              artist_name: s.artist_name || album.artist_name,
              cover_art_url: s.cover_art_url || album.cover_art_url,
              preview_url: s.preview_url,
              audio_url: s.audio_url || s.preview_url,
              duration: s.duration || '3:30',
              duration_seconds: s.duration_seconds || 210,
              lore_count: 0
            }));
        }
      } catch (_) {}
    }
  }

  const artist = db.artists.find((art) => art.id === album.artist_id) || {
    id: album.artist_id || 'art-unknown',
    name: album.artist_name || 'Unknown Artist',
    scene: 'Global Music',
    era: 'Contemporary',
    tagline: 'Archived Artist',
    bio: `${album.artist_name || 'Artist'} cataloged in Unmapped.`,
    image_url: album.cover_art_url
  };

  const lore = db.lore.filter((l) => l.album_id === album.id);
  const theories = db.theories.filter((th) => th.album_id === album.id);

  res.json({
    album,
    artist,
    tracks: finalTracks,
    lore,
    theories,
    transitions: [],
    ...album
  });
});

router.post('/albums', requireAuth, (req: Request, res: Response) => {
  const { title, artist_id, artist_name, year, universe_tagline, color, motifs, tracks, cover_art_url } = req.body;
  if (!title || !artist_id) return res.status(400).json({ error: 'Title and artist_id are required' });

  const artistObj = db.artists.find((a) => a.id === artist_id);

  const newAlbum = {
    id: `alb-${Date.now()}`,
    title,
    artist_id,
    artist_name: artist_name || artistObj?.name || 'Unknown Artist',
    year: year || new Date().getFullYear(),
    universe_tagline: universe_tagline || 'Underground Sonic Universe',
    color: color || '#CCFF00',
    motifs: motifs || ['Analogue Tape', 'Late-Night Solitude'],
    tracks: tracks || [],
    cover_art_url: cover_art_url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600'
  };

  db.albums.push(newAlbum);
  saveDb();
  saveDocument('albums', newAlbum.id, newAlbum);
  res.status(201).json(newAlbum);
});

router.put('/albums/:id', requireAuth, (req: Request, res: Response) => {
  const album = db.albums.find((a) => a.id === req.params.id);
  if (!album) return res.status(404).json({ error: 'Album not found' });

  Object.assign(album, req.body);
  saveDb();
  saveDocument('albums', album.id, album);
  res.json(album);
});

router.delete('/albums/:id', requireAuth, (req: Request, res: Response) => {
  const index = db.albums.findIndex((a) => a.id === req.params.id);
  if (index !== -1) db.albums.splice(index, 1);
  saveDb();
  deleteDocument('albums', req.params.id);
  res.json({ status: 'deleted' });
});

import { runFirestoreSchemaMigration } from '../services/migrationService.js';

// --- TRACKS & STEMS ---
router.get('/tracks', async (req: Request, res: Response) => {
  await ensureCatalogHydrated();
  const { album_id, artist_id, genre, secondary_genre, min_popularity, sort, start_date, end_date, q, limit: limitRaw, offset: offsetRaw, paginated } = req.query;

  let tracks: any[] = [];
  if (album_id) {
    tracks = getTracksByAlbumId(String(album_id));
  } else if (artist_id) {
    tracks = getTracksByArtistId(String(artist_id));
  } else {
    tracks = [...db.tracks];
  }

  if (q) {
    const queryLower = String(q).toLowerCase().trim();
    tracks = tracks.filter((t) => t.title?.toLowerCase().includes(queryLower) || t.artist_name?.toLowerCase().includes(queryLower));
  }

  if (genre) {
    const genreQuery = String(genre).toLowerCase();
    tracks = tracks.filter((t) => t.genre?.toLowerCase().includes(genreQuery) || t.genre_tags?.some((tag: string) => tag.toLowerCase().includes(genreQuery)));
  }

  if (secondary_genre) {
    const secGenreQuery = String(secondary_genre).toLowerCase();
    tracks = tracks.filter((t) => t.secondary_genre?.toLowerCase().includes(secGenreQuery) || t.genre_tags?.some((tag: string) => tag.toLowerCase().includes(secGenreQuery)));
  }

  if (min_popularity) {
    const minPop = Number(min_popularity);
    if (!isNaN(minPop)) {
      tracks = tracks.filter((t) => (t.popularity || 0) >= minPop);
    }
  }

  if (start_date) {
    tracks = tracks.filter((t) => (t.release_date || '') >= String(start_date));
  }

  if (end_date) {
    tracks = tracks.filter((t) => (t.release_date || '') <= String(end_date));
  }

  if (sort === 'popularity_desc') {
    tracks.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
  } else if (sort === 'release_date_desc') {
    tracks.sort((a, b) => (b.release_date || '').localeCompare(a.release_date || ''));
  } else if (sort === 'release_date_asc') {
    tracks.sort((a, b) => (a.release_date || '').localeCompare(b.release_date || ''));
  }

  const limitParam = limitRaw ? parseInt(limitRaw as string) : undefined;
  const offsetParam = offsetRaw ? parseInt(offsetRaw as string) : undefined;
  const total = tracks.length;
  const isPaginatedRequest = limitParam !== undefined || offsetParam !== undefined || paginated === 'true';

  if (isPaginatedRequest) {
    const limit = Math.min(Math.max(limitParam || 50, 1), 500);
    const offset = Math.max(offsetParam || 0, 0);
    const paginatedItems = tracks.slice(offset, offset + limit);
    return res.json({
      items: paginatedItems,
      total,
      limit,
      offset,
      hasMore: offset + limit < total
    });
  }

  res.json(tracks);
});

// Explicit schema migration trigger endpoint for Firestore
router.post('/catalog/migrate-schema', async (_req: Request, res: Response) => {
  try {
    const report = await runFirestoreSchemaMigration();
    res.json({ status: 'success', report });
  } catch (err: any) {
    res.status(500).json({ status: 'error', message: err?.message || String(err) });
  }
});

router.get('/tracks/:id', async (req: Request, res: Response) => {
  const reqId = req.params.id;
  const reqIdLower = reqId.toLowerCase();
  const cleanId = reqIdLower.replace(/^(trk-|itunes-trk-)/, '');

  let track = db.tracks.find(
    (t) => t.id.toLowerCase() === reqIdLower || t.id.toLowerCase() === cleanId || t.title.toLowerCase() === reqIdLower
  );

  // If not found in db.tracks and it's an iTunes track ID or numeric track ID:
  if (!track && (/^\d+$/.test(cleanId) || reqIdLower.includes('itunes'))) {
    const numericMatch = reqId.match(/\d+/);
    if (numericMatch) {
      try {
        const lookupUrl = `https://itunes.apple.com/lookup?id=${numericMatch[0]}`;
        const response = await fetch(lookupUrl);
        if (response.ok) {
          const json = await response.json();
          const item = json.results?.[0];
          if (item) {
            const durationSecs = item.trackTimeMillis ? Math.round(item.trackTimeMillis / 1000) : 210;
            const mins = Math.floor(durationSecs / 60);
            const secs = String(durationSecs % 60).padStart(2, '0');
            const coverArt = item.artworkUrl100
              ? item.artworkUrl100.replace('100x100bb', '600x600bb')
              : 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600';

            track = {
              id: `itunes-trk-${item.trackId}`,
              title: item.trackName || 'Track',
              artist_id: `art-itunes-${item.artistId || 0}`,
              artist_name: item.artistName || 'Unknown Artist',
              album_id: `alb-itunes-${item.collectionId || 0}`,
              album_title: item.collectionName || 'Single',
              cover_art_url: coverArt,
              preview_url: item.previewUrl || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
              audio_url: item.previewUrl || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
              duration: `${mins}:${secs}`,
              duration_seconds: durationSecs,
              lore_count: 0
            };

            db.tracks.push(track);
            saveDb();
          }
        }
      } catch (err) {
        console.error('Track iTunes lookup error:', err);
      }
    }
  }

  // If track is still not found, try searching iTunes with the reqId
  if (!track) {
    try {
      const searchRes = await fetchiTunesResults(reqId);
      if (searchRes.songs && searchRes.songs.length > 0) {
        const s = searchRes.songs[0];
        track = {
          id: s.id,
          title: s.title,
          artist_id: s.artist_id,
          artist_name: s.artist_name,
          album_id: s.album_id,
          album_title: s.album_title,
          cover_art_url: s.cover_art_url,
          preview_url: s.preview_url,
          audio_url: s.audio_url,
          duration: s.duration,
          duration_seconds: s.duration_seconds,
          lore_count: 0
        };
        db.tracks.push(track);
        saveDb();
      }
    } catch (_) {}
  }

  if (!track) return res.status(404).json({ error: 'Track not found' });

  const artist = db.artists.find((art) => art.id === track.artist_id) || {
    id: track.artist_id || 'art-unknown',
    name: track.artist_name || 'Unknown Artist',
    scene: 'Global Music',
    era: 'Contemporary',
    tagline: '',
    bio: '',
    image_url: track.cover_art_url
  };
  const album = db.albums.find((alb) => alb.id === track.album_id) || {
    id: track.album_id || 'alb-unknown',
    title: track.album_title || 'Single Release',
    artist_id: track.artist_id,
    artist_name: track.artist_name,
    year: 2024,
    universe_tagline: '',
    color: '#111',
    cover_art_url: track.cover_art_url,
    motifs: [],
    tracks: [track.id]
  };
  const samples = db.samples.filter(
    (s) => s.track_id === track.id || (s.source_track && s.source_track.toLowerCase().includes(track.title.toLowerCase()))
  );
  const lore = db.lore.filter((l) => l.track_id === track.id);
  const theories = db.theories.filter((th) => th.track_id === track.id);
  const connected_tracks = db.tracks.filter((t) => t.album_id === track.album_id && t.id !== track.id);

  res.json({
    track,
    artist,
    album,
    samples,
    lore,
    theories,
    connected_tracks,
    ...track
  });
});

router.get('/tracks/:id/stems-lore', (req: Request, res: Response) => {
  res.json({
    track_id: req.params.id,
    stems: [
      { name: 'Sub Bass synth', timestamp: '0:42', lore: 'Recorded on Moog Prodigy with sub-oscillator filter sweep.' },
      { name: 'Vocal whisper', timestamp: '1:15', lore: 'Reversed vocal snippet from unreleased 1993 demo tape.' }
    ]
  });
});

router.post('/tracks/:id/stems-lore', requireAuth, (req: Request, res: Response) => {
  res.json({ status: 'saved', track_id: req.params.id });
});

router.post('/tracks', requireAuth, (req: Request, res: Response) => {
  const { title, artist_id, album_id, duration, duration_seconds, audio_url } = req.body;
  if (!title || !artist_id || !album_id) return res.status(400).json({ error: 'Title, artist_id, and album_id are required' });

  const artistObj = db.artists.find((a) => a.id === artist_id);

  const newTrack = {
    id: `trk-${Date.now()}`,
    title,
    artist_id,
    artist_name: artistObj?.name || 'Unknown Artist',
    album_id,
    duration: duration || '3:45',
    duration_seconds: duration_seconds || 225,
    lore_count: 0,
    audio_url: audio_url || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
  };

  db.tracks.push(newTrack);
  saveDb();
  saveDocument('tracks', newTrack.id, newTrack);
  res.status(201).json(newTrack);
});

router.put('/tracks/:id', requireAuth, (req: Request, res: Response) => {
  const track = db.tracks.find((t) => t.id === req.params.id);
  if (!track) return res.status(404).json({ error: 'Track not found' });

  Object.assign(track, req.body);
  saveDb();
  saveDocument('tracks', track.id, track);
  res.json(track);
});

router.delete('/tracks/:id', requireAuth, (req: Request, res: Response) => {
  const index = db.tracks.findIndex((t) => t.id === req.params.id);
  if (index !== -1) db.tracks.splice(index, 1);
  saveDb();
  deleteDocument('tracks', req.params.id);
  res.json({ status: 'deleted' });
});

// --- MUSIC NEWS ---
function sanitizeAndSortNews(items: any[]) {
  if (!Array.isArray(items)) return [];
  const clean = items.filter((item) => {
    if (!item || !item.title) return false;
    const title = String(item.title).toLowerCase();
    const id = String(item.id || '').toLowerCase();
    if (
      id.startsWith('news-1') ||
      id.startsWith('news-2') ||
      id.startsWith('news-3') ||
      id.startsWith('news-4') ||
      id.startsWith('news-verified-') ||
      title.includes('grounded radar') ||
      title.includes('search grounded') ||
      title.includes('google search grounding') ||
      title.includes('frank ocean teases custom stereo master') ||
      title.includes('gnostic rhythms') ||
      title.includes('discovered dat tape') ||
      title.includes('in rainbows')
    ) {
      return false;
    }
    return true;
  });

  clean.sort((a, b) => {
    const timeA = new Date(a.published_at).getTime() || 0;
    const timeB = new Date(b.published_at).getTime() || 0;
    return timeB - timeA;
  });

  return clean;
}

router.get('/news', async (req: Request, res: Response) => {
  let clean = sanitizeAndSortNews(db.news || []);
  const needsRefresh = clean.length === 0 || clean.some((item) => !item.image_url || item.image_url.includes('unsplash.com'));

  if (needsRefresh) {
    try {
      const liveItems = await fetchLiveRSSNews();
      if (liveItems.length > 0) {
        db.news = sanitizeAndSortNews(liveItems);
        saveDb();
        for (const item of db.news) {
          saveDocument('news', item.id, item);
        }
        return res.json(db.news);
      }
    } catch (err) {
      console.error('[NEWS GET FETCH ERROR]', err);
    }
  }

  db.news = clean;
  saveDb();
  const reqUserId = req.user?.id;
  const mapped = clean.map((n) => {
    const likedIds: string[] = (n as any).liked_by_ids || [];
    const is_liked = reqUserId ? likedIds.includes(reqUserId) : false;
    return {
      ...n,
      likes: n.likes || likedIds.length || 0,
      is_liked
    };
  });
  res.json(mapped);
});

router.post('/news', requireAuth, (req: Request, res: Response) => {
  const newNews = {
    id: `news-${Date.now()}`,
    likes: 0,
    comments_count: 0,
    engagement_score: 50,
    published_at: new Date().toISOString(),
    is_grounded: false,
    liked_by_ids: [],
    ...req.body
  };
  if (!db.news) db.news = [];
  db.news.unshift(newNews);
  db.news = sanitizeAndSortNews(db.news);
  saveDb();
  saveDocument('news', newNews.id, newNews);
  res.status(201).json(newNews);
});

router.post('/news/:id/like', requireAuth, (req: Request, res: Response) => {
  if (!db.news) db.news = [];
  const item = db.news.find((n) => n.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'News item not found' });

  const userId = req.user!.id;
  let likedIds: string[] = (item as any).liked_by_ids || [];
  let is_liked = false;

  if (likedIds.includes(userId)) {
    likedIds = likedIds.filter((id) => id !== userId);
    is_liked = false;
  } else {
    likedIds.push(userId);
    is_liked = true;
  }

  (item as any).liked_by_ids = likedIds;
  item.likes = likedIds.length;
  item.engagement_score = (item.engagement_score || 0) + (is_liked ? 5 : -5);

  saveDb();
  saveDocument('news', item.id, item);
  res.json({ ...item, is_liked });
});

router.post('/news/auto-fetch', async (_req: Request, res: Response) => {
  try {
    const liveItems = await fetchLiveRSSNews();
    if (!db.news) db.news = [];
    
    for (const item of liveItems) {
      if (!db.news.some((existing) => existing.title === item.title)) {
        db.news.push(item);
        saveDocument('news', item.id, item);
      }
    }
    db.news = sanitizeAndSortNews(db.news);
    saveDb();
    res.json({ status: 'fetched', count: liveItems.length, items: db.news });
  } catch (err) {
    console.error('[AUTO-FETCH NEWS ERROR]', err);
    db.news = sanitizeAndSortNews(db.news || []);
    res.json({ status: 'fallback', items: db.news });
  }
});

// --- SPOTIFY INTEGRATION MOCK ENDPOINTS ---
router.get('/spotify/auth-url', (_req: Request, res: Response) => {
  res.json({ url: '#', redirect_uri: 'http://localhost:3000/callback', client_id_configured: false });
});

router.post('/spotify/connect', requireAuth, (_req: Request, res: Response) => {
  res.json({ connected: true, status: 'mock_connected' });
});

router.post('/spotify/disconnect', requireAuth, (_req: Request, res: Response) => {
  res.json({ connected: false });
});

router.post('/spotify/export-playlist', requireAuth, (req: Request, res: Response) => {
  const { title, collection_id, item_ids, track_ids, item_names } = req.body;
  const ids = item_ids || track_ids || [];
  const count = ids.length || (item_names || []).length || 10;
  const playlistTitle = title || 'Exported Album Universe Playlist';

  if (req.user) {
    const user = db.users.find((u) => u.id === req.user.id);
    if (user) {
      if (!user.collections) user.collections = [];
      const newCol = {
        id: `col-fork-${Date.now()}`,
        user_id: user.id,
        title: playlistTitle,
        note: `Forked album playlist containing ${count} tracks`,
        item_ids: ids,
        created_at: new Date().toISOString()
      };
      user.collections.push(newCol);
      db.collections.push(newCol);
      saveDb();
      saveDocument('users', user.id, user);
      saveDocument('collections', newCol.id, newCol);
    }
  }

  res.json({
    status: 'success',
    playlist_title: playlistTitle,
    tracks_count: count,
    spotify_playlist_url: 'https://open.spotify.com',
    message: `Successfully created Spotify playlist "${playlistTitle}" with ${count} tracks!`
  });
});

// --- CITATIONS ---
router.get('/citations', (req: Request, res: Response) => {
  const { entity_type, entity_id, verified } = req.query;
  let list = db.citations || [];
  if (entity_type) {
    list = list.filter((c: any) => c.entity_type === entity_type);
  }
  if (entity_id) {
    list = list.filter((c: any) => c.entity_id === entity_id);
  }
  if (verified === 'true') {
    list = list.filter((c: any) => c.verified === true);
  }
  res.json(list);
});

router.get('/citations/:id', (req: Request, res: Response) => {
  const cit = (db.citations || []).find((c: any) => c.id === req.params.id);
  if (!cit) return res.status(404).json({ error: 'Citation not found' });
  res.json(cit);
});

router.post('/citations', requireAuth, (req: Request, res: Response) => {
  const { title, url, snippet, entity_type, entity_id } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });
  const newCit = {
    id: `cit-${Date.now()}`,
    title,
    url: url || '',
    snippet: snippet || '',
    entity_type: entity_type || 'lore',
    entity_id: entity_id || '',
    verified: false,
    created_at: new Date().toISOString()
  };
  if (!db.citations) db.citations = [];
  db.citations.push(newCit as any);
  saveDb();
  saveDocument('citations', newCit.id, newCit);
  res.status(201).json(newCit);
});

export default router;
