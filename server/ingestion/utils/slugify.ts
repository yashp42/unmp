/**
 * Standardizes text into clean,URL-friendly slug IDs
 * Examples:
 *  - "MF DOOM" -> "mf-doom"
 *  - "Radiohead" -> "radiohead"
 *  - "To Pimp a Butterfly" -> "to-pimp-a-butterfly"
 *  - "Weird Fishes / Arpeggi" -> "weird-fishes-arpeggi"
 */
export function generateSlug(text: string): string {
  if (!text) return 'unmapped-item';
  
  return text
    .toString()
    .toLowerCase()
    .trim()
    // Normalize unicode characters (e.g. accents)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    // Replace ampersands with 'and'
    .replace(/&/g, '-and-')
    // Remove apostrophes
    .replace(/['’]/g, '')
    // Replace non-alphanumeric chars with hyphens
    .replace(/[^a-z0-9]+/g, '-')
    // Remove leading or trailing hyphens
    .replace(/^-+|-+$/g, '')
    // Collapse multiple consecutive hyphens
    .replace(/-+/g, '-');
}

/**
 * Parses input string to determine if it is a Spotify URL, Apple Music URL, or text query.
 */
export interface ParsedUrlInfo {
  isUrl: boolean;
  platform?: 'spotify' | 'apple';
  type?: 'artist' | 'album' | 'track';
  id?: string;
  query: string;
}

export function parseInputQuery(input: string): ParsedUrlInfo {
  const trimmed = input.trim();

  // Spotify URL check
  // e.g. https://open.spotify.com/artist/4Z8W4fKeB5YxbusRsdPVPb
  // e.g. https://open.spotify.com/album/0Et23S3eO34PGsMz2A32vh
  // e.g. https://open.spotify.com/track/303498320498
  const spotifyMatch = trimmed.match(/open\.spotify\.com\/(artist|album|track)\/([a-zA-Z0-9]+)/);
  if (spotifyMatch) {
    return {
      isUrl: true,
      platform: 'spotify',
      type: spotifyMatch[1] as 'artist' | 'album' | 'track',
      id: spotifyMatch[2],
      query: trimmed
    };
  }

  // Apple Music URL check
  // e.g. https://music.apple.com/us/album/madvillainy/16239432
  // e.g. https://music.apple.com/us/artist/radiohead/657515
  const appleMatch = trimmed.match(/music\.apple\.com\/[a-z]{2}\/(artist|album|song)\/([^/]+)\/([0-9]+)/);
  if (appleMatch) {
    return {
      isUrl: true,
      platform: 'apple',
      type: appleMatch[1] === 'song' ? 'track' : (appleMatch[1] as 'artist' | 'album'),
      id: appleMatch[3],
      query: appleMatch[2].replace(/-/g, ' ')
    };
  }

  return {
    isUrl: false,
    query: trimmed
  };
}

/**
 * Formats seconds into mm:ss string
 */
export function formatDuration(seconds: number): string {
  if (!seconds || isNaN(seconds) || seconds <= 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}
