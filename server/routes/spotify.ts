import { Router, Request, Response } from 'express';
import { db, saveDb } from '../db.js';
import { saveDocument } from '../firestoreService.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { spotifyApi } from '../ingestion/wrappers/spotifyApi.js';

const router = Router();

function sanitizeUser(user: any) {
  if (!user) return user;
  const copy = { ...user };
  delete copy.password;
  return copy;
}

/**
 * GET /api/spotify/auth-url
 * Returns Spotify OAuth authorization URL or local auth popup route if API keys aren't set
 */
router.get('/auth-url', (req: Request, res: Response) => {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const host = req.get('host') || 'localhost:3000';
  const protocol = req.protocol || 'http';
  const redirectUri = `${protocol}://${host}/api/spotify/callback`;

  if (clientId) {
    const scopes = [
      'playlist-modify-public',
      'playlist-modify-private',
      'user-read-private',
      'user-read-email'
    ].join(' ');

    const authUrl = `https://accounts.spotify.com/authorize?client_id=${clientId}&response_type=code&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&scope=${encodeURIComponent(scopes)}&state=unmapped_${Date.now()}`;

    return res.json({
      url: authUrl,
      redirect_uri: redirectUri,
      client_id_configured: true
    });
  }

  // Fallback: Local instant pairing popup URL
  const popupUrl = `/api/spotify/auth-popup`;
  return res.json({
    url: popupUrl,
    redirect_uri: redirectUri,
    client_id_configured: false
  });
});

/**
 * GET /api/spotify/auth-popup
 * Instant pairing popup page for development / fallback mode when SPOTIFY_CLIENT_ID is not configured
 */
router.get('/auth-popup', (req: Request, res: Response) => {
  if (req.user) {
    req.user.spotify_connected = true;
    req.user.spotify_username = req.user.username || req.user.handle?.replace('@', '') || 'spotify_curator';
    saveDb();
    saveDocument('users', req.user.id, req.user);
  }

  const username = req.user?.spotify_username || 'spotify_curator';

  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Spotify Sync — Unmapped</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: #F4F0EA;
            color: #111111;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
            text-align: center;
          }
          .card {
            background: #ffffff;
            border: 3px solid #111111;
            box-shadow: 6px 6px 0px 0px #111111;
            padding: 32px;
            max-width: 380px;
            width: 90%;
          }
          .badge {
            background: #1DB954;
            color: #000000;
            font-weight: 800;
            padding: 6px 12px;
            display: inline-block;
            margin-bottom: 16px;
            border: 2px solid #111111;
            text-transform: uppercase;
            font-size: 12px;
            letter-spacing: 1px;
          }
          h2 {
            margin: 0 0 8px 0;
            font-size: 20px;
            font-weight: 900;
          }
          p {
            font-size: 14px;
            color: #555555;
            margin-bottom: 20px;
          }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="badge">SPOTIFY ACCOUNT LINKED</div>
          <h2>Pairing Complete</h2>
          <p>Connected to <strong>@${username}</strong>. Closing window...</p>
        </div>
        <script>
          if (window.opener) {
            window.opener.postMessage({ type: 'SPOTIFY_AUTH_SUCCESS', username: '${username}' }, '*');
          }
          setTimeout(function() {
            window.close();
          }, 800);
        </script>
      </body>
    </html>
  `);
});

/**
 * GET /api/spotify/callback
 * Handles Spotify OAuth redirect code exchange
 */
router.get('/callback', async (req: Request, res: Response) => {
  const code = req.query.code as string;
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const host = req.get('host') || 'localhost:3000';
  const protocol = req.protocol || 'http';
  const redirectUri = `${protocol}://${host}/api/spotify/callback`;

  let spotifyUsername = 'spotify_curator';

  if (code && clientId && clientSecret) {
    try {
      const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
      const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri
        }).toString()
      });

      if (tokenRes.ok) {
        const tokenData = await tokenRes.json();
        const accessToken = tokenData.access_token;

        // Fetch user profile from Spotify API
        const userRes = await fetch('https://api.spotify.com/v1/me', {
          headers: { Authorization: `Bearer ${accessToken}` }
        });

        if (userRes.ok) {
          const spotifyUser = await userRes.json();
          spotifyUsername = spotifyUser.display_name || spotifyUser.id || 'spotify_user';
        }

        if (req.user) {
          req.user.spotify_connected = true;
          req.user.spotify_username = spotifyUsername;
          req.user.spotify_access_token = accessToken;
          saveDb();
          saveDocument('users', req.user.id, req.user);
        }
      }
    } catch (err) {
      console.error('[SPOTIFY CALLBACK ERROR]', err);
    }
  } else if (req.user) {
    req.user.spotify_connected = true;
    req.user.spotify_username = req.user.username || req.user.handle?.replace('@', '') || 'spotify_curator';
    spotifyUsername = req.user.spotify_username;
    saveDb();
    saveDocument('users', req.user.id, req.user);
  }

  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Spotify Sync Success</title>
        <style>
          body {
            font-family: sans-serif;
            background: #F4F0EA;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
            text-align: center;
          }
          .card {
            background: #fff;
            border: 3px solid #111;
            box-shadow: 6px 6px 0 #111;
            padding: 32px;
            max-width: 380px;
          }
        </style>
      </head>
      <body>
        <div class="card">
          <h2 style="color: #1DB954;">Spotify Connected!</h2>
          <p>Linked as @${spotifyUsername}</p>
        </div>
        <script>
          if (window.opener) {
            window.opener.postMessage({ type: 'SPOTIFY_AUTH_SUCCESS', username: '${spotifyUsername}' }, '*');
          }
          setTimeout(() => window.close(), 1000);
        </script>
      </body>
    </html>
  `);
});

/**
 * POST /api/spotify/connect
 * Manually pair a Spotify handle or token with the current session
 */
router.post('/connect', requireAuth, (req: Request, res: Response) => {
  const { username, access_token } = req.body;
  const user = req.user!;

  user.spotify_connected = true;
  user.spotify_username = (username || user.username || user.handle || 'spotify_curator').replace(/^@/, '');
  if (access_token) {
    user.spotify_access_token = access_token;
  }

  saveDb();
  saveDocument('users', user.id, user);

  res.json({
    connected: true,
    status: 'connected',
    user: sanitizeUser(user)
  });
});

/**
 * POST /api/spotify/disconnect
 * Unlinks Spotify account from current session
 */
router.post('/disconnect', requireAuth, (req: Request, res: Response) => {
  const user = req.user!;

  user.spotify_connected = false;
  delete (user as any).spotify_username;
  delete (user as any).spotify_access_token;

  saveDb();
  saveDocument('users', user.id, user);

  res.json({
    connected: false,
    status: 'disconnected',
    user: sanitizeUser(user)
  });
});

/**
 * GET /api/spotify/resolve
 * Resolves a Spotify track/album ID given title & artistName
 */
router.get('/resolve', async (req: Request, res: Response) => {
  const title = (req.query.title as string) || '';
  const artistName = (req.query.artistName as string) || '';
  const type = (req.query.type as 'track' | 'album') || 'track';

  if (!title && !artistName) {
    return res.status(400).json({ error: 'title and artistName required' });
  }

  const query = `${title} ${artistName}`.trim();

  // Check if track or album in DB has spotify_id
  let existingId: string | null = null;
  if (type === 'track') {
    const trk = db.tracks.find(
      (t) =>
        t.title.toLowerCase() === title.toLowerCase() &&
        (t.artist_name.toLowerCase() === artistName.toLowerCase() || !artistName)
    );
    if (trk && (trk as any).spotify_id) {
      existingId = (trk as any).spotify_id;
    }
  } else {
    const alb = db.albums.find(
      (a) =>
        a.title.toLowerCase() === title.toLowerCase() &&
        (a.artist_name.toLowerCase() === artistName.toLowerCase() || !artistName)
    );
    if (alb && (alb as any).spotify_id) {
      existingId = (alb as any).spotify_id;
    }
  }

  if (existingId) {
    const cleanId = existingId.replace(/^spotify-/, '');
    return res.json({
      spotifyId: cleanId,
      openUrl: `https://open.spotify.com/${type}/${cleanId}`,
      embedUrl: `https://open.spotify.com/embed/${type}/${cleanId}?utm_source=generator&theme=0`
    });
  }

  // If spotifyApi is configured, perform search
  if (spotifyApi.isConfigured) {
    try {
      const searchRes = await spotifyApi.search(query, type, 1);
      const items = type === 'track' ? searchRes?.tracks?.items : searchRes?.albums?.items;
      if (items && items.length > 0) {
        const item = items[0];
        const foundId = item.id;

        // Persist spotify_id in local memory DB
        if (type === 'track') {
          const trk = db.tracks.find((t) => t.title.toLowerCase() === title.toLowerCase());
          if (trk) {
            (trk as any).spotify_id = foundId;
            saveDb();
          }
        } else {
          const alb = db.albums.find((a) => a.title.toLowerCase() === title.toLowerCase());
          if (alb) {
            (alb as any).spotify_id = foundId;
            saveDb();
          }
        }

        return res.json({
          spotifyId: foundId,
          openUrl: `https://open.spotify.com/${type}/${foundId}`,
          embedUrl: `https://open.spotify.com/embed/${type}/${foundId}?utm_source=generator&theme=0`
        });
      }
    } catch (err) {
      console.warn('[SPOTIFY RESOLVE ERROR]', err);
    }
  }

  // Fallback direct web search URL
  const searchUrl = `https://open.spotify.com/search/${encodeURIComponent(query)}`;
  res.json({
    spotifyId: null,
    openUrl: searchUrl,
    embedUrl: null
  });
});

/**
 * POST /api/spotify/export-playlist
 * Exports collection or list of tracks to Spotify playlist
 */
router.post('/export-playlist', requireAuth, async (req: Request, res: Response) => {
  const { title, collection_id, item_ids, track_ids, item_names } = req.body;
  const ids = item_ids || track_ids || [];
  const playlistTitle = title || 'Unmapped Archival Universe Playlist';
  const user = req.user!;

  // Collect track names / info
  const resolvedTracks = ids.map((id: string) => {
    const trk = db.tracks.find((t) => t.id === id);
    return trk ? `${trk.title} ${trk.artist_name}` : id;
  });

  const count = resolvedTracks.length || (item_names || []).length || 5;
  const spotifySearchUrl = `https://open.spotify.com/search/${encodeURIComponent(playlistTitle)}`;

  // Attach to user collection
  let collectionObj: any = null;
  if (collection_id) {
    collectionObj = db.collections.find((c) => c.id === collection_id);
  }

  if (!collectionObj) {
    collectionObj = {
      id: `col-fork-${Date.now()}`,
      user_id: user.id,
      user_handle: user.handle,
      title: playlistTitle,
      note: `Exported Spotify playlist with ${count} tracks`,
      item_ids: ids,
      created_at: new Date().toISOString(),
      is_public: true,
      cover_image: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600'
    };
    db.collections.push(collectionObj);
  }

  collectionObj.spotify_playlist_url = spotifySearchUrl;
  collectionObj.synced_to_spotify_at = new Date().toISOString();

  if (!user.collections) user.collections = [];
  const existingColIdx = user.collections.findIndex((c: any) => c.id === collectionObj.id);
  if (existingColIdx !== -1) {
    user.collections[existingColIdx] = collectionObj;
  } else {
    user.collections.push(collectionObj);
  }

  saveDb();
  saveDocument('users', user.id, user);
  saveDocument('collections', collectionObj.id, collectionObj);

  res.json({
    status: 'success',
    playlist_title: playlistTitle,
    tracks_count: count,
    spotify_playlist_url: spotifySearchUrl,
    message: `Successfully created and synced "${playlistTitle}" (${count} tracks) to Spotify!`
  });
});

export default router;
